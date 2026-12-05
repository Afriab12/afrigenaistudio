import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { clearJwksCache } from '../worker/auth.ts';
import worker from '../worker/index.ts';
import type { Env } from '../worker/types.ts';

function createSqliteD1Adapter(sqlite: DatabaseSync): D1Database {
  return {
    prepare(query: string): D1PreparedStatement {
      let boundValues: unknown[] = [];
      const stmtApi: D1PreparedStatement = {
        bind(...values: unknown[]) {
          boundValues = values;
          return stmtApi;
        },
        async first<T = unknown>() {
          const stmt = sqlite.prepare(query);
          const row = stmt.get(...(boundValues as never[]));
          return (row as T | undefined) ?? null;
        },
        async run<T = unknown>() {
          const stmt = sqlite.prepare(query);
          const info = stmt.run(...(boundValues as never[]));
          return {
            success: true,
            meta: { changes: Number(info.changes) },
          } as D1Result<T>;
        },
        async all<T = unknown>() {
          const stmt = sqlite.prepare(query);
          const rows = stmt.all(...(boundValues as never[]));
          return {
            results: rows as T[],
            success: true,
          };
        },
      };
      return stmtApi;
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]) {
      const results: D1Result<T>[] = [];
      for (const s of statements) {
        results.push(await s.run<T>());
      }
      return results;
    },
  };
}

function toBase64Url(input: Uint8Array | string): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function generateTestKeyPair(kid: string) {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  );
  const publicJwk = (await crypto.subtle.exportKey(
    'jwk',
    keyPair.publicKey,
  )) as JsonWebKey & { kid?: string; alg?: string; use?: string };
  publicJwk.kid = kid;
  publicJwk.alg = 'RS256';
  publicJwk.use = 'sig';
  return { privateKey: keyPair.privateKey, publicJwk };
}

async function signTestJwt(
  privateKey: CryptoKey,
  kid: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const encodedHeader = toBase64Url(JSON.stringify({ alg: 'RS256', kid }));
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const data = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);
  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, data),
  );
  return `${encodedHeader}.${encodedPayload}.${toBase64Url(sig)}`;
}

