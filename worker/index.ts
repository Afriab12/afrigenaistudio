import { handleAdminRequest } from './admin.ts';
import { AuthError, isAdminEmail, verifyCloudflareAccessJwt } from './auth.ts';
import {
  checkDocumentPermission,
  checkSharedRateLimit,
  createAccessRequestIfNotDuplicate,
  diagnoseClientDenialReason,
  getActiveClientAccess,
  writeAccessLog,
} from './db.ts';
import {
  applySecurityHeaders,
  getClientIp,
  hashIp,
  jsonError,
  jsonResponse,
} from './security.ts';
import {
  PRIVATE_DOCUMENTS,
  VALID_DOCUMENT_KEYS,
  type Env,
} from './types.ts';

function isCredentialsSpaPath(pathname: string): boolean {
  return pathname === '/credentials' || pathname.startsWith('/credentials/');
}

function isAdminSpaPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function isProtectedSpaPath(pathname: string): boolean {
  return isCredentialsSpaPath(pathname) || isAdminSpaPath(pathname);
}

async function handleCredentialsMe(
  request: Request,
  env: Env,
  requestId: string,
): Promise<Response> {
  const identity = await verifyCloudflareAccessJwt(request, env);
  const access = await getActiveClientAccess(env.CREDENTIALS_DB, identity.email);

  if (!access) {
    const diagnosis = await diagnoseClientDenialReason(
      env.CREDENTIALS_DB,
      identity.email,
    );
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: diagnosis.clientId,
      documentKey: null,
      eventType: `ACCESS_DENIED_${diagnosis.code}`,
      requestId,
    });
    const messageByCode = {
      INVITATION_EXPIRED:
        'Your invitation to the Credentials Room has expired.',
      ACCESS_REVOKED:
        'Your access to the Credentials Room has been revoked.',
      CLIENT_SUSPENDED:
        'Your client access is currently suspended.',
      NO_ACTIVE_INVITATION:
        'No active invitation or authorization found for this verified email.',
    } as const;
    return jsonError(403, messageByCode[diagnosis.code], requestId, diagnosis.code);
  }

  const permittedKeys = new Set(access.permissions.map((p) => p.document_key));
  const authorizedDocuments = PRIVATE_DOCUMENTS.filter((doc) =>
    permittedKeys.has(doc.key),
  ).map((doc) => {
    const perm = access.permissions.find((p) => p.document_key === doc.key);
    return {
      key: doc.key,
      title: doc.title,
      category: doc.category,
      contentType: doc.contentType,
      description: doc.description,
      expiresAt: perm?.expires_at ?? access.invitation.expires_at,
    };
  });

  await writeAccessLog(env.CREDENTIALS_DB, {
    clientId: access.client.id,
    documentKey: null,
    eventType: 'CREDENTIALS_ROOM_ACCESS',
    requestId,
  });

  return jsonResponse(
    {
      client: {
        email: access.client.email,
        name: access.client.client_name,
        status: access.client.status,
      },
      invitation: {
        status: access.invitation.invitation_status,
        invitedAt: access.invitation.invited_at,
        expiresAt: access.invitation.expires_at,
      },
      documents: authorizedDocuments,
    },
    200,
    requestId,
  );
}

