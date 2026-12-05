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

describe('Stage F Security Audit Regression Tests', () => {
  const TEAM_DOMAIN = 'test-team.cloudflareaccess.com';
  const ISSUER = `https://${TEAM_DOMAIN}`;
  const AUD = 'test-audience-tag-123';
  const ADMIN_EMAIL = 'admin@afrigenai.example';

  let sqlite: DatabaseSync;
  let env: Env;
  let originalFetch: typeof globalThis.fetch;
  let adminToken: string;
  let clientToken: string;
  let uninvitedToken: string;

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
    adminToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp: Math.floor(Date.now() / 1000) + 600,
      email: ADMIN_EMAIL,
    });
    clientToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp: Math.floor(Date.now() / 1000) + 600,
      email: 'client@enterprise.example',
    });
    uninvitedToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp: Math.floor(Date.now() / 1000) + 600,
      email: 'stranger@outside.example',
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
          return new Response('<html>SPA</html>', { status: 200 });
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

  it('1. Blocks cross-origin admin POST requests (Origin mismatch and Sec-Fetch-Site: cross-site)', async () => {
    const crossOrigin = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: JSON.stringify({ clientId: 'c1' }),
      }),
      env,
    );
    assert.equal(crossOrigin.status, 403);

    const crossSite = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Sec-Fetch-Site': 'cross-site',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: JSON.stringify({ clientId: 'c1' }),
      }),
      env,
    );
    assert.equal(crossSite.status, 403);
  });

  it('2. Rejects non-JSON Content-Type on admin POST mutations with 415', async () => {
    const plainText = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          Origin: 'https://afrigenai.example',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: JSON.stringify({ clientId: 'c1' }),
      }),
      env,
    );
    assert.equal(plainText.status, 415);
  });

  it('3. Returns 400 instead of 500 on malformed percent-encoding in document key path', async () => {
    const malformed = await worker.fetch(
      new Request(
        'https://afrigenai.example/api/credentials/documents/%E0%A4%A',
        {
          headers: { 'Cf-Access-Jwt-Assertion': adminToken },
        },
      ),
      env,
    );
    assert.equal(malformed.status, 400);
  });

  it('4. Routes exact /api/admin and nested /api/admin/* and enforces auth before mutation checks', async () => {
    const unauthExact = await worker.fetch(
      new Request('https://afrigenai.example/api/admin'),
      env,
    );
    assert.equal(unauthExact.status, 401);

    const nonAdminExact = await worker.fetch(
      new Request('https://afrigenai.example/api/admin', {
        headers: { 'Cf-Access-Jwt-Assertion': clientToken },
      }),
      env,
    );
    assert.equal(nonAdminExact.status, 403);

    const adminExact = await worker.fetch(
      new Request('https://afrigenai.example/api/admin', {
        headers: { 'Cf-Access-Jwt-Assertion': adminToken },
      }),
      env,
    );
    assert.equal(adminExact.status, 200);
    const exactJson = (await adminExact.json()) as {
      authorized: boolean;
      email: string;
    };
    assert.equal(exactJson.authorized, true);
    assert.equal(exactJson.email, ADMIN_EMAIL);

    // Unauthenticated POST without Origin/Content-Type must return 401 (auth first), not 403/415
    const unauthPost = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
      }),
      env,
    );
    assert.equal(unauthPost.status, 401);

    // Non-admin POST without Origin/Content-Type must return 403 (authz first), not 415
    const nonAdminPost = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: { 'Cf-Access-Jwt-Assertion': clientToken },
      }),
      env,
    );
    assert.equal(nonAdminPost.status, 403);
  });

  it('5. Protects /admin and /admin/* frontend routes at Worker level', async () => {
    for (const path of ['/admin', '/admin/dashboard']) {
      const unauth = await worker.fetch(
        new Request(`https://afrigenai.example${path}`),
        env,
      );
      assert.equal(unauth.status, 401);

      const nonAdmin = await worker.fetch(
        new Request(`https://afrigenai.example${path}`, {
          headers: { 'Cf-Access-Jwt-Assertion': clientToken },
        }),
        env,
      );
      assert.equal(nonAdmin.status, 403);

      const adminOk = await worker.fetch(
        new Request(`https://afrigenai.example${path}`, {
          headers: { 'Cf-Access-Jwt-Assertion': adminToken },
        }),
        env,
      );
      assert.equal(adminOk.status, 200);
      assert.equal(
        adminOk.headers.get('Cache-Control'),
        'private, no-store, no-cache, must-revalidate',
      );
    }
  });

  it('6. Protects /credentials and /credentials/* frontend routes using D1 access checks', async () => {
    const unauth = await worker.fetch(
      new Request('https://afrigenai.example/credentials'),
      env,
    );
    assert.equal(unauth.status, 401);

    const uninvited = await worker.fetch(
      new Request('https://afrigenai.example/credentials/docs', {
        headers: { 'Cf-Access-Jwt-Assertion': uninvitedToken },
      }),
      env,
    );
    assert.equal(uninvited.status, 403);

    // Seed active client + active invitation in D1
    const futureIso = new Date(Date.now() + 3600_000).toISOString();
    const nowIso = new Date().toISOString();
    sqlite
      .prepare(
        `INSERT INTO CLIENTS (id, email, client_name, status, created_at) VALUES (?, ?, ?, 'active', ?)`,
      )
      .run('c-1', 'client@enterprise.example', 'Enterprise Client', nowIso);
    sqlite
      .prepare(
        `INSERT INTO INVITATIONS (id, client_id, invitation_status, invited_at, expires_at, revoked_at) VALUES (?, ?, 'active', ?, ?, NULL)`,
      )
      .run('inv-1', 'c-1', nowIso, futureIso);

    const activeClient = await worker.fetch(
      new Request('https://afrigenai.example/credentials', {
        headers: { 'Cf-Access-Jwt-Assertion': clientToken },
      }),
      env,
    );
    assert.equal(activeClient.status, 200);

    // Revoke invitation -> immediately denied at Worker level
    sqlite
      .prepare(
        `UPDATE INVITATIONS SET invitation_status = 'revoked', revoked_at = ? WHERE id = 'inv-1'`,
      )
      .run(nowIso);
    const revokedClient = await worker.fetch(
      new Request('https://afrigenai.example/credentials', {
        headers: { 'Cf-Access-Jwt-Assertion': clientToken },
      }),
      env,
    );
    assert.equal(revokedClient.status, 403);
  });

  it('7. Preserves public access to /, /assets/*, /request-access, and /api/access-requests', async () => {
    for (const path of ['/', '/assets/app.js', '/request-access']) {
      const res = await worker.fetch(
        new Request(`https://afrigenai.example${path}`),
        env,
      );
      assert.equal(res.status, 200);
    }

    const reqAccessRes = await worker.fetch(
      new Request('https://afrigenai.example/api/access-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.77',
        },
        body: JSON.stringify({
          name: 'Public Reviewer',
          businessEmail: 'reviewer@company.example',
          companyName: 'Company Inc',
          reason: 'Evaluating AI backend services for our platform.',
        }),
      }),
      env,
    );
    assert.equal(reqAccessRes.status, 202);
  });

  it('8. Fails closed with 503 when RATE_LIMIT_SALT is missing or whitespace', async () => {
    const missingSaltEnv = { ...env, RATE_LIMIT_SALT: '' };
    const blankSaltEnv = { ...env, RATE_LIMIT_SALT: '   ' };

    for (const badEnv of [missingSaltEnv, blankSaltEnv]) {
      const res = await worker.fetch(
        new Request('https://afrigenai.example/api/health', {
          headers: { 'CF-Connecting-IP': '198.51.100.10' },
        }),
        badEnv,
      );
      assert.equal(res.status, 503);
    }
  });

  it('9. Fails safely when Cloudflare Access or ADMIN_EMAIL configuration is missing', async () => {
    const missingTeamEnv = { ...env, CF_ACCESS_TEAM_DOMAIN: '' };
    const missingAudEnv = { ...env, CF_ACCESS_AUD: '' };
    const missingAdminEnv = { ...env, ADMIN_EMAIL: '' };

    const resTeam = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/dashboard', {
        headers: { 'Cf-Access-Jwt-Assertion': adminToken },
      }),
      missingTeamEnv,
    );
    assert.equal(resTeam.status, 503);

    const resAud = await worker.fetch(
      new Request('https://afrigenai.example/admin', {
        headers: { 'Cf-Access-Jwt-Assertion': adminToken },
      }),
      missingAudEnv,
    );
    assert.equal(resAud.status, 503);

    const resAdmin = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/dashboard', {
        headers: { 'Cf-Access-Jwt-Assertion': adminToken },
      }),
      missingAdminEnv,
    );
    assert.equal(resAdmin.status, 403);
  });

  it('10. Tightens Origin and Sec-Fetch-Site validation on admin mutations', async () => {
    const missingOrigin = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: JSON.stringify({ clientId: 'c1' }),
      }),
      env,
    );
    assert.equal(missingOrigin.status, 403);

    const sameSiteSubdomain = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/clients/suspend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://afrigenai.example',
          'Sec-Fetch-Site': 'same-site',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: JSON.stringify({ clientId: 'c1' }),
      }),
      env,
    );
    assert.equal(sameSiteSubdomain.status, 403);
  });

  it('11. Ignores spoofable X-Forwarded-For for IP rate-limit bucketing', async () => {
    // 5 allowed requests to /api/access-requests per 10 min per IP bucket.
    // Sending different X-Forwarded-For headers without CF-Connecting-IP must still hit 429 on the 6th request.
    for (let i = 1; i <= 5; i += 1) {
      const res = await worker.fetch(
        new Request('https://afrigenai.example/api/access-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': `203.0.113.${i}`,
          },
          body: JSON.stringify({
            name: `User ${i}`,
            businessEmail: `user${i}@company.example`,
            companyName: 'Company Inc',
            reason: 'Evaluating AI backend services for our platform.',
          }),
        }),
        env,
      );
      assert.equal(res.status, 202);
    }

    const blocked = await worker.fetch(
      new Request('https://afrigenai.example/api/access-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.99',
        },
        body: JSON.stringify({
          name: 'User 6',
          businessEmail: 'user6@company.example',
          companyName: 'Company Inc',
          reason: 'Evaluating AI backend services for our platform.',
        }),
      }),
      env,
    );
    assert.equal(blocked.status, 429);
  });

  it('12. Returns 401 on malformed JWT null/array segments or invalid signature base64url and 400 on non-object admin JSON body', async () => {
    const nullSegmentJwt = `${toBase64Url('null')}.${toBase64Url('{}')}.${toBase64Url('sig')}`;
    const nullRes = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/me', {
        headers: { 'Cf-Access-Jwt-Assertion': nullSegmentJwt },
      }),
      env,
    );
    assert.equal(nullRes.status, 401);

    const [h, p] = adminToken.split('.');
    const badSigJwt = `${h}.${p}.!!!invalid-base64url!!!`;
    const badSigRes = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/me', {
        headers: { 'Cf-Access-Jwt-Assertion': badSigJwt },
      }),
      env,
    );
    assert.equal(badSigRes.status, 401);

    const arrayBodyRes = await worker.fetch(
      new Request('https://afrigenai.example/api/admin/invitations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://afrigenai.example',
          'Sec-Fetch-Site': 'same-origin',
          'Cf-Access-Jwt-Assertion': adminToken,
        },
        body: '[]',
      }),
      env,
    );
    assert.equal(arrayBodyRes.status, 400);
  });
});
