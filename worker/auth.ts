import type { Env, VerifiedIdentity } from './types.ts';

interface JwtHeader {
  alg?: string;
  kid?: string;
  typ?: string;
}

interface JwtPayload {
  iss?: string;
  aud?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
  sub?: string;
  email?: string;
}

interface JwkWithKid extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface JwksResponse {
  keys?: JwkWithKid[];
}

export class AuthError extends Error {
  readonly status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

interface CachedJwks {
  keys: JwkWithKid[];
  fetchedAt: number;
  lastForceRefreshAt: number;
}

const jwksCache = new Map<string, CachedJwks>();
const JWKS_CACHE_TTL_MS = 5 * 60 * 1000;
const JWKS_FORCE_REFRESH_COOLDOWN_MS = 10 * 1000;

export function clearJwksCache(): void {
  jwksCache.clear();
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + '='.repeat(padLength);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJsonSegment<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

function normalizeTeamIssuer(teamDomain: string): string {
  const trimmed = teamDomain.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('http://')) {
    return trimmed.replace(/^http:\/\//, 'https://');
  }
  return `https://${trimmed}`;
}

function extractJwtFromRequest(request: Request): string | null {
  const headerToken = request.headers.get('Cf-Access-Jwt-Assertion')?.trim();
  if (headerToken) return headerToken;

  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === 'CF_Authorization' && rest.length > 0) {
      return rest.join('=').trim();
    }
  }
  return null;
}

async function fetchJwksKeys(
  issuer: string,
  forceRefresh = false,
): Promise<JwkWithKid[]> {
  const cached = jwksCache.get(issuer);
  const now = Date.now();
  if (!forceRefresh && cached && now - cached.fetchedAt < JWKS_CACHE_TTL_MS) {
    return cached.keys;
  }

  if (
    forceRefresh &&
    cached &&
    now - cached.lastForceRefreshAt < JWKS_FORCE_REFRESH_COOLDOWN_MS
  ) {
    return cached.keys;
  }

  const certsUrl = `${issuer}/cdn-cgi/access/certs`;
  let response: Response;
  try {
    response = await fetch(certsUrl, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new AuthError('Unable to retrieve identity verification keys.', 503);
  }

  if (!response.ok) {
    throw new AuthError('Unable to retrieve identity verification keys.', 503);
  }

  let data: JwksResponse;
  try {
    data = (await response.json()) as JwksResponse;
  } catch {
    throw new AuthError('Invalid identity verification key response.', 503);
  }

  const keys = Array.isArray(data.keys) ? data.keys : [];
  if (keys.length === 0) {
    throw new AuthError('No identity verification keys available.', 503);
  }

  jwksCache.set(issuer, {
    keys,
    fetchedAt: now,
    lastForceRefreshAt: forceRefresh ? now : (cached?.lastForceRefreshAt ?? 0),
  });
  return keys;
}

export async function verifyCloudflareAccessJwt(
  request: Request,
  env: Env,
): Promise<VerifiedIdentity> {
  if (!env.CF_ACCESS_TEAM_DOMAIN || !env.CF_ACCESS_AUD) {
    throw new AuthError('Authentication service is not configured.', 503);
  }

  const token = extractJwtFromRequest(request);
  if (!token) {
    throw new AuthError('Authentication required.', 401);
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    throw new AuthError('Invalid authentication token.', 401);
  }

  const [encodedHeader, encodedPayload, encodedSignature] = segments;
  let header: JwtHeader;
  let payload: JwtPayload;

  try {
    header = decodeJsonSegment<JwtHeader>(encodedHeader);
    payload = decodeJsonSegment<JwtPayload>(encodedPayload);
  } catch {
    throw new AuthError('Malformed authentication token.', 401);
  }

  if (
    !header ||
    typeof header !== 'object' ||
    Array.isArray(header) ||
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload)
  ) {
    throw new AuthError('Malformed authentication token.', 401);
  }

  if (header.alg !== 'RS256' || !header.kid) {
    throw new AuthError('Unsupported token signature algorithm.', 401);
  }

  const expectedIssuer = normalizeTeamIssuer(env.CF_ACCESS_TEAM_DOMAIN);
  let keys = await fetchJwksKeys(expectedIssuer, false);
  let matchingKey = keys.find((k) => k.kid === header.kid);

  if (!matchingKey) {
    keys = await fetchJwksKeys(expectedIssuer, true);
    matchingKey = keys.find((k) => k.kid === header.kid);
  }

  if (!matchingKey) {
    throw new AuthError('Unrecognized token signing key.', 401);
  }

  let cryptoKey: CryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
  } catch {
    throw new AuthError('Invalid verification key.', 401);
  }

  const signedContent = new TextEncoder().encode(
    `${encodedHeader}.${encodedPayload}`,
  );
  let signatureBytes: Uint8Array;
  try {
    signatureBytes = base64UrlToUint8Array(encodedSignature);
  } catch {
    throw new AuthError('Malformed authentication token.', 401);
  }

  const isSignatureValid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    signatureBytes,
    signedContent,
  );

  if (!isSignatureValid) {
    throw new AuthError('Invalid token signature.', 401);
  }

  if (payload.iss !== expectedIssuer) {
    throw new AuthError('Invalid token issuer.', 401);
  }

  const audiences = Array.isArray(payload.aud)
    ? payload.aud
    : typeof payload.aud === 'string'
      ? [payload.aud]
      : [];

  if (!audiences.includes(env.CF_ACCESS_AUD)) {
    throw new AuthError('Invalid token audience.', 401);
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    throw new AuthError('Authentication session has expired.', 401);
  }

  if (typeof payload.nbf === 'number' && payload.nbf > nowSeconds + 60) {
    throw new AuthError('Authentication token is not yet valid.', 401);
  }

  if (typeof payload.email !== 'string' || !payload.email.includes('@')) {
    throw new AuthError('Verified email identity is missing.', 401);
  }

  return {
    email: payload.email.trim().toLowerCase(),
    sub: typeof payload.sub === 'string' ? payload.sub : '',
    exp: payload.exp,
  };
}

export function isAdminEmail(verifiedEmail: string, env: Env): boolean {
  const configuredAdmin = env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!configuredAdmin) return false;
  return verifiedEmail.trim().toLowerCase() === configuredAdmin;
}