async function handleDocumentFetch(
  request: Request,
  env: Env,
  documentKey: string,
  requestId: string,
): Promise<Response> {
  if (!VALID_DOCUMENT_KEYS.has(documentKey)) {
    return jsonError(404, 'Requested document was not found.', requestId);
  }

  const identity = await verifyCloudflareAccessJwt(request, env);
  const authorized = await checkDocumentPermission(
    env.CREDENTIALS_DB,
    identity.email,
    documentKey,
  );

  if (!authorized) {
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: null,
      documentKey,
      eventType: 'DOCUMENT_ACCESS_DENIED',
      requestId,
    });
    return jsonError(
      403,
      'You are not authorized to access this document.',
      requestId,
    );
  }

  const supabaseUrl = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const bucket = env.SUPABASE_STORAGE_BUCKET?.trim();
  const secretKey = env.SUPABASE_SECRET_KEY?.trim();

  if (!supabaseUrl || !bucket || !secretKey) {
    return jsonError(503, 'Document storage is not configured.', requestId);
  }

  const objectUrl = `${supabaseUrl}/storage/v1/object/authenticated/${encodeURIComponent(bucket)}/${encodeURIComponent(documentKey)}`;
  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(objectUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        apikey: secretKey,
      },
    });
  } catch {
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: authorized.client.id,
      documentKey,
      eventType: 'DOCUMENT_STORAGE_NETWORK_ERROR',
      requestId,
    });
    return jsonError(
      503,
      'Unable to retrieve document from storage.',
      requestId,
    );
  }

  if (upstreamResponse.status === 404 || upstreamResponse.status === 400) {
    return jsonError(404, 'Document is not currently available.', requestId);
  }

  if (!upstreamResponse.ok || !upstreamResponse.body) {
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: authorized.client.id,
      documentKey,
      eventType: 'DOCUMENT_STORAGE_UPSTREAM_ERROR',
      requestId,
    });
    return jsonError(
      503,
      'Unable to retrieve document from storage.',
      requestId,
    );
  }

  const meta = PRIVATE_DOCUMENTS.find((d) => d.key === documentKey);
  const headers = new Headers();
  headers.set(
    'Content-Type',
    meta?.contentType ?? 'application/octet-stream',
  );
  headers.set('Content-Disposition', 'inline');
  headers.set('X-Request-Id', requestId);
  applySecurityHeaders(headers, { noStore: true });

  await writeAccessLog(env.CREDENTIALS_DB, {
    clientId: authorized.client.id,
    documentKey,
    eventType: 'DOCUMENT_VIEWED',
    requestId,
  });

  return new Response(upstreamResponse.body, {
    status: 200,
    headers,
  });
}

const MAX_ACCESS_REQUEST_BYTES = 8192;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateOptionalHttpUrl(value: unknown): string | null | 'invalid' {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') return 'invalid';
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > 255) return 'invalid';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'invalid';
    }
    return parsed.toString();
  } catch {
    return 'invalid';
  }
}

async function handlePublicAccessRequest(
  request: Request,
  env: Env,
  ipDigest: string,
  requestId: string,
): Promise<Response> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (
      Number.isFinite(declaredLength) &&
      declaredLength > MAX_ACCESS_REQUEST_BYTES
    ) {
      return jsonError(413, 'Request payload is too large.', requestId);
    }
  }

  const rate = await checkSharedRateLimit(
    env.CREDENTIALS_DB,
    `access-req:${ipDigest}`,
    5,
    10 * 60_000,
  );
  if (!rate.allowed) {
    const res = jsonError(
      429,
      'Too many access requests. Please try again later.',
      requestId,
    );
    res.headers.set('Retry-After', String(rate.retryAfterSeconds));
    return res;
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonError(400, 'Unable to read request body.', requestId);
  }

  const byteLength = new TextEncoder().encode(rawBody).byteLength;
  if (byteLength > MAX_ACCESS_REQUEST_BYTES) {
    return jsonError(413, 'Request payload is too large.', requestId);
  }

  let body: {
    name?: unknown;
    businessEmail?: unknown;
    companyName?: unknown;
    companyWebsite?: unknown;
    reason?: unknown;
    honeypot?: unknown;
  };
  try {
    body = JSON.parse(rawBody) as typeof body;
  } catch {
    return jsonError(400, 'Invalid JSON request body.', requestId);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonError(400, 'Invalid request payload.', requestId);
  }

  if (typeof body.honeypot === 'string' && body.honeypot.trim().length > 0) {
    return jsonError(400, 'Unable to process request.', requestId);
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const businessEmail =
    typeof body.businessEmail === 'string'
      ? body.businessEmail.trim().toLowerCase()
      : '';
  const companyName =
    typeof body.companyName === 'string' ? body.companyName.trim() : '';
  const companyWebsite = validateOptionalHttpUrl(body.companyWebsite);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';

  if (name.length < 2 || name.length > 120) {
    return jsonError(
      400,
      'Full name must be between 2 and 120 characters.',
      requestId,
    );
  }
  if (
    !businessEmail ||
    businessEmail.length > 254 ||
    !EMAIL_REGEX.test(businessEmail)
  ) {
    return jsonError(400, 'A valid business email is required.', requestId);
  }
  if (companyName.length < 2 || companyName.length > 150) {
    return jsonError(
      400,
      'Company name must be between 2 and 150 characters.',
      requestId,
    );
  }
  if (companyWebsite === 'invalid') {
    return jsonError(
      400,
      'Company website must be a valid http:// or https:// URL.',
      requestId,
    );
  }
  if (reason.length < 10 || reason.length > 1000) {
    return jsonError(
      400,
      'Reason for requesting access must be between 10 and 1000 characters.',
      requestId,
    );
  }

  const result = await createAccessRequestIfNotDuplicate(env.CREDENTIALS_DB, {
    name,
    businessEmail,
    organization: companyName,
    companyWebsite,
    reason,
    ipHash: ipDigest,
  });

  if (result.created) {
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: null,
      documentKey: null,
      eventType: 'ACCESS_REQUEST_SUBMITTED',
      requestId,
    });
  }

  return jsonResponse(
    {
      submitted: true,
      message:
        'Thank you. Your credentials request has been received and will be manually reviewed.',
    },
    202,
    requestId,
  );
}

