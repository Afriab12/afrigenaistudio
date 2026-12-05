import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { buildWatermarkText } from '../src/utils/watermark.ts';
import { clearJwksCache } from '../worker/auth.ts';
import { grantOrReactivateDocumentPermission } from '../worker/db.ts';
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

describe('Stage D Client Credentials Room & Document Security Tests', () => {
  const TEAM_DOMAIN = 'test-team.cloudflareaccess.com';
  const ISSUER = `https://${TEAM_DOMAIN}`;
  const AUD = 'test-audience-tag-123';
  const ADMIN_EMAIL = 'admin@afrigenai.example';
  const CLIENT_A = 'client-a@company.example';
  const CLIENT_B = 'client-b@company.example';
  const UNKNOWN_USER = 'stranger@unknown.example';
  const DOC_RESUME = 'abdullahi-abdulraheem-resume.pdf';
  const DOC_BOOTCAMP = 'ai-backend-engineer-bootcamp-certificate.jpeg';
  const DOC_ANTIGRAVITY = 'antigravity-backend-engineers-certificate.pdf';

  const SUPABASE_URL = 'https://xfkbsmwurnonzxjxdsrd.supabase.co';
  const SUPABASE_BUCKET = 'afrigenaistudio-private';
  const SUPABASE_SECRET_KEY = 'sb_secret_test_key';

  let sqlite: DatabaseSync;
  let db: D1Database;
  let env: Env;
  let storageObjects: Map<string, Uint8Array>;
  let storageMode: 'normal' | 'upstream-500' | 'network-error' = 'normal';
  let storageFetchCount = 0;
  let lastStorageRequest: { url: string; auth: string | null; apikey: string | null } | null = null;
  let originalFetch: typeof globalThis.fetch;
  let tokenClientA: string;
  let tokenClientB: string;
  let tokenUnknown: string;

  beforeEach(async () => {
    clearJwksCache();
    storageMode = 'normal';
    storageFetchCount = 0;
    lastStorageRequest = null;
    sqlite = new DatabaseSync(':memory:');
    const migrationSql = readFileSync(
      new URL('../migrations/0001_credentials_portal.sql', import.meta.url),
      'utf8',
    );
    sqlite.exec(migrationSql);
    db = createSqliteD1Adapter(sqlite);

    const keyPair = await generateTestKeyPair('kid-1');
    const exp = Math.floor(Date.now() / 1000) + 600;
    tokenClientA = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: CLIENT_A,
    });
    tokenClientB = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: CLIENT_B,
    });
    tokenUnknown = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: UNKNOWN_USER,
    });

    storageObjects = new Map<string, Uint8Array>([
      [DOC_RESUME, new TextEncoder().encode('%PDF-1.4 resume-bytes')],
      [DOC_BOOTCAMP, new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    ]);

    originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === `${ISSUER}/cdn-cgi/access/certs`) {
        return new Response(JSON.stringify({ keys: [keyPair.publicJwk] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const prefix = `${SUPABASE_URL}/storage/v1/object/authenticated/${SUPABASE_BUCKET}/`;
      if (url.startsWith(prefix)) {
        storageFetchCount += 1;
        const headers = new Headers(init?.headers);
        lastStorageRequest = {
          url,
          auth: headers.get('Authorization'),
          apikey: headers.get('apikey'),
        };
        if (storageMode === 'network-error') {
          throw new Error('ECONNRESET internal upstream socket detail');
        }
        if (storageMode === 'upstream-500') {
          return new Response(
            JSON.stringify({ error: 'Internal Supabase secret detail' }),
            { status: 500 },
          );
        }
        const key = decodeURIComponent(url.slice(prefix.length));
        const bytes = storageObjects.get(key);
        if (!bytes) {
          return new Response(
            JSON.stringify({ error: 'Object not found in Supabase' }),
            { status: 404 },
          );
        }
        return new Response(new Uint8Array(bytes), { status: 200 });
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
      SUPABASE_URL,
      SUPABASE_STORAGE_BUCKET: SUPABASE_BUCKET,
      SUPABASE_SECRET_KEY,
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

  function seedClient(
    email: string,
    options: {
      clientStatus?: 'active' | 'suspended' | 'revoked';
      invitationStatus?: 'active' | 'revoked' | 'expired';
      expiresAt?: string;
      revokedAt?: string | null;
    } = {},
  ): string {
    const clientId = crypto.randomUUID();
    sqlite
      .prepare(
        `INSERT INTO CLIENTS (id, email, client_name, status) VALUES (?, ?, ?, ?)`,
      )
      .run(clientId, email, 'Authorized Client', options.clientStatus ?? 'active');
    sqlite
      .prepare(
        `INSERT INTO INVITATIONS (id, client_id, invitation_status, expires_at, revoked_at) VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        crypto.randomUUID(),
        clientId,
        options.invitationStatus ?? 'active',
        options.expiresAt ?? new Date(Date.now() + 3600_000).toISOString(),
        options.revokedAt ?? null,
      );
    return clientId;
  }

  it('1-2. Denies unauthenticated (401) and unauthorized email (403 NO_ACTIVE_INVITATION)', async () => {
    const unauth = await worker.fetch(
      new Request('https://example.com/api/credentials/me'),
      env,
    );
    assert.equal(unauth.status, 401);

    const unknown = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': tokenUnknown },
      }),
      env,
    );
    assert.equal(unknown.status, 403);
    const body = (await unknown.json()) as { code: string };
    assert.equal(body.code, 'NO_ACTIVE_INVITATION');
  });

  it('3-5. Returns specific 403 codes for expired invitation, revoked invitation, and suspended client', async () => {
    seedClient(CLIENT_A, {
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    });
    const expiredRes = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(expiredRes.status, 403);
    assert.equal(
      ((await expiredRes.json()) as { code: string }).code,
      'INVITATION_EXPIRED',
    );

    seedClient(CLIENT_B, {
      invitationStatus: 'revoked',
      revokedAt: new Date().toISOString(),
    });
    const revokedRes = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientB },
      }),
      env,
    );
    assert.equal(revokedRes.status, 403);
    assert.equal(
      ((await revokedRes.json()) as { code: string }).code,
      'ACCESS_REVOKED',
    );

    const suspendedEmail = 'suspended@company.example';
    seedClient(suspendedEmail, { clientStatus: 'suspended' });
    const keyPair = await generateTestKeyPair('kid-1');
    clearJwksCache();
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ keys: [keyPair.publicJwk] }), {
        status: 200,
      })) as typeof fetch;
    const suspendedToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp: Math.floor(Date.now() / 1000) + 600,
      email: suspendedEmail,
    });
    const suspendedRes = await worker.fetch(
      new Request('https://example.com/api/credentials/me', {
        headers: { 'Cf-Access-Jwt-Assertion': suspendedToken },
      }),
      env,
    );
    assert.equal(suspendedRes.status, 403);
    assert.equal(
      ((await suspendedRes.json()) as { code: string }).code,
      'CLIENT_SUSPENDED',
    );
  });

  it('6-9. Enforces document authorization, cross-client isolation, revoked & expired permissions', async () => {
    const clientAId = seedClient(CLIENT_A);
    const clientBId = seedClient(CLIENT_B);
    const future = new Date(Date.now() + 3600_000).toISOString();
    const past = new Date(Date.now() - 60_000).toISOString();

    await grantOrReactivateDocumentPermission(db, clientAId, DOC_RESUME, future);
    await grantOrReactivateDocumentPermission(
      db,
      clientBId,
      DOC_BOOTCAMP,
      future,
    );

    // Unknown document key
    const unknownDoc = await worker.fetch(
      new Request('https://example.com/api/credentials/documents/nonexistent.pdf', {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(unknownDoc.status, 404);

    // Cross-client isolation
    const crossClient = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_BOOTCAMP}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(crossClient.status, 403);

    // Revoked permission
    sqlite
      .prepare(
        `UPDATE DOCUMENT_PERMISSIONS SET revoked_at = ? WHERE client_id = ? AND document_key = ?`,
      )
      .run(new Date().toISOString(), clientAId, DOC_RESUME);
    const revokedDoc = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_RESUME}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(revokedDoc.status, 403);

    // Expired permission
    await grantOrReactivateDocumentPermission(db, clientAId, DOC_RESUME, past);
    const expiredDoc = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_RESUME}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(expiredDoc.status, 403);
  });

  it('10-11. Handles missing R2 object (404) and serves authorized documents with private no-store headers', async () => {
    const clientAId = seedClient(CLIENT_A);
    const future = new Date(Date.now() + 3600_000).toISOString();

    await grantOrReactivateDocumentPermission(
      db,
      clientAId,
      DOC_ANTIGRAVITY,
      future,
    );
    await grantOrReactivateDocumentPermission(db, clientAId, DOC_RESUME, future);
    await grantOrReactivateDocumentPermission(
      db,
      clientAId,
      DOC_BOOTCAMP,
      future,
    );

    // Missing in Supabase Storage
    const missingStorage = await worker.fetch(
      new Request(
        `https://example.com/api/credentials/documents/${DOC_ANTIGRAVITY}`,
        { headers: { 'Cf-Access-Jwt-Assertion': tokenClientA } },
      ),
      env,
    );
    assert.equal(missingStorage.status, 404);
    const missingText = await missingStorage.text();
    assert.equal(missingText.includes('supabase'), false);

    // Authorized PDF streamed from private authenticated Supabase endpoint
    const pdfRes = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_RESUME}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('Content-Type'), 'application/pdf');
    assert.equal(pdfRes.headers.get('Content-Disposition'), 'inline');
    assert.equal(
      pdfRes.headers.get('Cache-Control'),
      'private, no-store, no-cache, must-revalidate',
    );
    assert.equal(pdfRes.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(await pdfRes.text(), '%PDF-1.4 resume-bytes');
    assert.equal(
      lastStorageRequest?.url,
      `${SUPABASE_URL}/storage/v1/object/authenticated/${SUPABASE_BUCKET}/${DOC_RESUME}`,
    );
    assert.equal(
      lastStorageRequest?.auth,
      `Bearer ${SUPABASE_SECRET_KEY}`,
    );
    assert.equal(lastStorageRequest?.apikey, SUPABASE_SECRET_KEY);

    // Authorized JPEG
    const jpgRes = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_BOOTCAMP}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(jpgRes.status, 200);
    assert.equal(jpgRes.headers.get('Content-Type'), 'image/jpeg');
  });

  it('12. Builds accurate client-specific watermark text', () => {
    const text = buildWatermarkText(
      '  Client.Name@Company.COM ',
      new Date('2026-12-04T10:15:00Z'),
    );
    assert.equal(
      text,
      'AfriGen AI Studio • client.name@company.com • 2026-12-04',
    );
  });

  it('13. Sanitizes Supabase upstream/network errors and checks authorization before any storage fetch', async () => {
    const clientAId = seedClient(CLIENT_A);
    const future = new Date(Date.now() + 3600_000).toISOString();
    await grantOrReactivateDocumentPermission(db, clientAId, DOC_RESUME, future);

    // Unauthorized document must NOT hit Supabase Storage
    const beforeCount = storageFetchCount;
    const unauthDoc = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_BOOTCAMP}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(unauthDoc.status, 403);
    assert.equal(storageFetchCount, beforeCount);

    // Upstream 500 error is sanitized to 503 without leaking Supabase URL or secret
    storageMode = 'upstream-500';
    const upstreamErr = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_RESUME}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(upstreamErr.status, 503);
    const upstreamBody = await upstreamErr.text();
    assert.equal(upstreamBody.includes('supabase'), false);
    assert.equal(upstreamBody.includes('sb_secret'), false);

    // Network error is sanitized to 503 without leaking socket details
    storageMode = 'network-error';
    const netErr = await worker.fetch(
      new Request(`https://example.com/api/credentials/documents/${DOC_RESUME}`, {
        headers: { 'Cf-Access-Jwt-Assertion': tokenClientA },
      }),
      env,
    );
    assert.equal(netErr.status, 503);
    const netBody = await netErr.text();
    assert.equal(netBody.includes('ECONNRESET'), false);
  });
});
