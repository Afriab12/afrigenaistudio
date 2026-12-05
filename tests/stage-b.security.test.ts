import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { clearJwksCache } from '../worker/auth.ts';
import {
  checkDocumentPermission,
  grantOrReactivateDocumentPermission,
  revokeDocumentPermission,
} from '../worker/db.ts';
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
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
): Promise<string> {
  const encodedHeader = toBase64Url(JSON.stringify(header));
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const data = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);
  const sig = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, data),
  );
  return `${encodedHeader}.${encodedPayload}.${toBase64Url(sig)}`;
}

describe('Stage B Security Hardening Tests', () => {
  const TEAM_DOMAIN = 'test-team.cloudflareaccess.com';
  const ISSUER = `https://${TEAM_DOMAIN}`;
  const AUD = 'test-audience-tag-123';
  const ADMIN_EMAIL = 'admin@afrigenai.example';
  const CLIENT_EMAIL = 'client@company.example';
  const DOC_KEY = 'abdullahi-abdulraheem-resume.pdf';

  let sqlite: DatabaseSync;
  let db: D1Database;
  let env: Env;
  let originalFetch: typeof globalThis.fetch;
  let key1: Awaited<ReturnType<typeof generateTestKeyPair>>;
  let key2: Awaited<ReturnType<typeof generateTestKeyPair>>;
  let jwksMode: 'key1' | 'key2' | 'fail' = 'key1';

  beforeEach(async () => {
    clearJwksCache();
    sqlite = new DatabaseSync(':memory:');
    const migrationSql = readFileSync(
      new URL('../migrations/0001_credentials_portal.sql', import.meta.url),
      'utf8',
    );
    sqlite.exec(migrationSql);
    db = createSqliteD1Adapter(sqlite);

    key1 = await generateTestKeyPair('kid-1');
    key2 = await generateTestKeyPair('kid-2');
    jwksMode = 'key1';

    originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === `${ISSUER}/cdn-cgi/access/certs`) {
        if (jwksMode === 'fail') {
          return new Response('Upstream error', { status: 500 });
        }
        const activeKey = jwksMode === 'key1' ? key1.publicJwk : key2.publicJwk;
        return new Response(JSON.stringify({ keys: [activeKey] }), {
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

  function seedActiveClient(
    email = CLIENT_EMAIL,
    expiresAt = new Date(Date.now() + 3600_000).toISOString(),
  ): string {
    const clientId = crypto.randomUUID();
    sqlite
      .prepare(
        `INSERT INTO CLIENTS (id, email, client_name, status) VALUES (?, ?, ?, 'active')`,
      )
      .run(clientId, email, 'Test Client');
    sqlite
      .prepare(
        `INSERT INTO INVITATIONS (id, client_id, invitation_status, expires_at) VALUES (?, ?, 'active', ?)`,
      )
      .run(crypto.randomUUID(), clientId, expiresAt);
    return clientId;
  }

  it('1. Reauthorizes a revoked document permission without duplicate rows', async () => {
    const clientId = seedActiveClient();
    const future1 = new Date(Date.now() + 3600_000).toISOString();
    const future2 = new Date(Date.now() + 7200_000).toISOString();

    const firstGrant = await grantOrReactivateDocumentPermission(
      db,
      clientId,
      DOC_KEY,
      future1,
    );
    assert.equal(firstGrant.reactivated, false);

    const active1 = await checkDocumentPermission(db, CLIENT_EMAIL, DOC_KEY);
    assert.ok(active1);

    const revoked = await revokeDocumentPermission(db, clientId, DOC_KEY);
    assert.equal(revoked, true);

    const denied = await checkDocumentPermission(db, CLIENT_EMAIL, DOC_KEY);
    assert.equal(denied, null);

    const reauthorized = await grantOrReactivateDocumentPermission(
      db,
      clientId,
      DOC_KEY,
      future2,
    );
    assert.equal(reauthorized.reactivated, true);
    assert.equal(reauthorized.id, firstGrant.id);

    const rowCount = sqlite
      .prepare(
        `SELECT COUNT(*) as cnt FROM DOCUMENT_PERMISSIONS WHERE client_id = ? AND document_key = ?`,
      )
      .get(clientId, DOC_KEY) as { cnt: number };
    assert.equal(rowCount.cnt, 1);

    const active2 = await checkDocumentPermission(db, CLIENT_EMAIL, DOC_KEY);
    assert.ok(active2);
    assert.equal(active2.permission.revoked_at, null);
    assert.equal(active2.permission.expires_at, future2);
  });

  it('2. Denies access when document permission is expired', async () => {
    const clientId = seedActiveClient();
    const past = new Date(Date.now() - 60_000).toISOString();
    await grantOrReactivateDocumentPermission(db, clientId, DOC_KEY, past);

    const token = await signTestJwt(
      key1.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: CLIENT_EMAIL,
      },
    );

    const res = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_KEY}`, {
        headers: { 'Cf-Access-Jwt-Assertion': token },
      }),
      env,
    );
    assert.equal(res.status, 403);
  });

  it('3. Rejects invalid JWT signature and non-RS256 algorithm', async () => {
    const wrongKey = await generateTestKeyPair('kid-1');
    const badSigToken = await signTestJwt(
      wrongKey.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: CLIENT_EMAIL,
      },
    );

    const res1 = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': badSigToken },
      }),
      env,
    );
    assert.equal(res1.status, 401);

    const hsToken = `${toBase64Url(JSON.stringify({ alg: 'HS256', kid: 'kid-1' }))}.${toBase64Url(JSON.stringify({ iss: ISSUER, aud: [AUD], exp: Math.floor(Date.now() / 1000) + 300, email: CLIENT_EMAIL }))}.fakesig`;
    const res2 = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': hsToken },
      }),
      env,
    );
    assert.equal(res2.status, 401);
  });

  it('4. Rejects JWT with wrong audience', async () => {
    const token = await signTestJwt(
      key1.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: ['wrong-audience'],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: CLIENT_EMAIL,
      },
    );

    const res = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': token },
      }),
      env,
    );
    assert.equal(res.status, 401);
  });

  it('5. Rejects expired JWT', async () => {
    const token = await signTestJwt(
      key1.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) - 60,
        email: CLIENT_EMAIL,
      },
    );

    const res = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': token },
      }),
      env,
    );
    assert.equal(res.status, 401);
  });

  it('6. Fails closed on JWKS fetch failure and supports key rotation', async () => {
    jwksMode = 'fail';
    const token1 = await signTestJwt(
      key1.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: ADMIN_EMAIL,
      },
    );

    const failRes = await worker.fetch(
      new Request('https://example.com/api/admin/me', {
        headers: { 'Cf-Access-Jwt-Assertion': token1 },
      }),
      env,
    );
    assert.equal(failRes.status, 503);

    // Key rotation: cache key-1, then rotate JWKS to key-2 and present kid-2
    jwksMode = 'key1';
    const ok1 = await worker.fetch(
      new Request('https://example.com/api/admin/me', {
        headers: { 'Cf-Access-Jwt-Assertion': token1 },
      }),
      env,
    );
    assert.equal(ok1.status, 200);

    jwksMode = 'key2';
    const token2 = await signTestJwt(
      key2.privateKey,
      { alg: 'RS256', kid: 'kid-2' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: ADMIN_EMAIL,
      },
    );
    const ok2 = await worker.fetch(
      new Request('https://example.com/api/admin/me', {
        headers: { 'Cf-Access-Jwt-Assertion': token2 },
      }),
      env,
    );
    assert.equal(ok2.status, 200);
  });

  it('7. Denies non-admin user on admin endpoints even with spoofed headers', async () => {
    const clientToken = await signTestJwt(
      key1.privateKey,
      { alg: 'RS256', kid: 'kid-1' },
      {
        iss: ISSUER,
        aud: [AUD],
        exp: Math.floor(Date.now() / 1000) + 300,
        email: CLIENT_EMAIL,
      },
    );

    const denied = await worker.fetch(
      new Request('https://example.com/api/admin/me', {
        headers: {
          'Cf-Access-Jwt-Assertion': clientToken,
          'Cf-Access-Authenticated-User-Email': ADMIN_EMAIL,
          'X-Admin-Role': 'admin',
        },
      }),
      env,
    );
    assert.equal(denied.status, 403);
  });

  it('8. Enforces shared D1 rate limiting and returns 429 with Retry-After', async () => {
    for (let i = 0; i < 60; i += 1) {
      const res = await worker.fetch(
        new Request('https://example.com/api/health', {
          headers: { 'CF-Connecting-IP': '203.0.113.42' },
        }),
        env,
      );
      assert.equal(res.status, 200);
    }

    const limited = await worker.fetch(
      new Request('https://example.com/api/health', {
        headers: { 'CF-Connecting-IP': '203.0.113.42' },
      }),
      env,
    );
    assert.equal(limited.status, 429);
    assert.ok(Number(limited.headers.get('Retry-After')) >= 1);
    assert.equal(
      limited.headers.get('Cache-Control'),
      'private, no-store, no-cache, must-revalidate',
    );
  });
});