async function handleApiRequest(
  request: Request,
  env: Env,
  url: URL,
  requestId: string,
): Promise<Response> {
  try {
    const rateLimitSalt = env.RATE_LIMIT_SALT?.trim();
    if (!rateLimitSalt) {
      return jsonError(503, 'Service configuration is incomplete.', requestId);
    }
    const ip = getClientIp(request);
    const ipDigest = await hashIp(ip, rateLimitSalt);
    const rate = await checkSharedRateLimit(
      env.CREDENTIALS_DB,
      `api:${ipDigest}`,
      60,
      60_000,
    );
    if (!rate.allowed) {
      const res = jsonError(
        429,
        'Too many requests. Please try again shortly.',
        requestId,
      );
      res.headers.set('Retry-After', String(rate.retryAfterSeconds));
      return res;
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ status: 'ok' }, 200, requestId);
    }

    if (url.pathname === '/api/access-requests' && request.method === 'POST') {
      return await handlePublicAccessRequest(request, env, ipDigest, requestId);
    }

    if (url.pathname === '/api/credentials/me' && request.method === 'GET') {
      return await handleCredentialsMe(request, env, requestId);
    }

    if (
      url.pathname.startsWith('/api/credentials/documents/') &&
      request.method === 'GET'
    ) {
      const rawKey = url.pathname.slice('/api/credentials/documents/'.length);
      let documentKey: string;
      try {
        documentKey = decodeURIComponent(rawKey);
      } catch {
        return jsonError(400, 'Invalid document identifier.', requestId);
      }
      return await handleDocumentFetch(request, env, documentKey, requestId);
    }

    if (url.pathname === '/api/admin' || url.pathname.startsWith('/api/admin/')) {
      return await handleAdminRequest(request, env, url.pathname, requestId);
    }

    return jsonError(404, 'API endpoint not found.', requestId);
  } catch (err) {
    if (err instanceof AuthError) {
      return jsonError(err.status, err.message, requestId);
    }
    return jsonError(
      500,
      'An unexpected error occurred processing your request.',
      requestId,
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const requestId = crypto.randomUUID();

    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, url, requestId);
    }

    if (isProtectedSpaPath(url.pathname)) {
      try {
        const identity = await verifyCloudflareAccessJwt(request, env);
        if (isAdminSpaPath(url.pathname)) {
          if (!isAdminEmail(identity.email, env)) {
            await writeAccessLog(env.CREDENTIALS_DB, {
              clientId: null,
              documentKey: null,
              eventType: 'ADMIN_ACCESS_DENIED',
              requestId,
            });
            return jsonError(
              403,
              'Administrator authorization required.',
              requestId,
            );
          }
        } else {
          const access = await getActiveClientAccess(
            env.CREDENTIALS_DB,
            identity.email,
          );
          if (!access) {
            const diagnosis = await diagnoseClientDenialReason(
              env.CREDENTIALS_DB,
              identity.email,
            );
            await writeAccessLog(env.CREDENTIALS_DB, {
              clientId: diagnosis.clientId,
              documentKey: null,
              eventType: `ACCESS_DENIED_${diagnosis.code}`,
              requestId,
            });
            return jsonError(
              403,
              'No active authorization found for this verified email.',
              requestId,
              diagnosis.code,
            );
          }
        }
      } catch (err) {
        if (err instanceof AuthError) {
          return jsonError(err.status, err.message, requestId);
        }
        return jsonError(
          500,
          'An unexpected error occurred processing your request.',
          requestId,
        );
      }
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    applySecurityHeaders(headers, {
      noStore: isProtectedSpaPath(url.pathname),
    });

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};
