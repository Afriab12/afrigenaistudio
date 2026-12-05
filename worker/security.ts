const BASE_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function applySecurityHeaders(
  headers: Headers,
  options: { noStore?: boolean } = {},
): void {
  headers.set('Content-Security-Policy', BASE_CSP);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload',
  );
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );

  if (options.noStore) {
    headers.set(
      'Cache-Control',
      'private, no-store, no-cache, must-revalidate',
    );
    headers.set('Pragma', 'no-cache');
    headers.set('Expires', '0');
  }
}

export function jsonResponse(
  body: unknown,
  status: number,
  requestId: string,
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'X-Request-Id': requestId,
  });
  applySecurityHeaders(headers, { noStore: true });
  return new Response(JSON.stringify(body), { status, headers });
}

export function jsonError(
  status: number,
  message: string,
  requestId: string,
  code?: string,
): Response {
  return jsonResponse(
    code ? { error: message, code, requestId } : { error: message, requestId },
    status,
    requestId,
  );
}

export function getClientIp(request: Request): string {
  // Rely solely on Cloudflare's edge-populated CF-Connecting-IP header;
  // do not fall back to client-spoofable X-Forwarded-For.
  return request.headers.get('CF-Connecting-IP')?.trim() || 'unknown';
}

export async function hashIp(ip: string, salt: string): Promise<string> {
  const trimmedSalt = salt.trim();
  if (!trimmedSalt) {
    throw new Error('RATE_LIMIT_SALT must be configured.');
  }
  const data = new TextEncoder().encode(`${trimmedSalt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