describe('Stage E Public Request-Access & Admin Review Tests', () => {
  const TEAM_DOMAIN = 'test-team.cloudflareaccess.com';
  const ISSUER = `https://${TEAM_DOMAIN}`;
  const AUD = 'test-audience-tag-123';
  const ADMIN_EMAIL = 'admin@afrigenai.example';
  const APPLICANT_EMAIL = 'applicant@enterprise.example';
  const NON_ADMIN_EMAIL = 'other@company.example';
  const DOC_RESUME = 'abdullahi-abdulraheem-resume.pdf';

  let sqlite: DatabaseSync;
  let env: Env;
  let originalFetch: typeof globalThis.fetch;
  let adminToken: string;
  let applicantToken: string;
  let nonAdminToken: string;

  beforeEach(async () => {
    clearJwksCache();
    sqlite = new DatabaseSync(':memory:');
    const m1 = readFileSync(
      new URL('../migrations/0001_credentials_portal.sql', import.meta.url),
      'utf8',
    );
    const m2 = readFileSync(
      new URL('../migrations/0002_access_requests_review.sql', import.meta.url),
      'utf8',
    );
    sqlite.exec(m1);
    sqlite.exec(m2);
    const db = createSqliteD1Adapter(sqlite);

    const keyPair = await generateTestKeyPair('kid-1');
    const exp = Math.floor(Date.now() / 1000) + 600;
    adminToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: ADMIN_EMAIL,
    });
    applicantToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: APPLICANT_EMAIL,
    });
    nonAdminToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: NON_ADMIN_EMAIL,
    });

    originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === `${ISSUER}/cdn-cgi/access/certs`) {
        return new Response(JSON.stringify({ keys: [keyPair.publicJwk] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`Unexpected fetch in test: ${url}`);
    }) as typeof fetch;

    env = {
      ASSETS: {
        async fetch() {
          return new Response('<html>SPA</html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html' },
          });
        },
      },
      CREDENTIALS_DB: db,
      SUPABASE_URL: 'https://xfkbsmwurnonzxjxdsrd.supabase.co',
      SUPABASE_STORAGE_BUCKET: 'afrigenaistudio-private',
      SUPABASE_SECRET_KEY: 'sb_secret_test_key',
      CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
      CF_ACCESS_AUD: AUD,
      ADMIN_EMAIL,
      RATE_LIMIT_SALT: 'test-salt',
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    sqlite.close();
  });

  async function submitPublicRequest(
    body: unknown,
    ip = '198.51.100.10',
  ): Promise<Response> {
    return worker.fetch(
      new Request('https://example.com/api/access-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': ip,
        },
        body: typeof body === 'string' ? body : JSON.stringify(body),
      }),
      env,
    );
  }

  it('1. Accepts valid public request without auto-granting client, invitation, or permission', async () => {
    const res = await submitPublicRequest({
      name: '  Sarah Johnson  ',
      businessEmail: 'Sarah@Enterprise.Example',
      companyName: 'Enterprise Logistics Ltd',
      companyWebsite: 'https://enterprise.example',
      reason: 'Evaluating AI backend architecture capabilities for Q1 project.',
      honeypot: '',
    });

    assert.equal(res.status, 202);
    const json = (await res.json()) as { submitted: boolean; message: string };
    assert.equal(json.submitted, true);
    assert.ok(json.message.includes('manually reviewed'));

    const reqCount = sqlite
      .prepare(`SELECT COUNT(*) as cnt FROM ACCESS_REQUESTS`)
      .get() as { cnt: number };
    const clientCount = sqlite
      .prepare(`SELECT COUNT(*) as cnt FROM CLIENTS`)
      .get() as { cnt: number };
    const invCount = sqlite
      .prepare(`SELECT COUNT(*) as cnt FROM INVITATIONS`)
      .get() as { cnt: number };
    assert.equal(reqCount.cnt, 1);
    assert.equal(clientCount.cnt, 0);
    assert.equal(invCount.cnt, 0);
  });

  it('2-5. Rejects missing fields, invalid email, oversized payload, and honeypot submissions', async () => {
    const missing = await submitPublicRequest({
      name: 'A',
      businessEmail: 'a@b.com',
      companyName: 'Co',
      reason: 'short',
    });
    assert.equal(missing.status, 400);

    const badEmail = await submitPublicRequest({
      name: 'Sarah Johnson',
      businessEmail: 'not-valid-email',
      companyName: 'Enterprise Logistics Ltd',
      reason: 'Evaluating AI backend architecture capabilities.',
    });
    assert.equal(badEmail.status, 400);

    const oversized = await submitPublicRequest({
      name: 'Sarah Johnson',
      businessEmail: APPLICANT_EMAIL,
      companyName: 'Enterprise Logistics Ltd',
      reason: 'x'.repeat(9000),
    });
    assert.equal(oversized.status, 413);

    const honeypot = await submitPublicRequest({
      name: 'Bot User',
      businessEmail: 'bot@spam.example',
      companyName: 'Spam Corp',
      reason: 'Automated submission testing honeypot rejection.',
      honeypot: 'http://spam.example',
    });
    assert.equal(honeypot.status, 400);
  });

  it('6-7. Enforces rate limiting (429) and handles duplicate submissions with generic 202 response', async () => {
    const validPayload = {
      name: 'Sarah Johnson',
      businessEmail: APPLICANT_EMAIL,
      companyName: 'Enterprise Logistics Ltd',
      reason: 'Evaluating AI backend architecture capabilities for Q1 project.',
    };

    const first = await submitPublicRequest(validPayload, '198.51.100.77');
    assert.equal(first.status, 202);
    const firstJson = (await first.json()) as { message: string };

    // Duplicate from same email returns identical generic 202 without creating a second row
    const duplicate = await submitPublicRequest(validPayload, '198.51.100.77');
    assert.equal(duplicate.status, 202);
    const dupJson = (await duplicate.json()) as { message: string };
    assert.equal(dupJson.message, firstJson.message);

    const rowCount = sqlite
      .prepare(`SELECT COUNT(*) as cnt FROM ACCESS_REQUESTS`)
      .get() as { cnt: number };
    assert.equal(rowCount.cnt, 1);

    // 3 more requests hit the 5-per-10-min limit; 6th returns 429
    for (let i = 0; i < 3; i += 1) {
      const r = await submitPublicRequest(validPayload, '198.51.100.77');
      assert.equal(r.status, 202);
    }
    const rateLimited = await submitPublicRequest(
      validPayload,
      '198.51.100.77',
    );
    assert.equal(rateLimited.status, 429);
    assert.ok(Number(rateLimited.headers.get('Retry-After')) >= 1);
  });

  it('8-10. Blocks public/unauthenticated (401) and non-admin (403) access to review endpoints', async () => {
    const unauthDash = await worker.fetch(
      new Request('https://example.com/api/admin/dashboard'),
      env,
    );
    assert.equal(unauthDash.status, 401);

    const unauthReview = await worker.fetch(
      new Request('https://example.com/api/admin/access-requests/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: 'req-1', status: 'approved' }),
      }),
      env,
    );
    assert.equal(unauthReview.status, 401);

    const nonAdminReview = await worker.fetch(
      new Request('https://example.com/api/admin/access-requests/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cf-Access-Jwt-Assertion': nonAdminToken,
        },
        body: JSON.stringify({ requestId: 'req-1', status: 'approved' }),
      }),
      env,
    );
    assert.equal(nonAdminReview.status, 403);
  });

  it('11-14. Admin review does not auto-grant access; explicit invitation grants access and writes audit logs', async () => {
    await submitPublicRequest({
      name: 'Sarah Johnson',
      businessEmail: APPLICANT_EMAIL,
      companyName: 'Enterprise Logistics Ltd',
      reason: 'Evaluating AI backend architecture capabilities for Q1 project.',
    });

    const reqRow = sqlite
      .prepare(`SELECT id FROM ACCESS_REQUESTS LIMIT 1`)
      .get() as { id: string };

    // Admin approves request with note
    const reviewRes = await worker.fetch(
      new Request('https://example.com/api/admin/access-requests/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cf-Access-Jwt-Assertion': adminToken,
          Origin: 'https://example.com',
          'Sec-Fetch-Site': 'same-origin',
        },
        body: JSON.stringify({
          requestId: reqRow.id,
          status: 'approved',
          reviewNote: 'Verified corporate domain; proceed to manual invite.',
        }),
      }),
      env,
    );
    assert.equal(reviewRes.status, 200);

    // Applicant STILL cannot access /api/credentials/me until explicit invitation is created
    const beforeInvite = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': applicantToken },
      }),
      env,
    );
    assert.equal(beforeInvite.status, 403);

    // Admin explicitly creates invitation
    const inviteRes = await worker.fetch(
      new Request('https://example.com/api/admin/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cf-Access-Jwt-Assertion': adminToken,
          Origin: 'https://example.com',
          'Sec-Fetch-Site': 'same-origin',
        },
        body: JSON.stringify({
          clientName: 'Sarah Johnson',
          email: APPLICANT_EMAIL,
          documentKeys: [DOC_RESUME],
          expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        }),
      }),
      env,
    );
    assert.equal(inviteRes.status, 201);

    // Applicant now has access
    const afterInvite = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': applicantToken },
      }),
      env,
    );
    assert.equal(afterInvite.status, 200);

    // Verify audit logs recorded submission, approval, and invitation creation
    const events = sqlite
      .prepare(`SELECT event_type FROM ACCESS_LOGS ORDER BY timestamp ASC`)
      .all() as Array<{ event_type: string }>;
    const eventNames = events.map((e) => e.event_type);
    assert.ok(eventNames.includes('ACCESS_REQUEST_SUBMITTED'));
    assert.ok(eventNames.includes('ACCESS_REQUEST_APPROVED'));
    assert.ok(eventNames.includes('INVITATION_CREATED'));
  });
});
