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

describe('Stage C Administrator Portal & Revocation Tests', () => {
  const TEAM_DOMAIN = 'test-team.cloudflareaccess.com';
  const ISSUER = `https://${TEAM_DOMAIN}`;
  const AUD = 'test-audience-tag-123';
  const ADMIN_EMAIL = 'admin@afrigenai.example';
  const CLIENT_A = 'client-a@company.example';
  const CLIENT_B = 'client-b@company.example';
  const DOC_RESUME = 'abdullahi-abdulraheem-resume.pdf';
  const DOC_BOOTCAMP = 'ai-backend-engineer-bootcamp-certificate.jpeg';

  let sqlite: DatabaseSync;
  let env: Env;
  let originalFetch: typeof globalThis.fetch;
  let adminToken: string;
  let clientAToken: string;
  let clientBToken: string;

  beforeEach(async () => {
    clearJwksCache();
    sqlite = new DatabaseSync(':memory:');
    const migration1 = readFileSync(
      new URL('../migrations/0001_credentials_portal.sql', import.meta.url),
      'utf8',
    );
    const migration2 = readFileSync(
      new URL('../migrations/0002_access_requests_review.sql', import.meta.url),
      'utf8',
    );
    sqlite.exec(migration1);
    sqlite.exec(migration2);
    const db = createSqliteD1Adapter(sqlite);

    const keyPair = await generateTestKeyPair('kid-1');
    const exp = Math.floor(Date.now() / 1000) + 600;
    adminToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: ADMIN_EMAIL,
    });
    clientAToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: CLIENT_A,
    });
    clientBToken = await signTestJwt(keyPair.privateKey, 'kid-1', {
      iss: ISSUER,
      aud: [AUD],
      exp,
      email: CLIENT_B,
    });

    const storageObjects = new Map<string, Uint8Array>([
      [DOC_RESUME, new TextEncoder().encode('%PDF-1.4 resume')],
      [DOC_BOOTCAMP, new Uint8Array([0xff, 0xd8, 0xff, 0xe0])],
    ]);
    const SUPABASE_URL = 'https://xfkbsmwurnonzxjxdsrd.supabase.co';
    const SUPABASE_BUCKET = 'afrigenaistudio-private';

    originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === `${ISSUER}/cdn-cgi/access/certs`) {
        return new Response(JSON.stringify({ keys: [keyPair.publicJwk] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const prefix = `${SUPABASE_URL}/storage/v1/object/authenticated/${SUPABASE_BUCKET}/`;
      if (url.startsWith(prefix)) {
        const key = decodeURIComponent(url.slice(prefix.length));
        const bytes = storageObjects.get(key);
        if (!bytes) {
          return new Response('Not found', { status: 404 });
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

  async function apiCall(
    path: string,
    options: { method?: string; token?: string; body?: unknown; extraHeaders?: Record<string, string> } = {},
  ) {
    const method = options.method ?? 'GET';
    const headers: Record<string, string> = { ...(options.extraHeaders ?? {}) };
    if (options.token) {
      headers['Cf-Access-Jwt-Assertion'] = options.token;
    }
    if (method !== 'GET' && method !== 'HEAD') {
      headers['Origin'] ??= 'https://example.com';
      headers['Sec-Fetch-Site'] ??= 'same-origin';
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    return worker.fetch(
      new Request(`https://example.com${path}`, {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      }),
      env,
    );
  }

  it('1-3. Denies unauthenticated (401), unauthorized user (403), and spoofed admin headers (403)', async () => {
    const unauth = await apiCall('/api/admin/dashboard');
    assert.equal(unauth.status, 401);

    const nonAdmin = await apiCall('/api/admin/dashboard', {
      token: clientAToken,
    });
    assert.equal(nonAdmin.status, 403);

    const spoofed = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: clientAToken,
      extraHeaders: {
        'X-Admin-Role': 'admin',
        'Cf-Access-Authenticated-User-Email': ADMIN_EMAIL,
      },
      body: {
        clientName: 'Spoof',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });
    assert.equal(spoofed.status, 403);
  });

  it('4-6. Valid admin creates invitation, rejects invalid data (400), and blocks duplicates (409)', async () => {
    const dash = await apiCall('/api/admin/dashboard', { token: adminToken });
    assert.equal(dash.status, 200);
    const dashJson = (await dash.json()) as {
      emailDeliveryConfigured: boolean;
      selectableDocuments: Array<{ key: string }>;
    };
    assert.equal(dashJson.emailDeliveryConfigured, false);
    assert.equal(dashJson.selectableDocuments.length, 3);

    const badEmail = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: 'not-an-email',
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });
    assert.equal(badEmail.status, 400);

    const pastExpiry = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      },
    });
    assert.equal(pastExpiry.status, 400);

    const created = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME, DOC_BOOTCAMP],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });
    assert.equal(created.status, 201);
    const createdJson = (await created.json()) as { deliveryStatus: string };
    assert.equal(createdJson.deliveryStatus, 'manual_pending_email_config');

    const duplicate = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });
    assert.equal(duplicate.status, 409);
  });

  it('7-8. Individual permission revocation and reactivation work cleanly', async () => {
    const expiresAt = new Date(Date.now() + 3600_000).toISOString();
    const created = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME, DOC_BOOTCAMP],
        expiresAt,
      },
    });
    const { client } = (await created.json()) as { client: { id: string } };

    // Revoke only DOC_RESUME
    const revokeRes = await apiCall('/api/admin/permissions/revoke', {
      method: 'POST',
      token: adminToken,
      body: { clientId: client.id, documentKey: DOC_RESUME },
    });
    assert.equal(revokeRes.status, 200);

    const deniedDoc = await apiCall(
      `/api/credentials/documents/${DOC_RESUME}`,
      { token: clientAToken },
    );
    assert.equal(deniedDoc.status, 403);

    const allowedDoc = await apiCall(
      `/api/credentials/documents/${DOC_BOOTCAMP}`,
      { token: clientAToken },
    );
    assert.equal(allowedDoc.status, 200);

    // Reactivate DOC_RESUME
    const reactivateRes = await apiCall('/api/admin/permissions', {
      method: 'POST',
      token: adminToken,
      body: {
        clientId: client.id,
        documentKey: DOC_RESUME,
        expiresAt: new Date(Date.now() + 7200_000).toISOString(),
      },
    });
    assert.equal(reactivateRes.status, 200);
    const reactivateJson = (await reactivateRes.json()) as {
      reactivated: boolean;
    };
    assert.equal(reactivateJson.reactivated, true);

    const allowedAgain = await apiCall(
      `/api/credentials/documents/${DOC_RESUME}`,
      { token: clientAToken },
    );
    assert.equal(allowedAgain.status, 200);
  });

  it('9-10. Client suspension, reactivation, and complete revocation are enforced immediately', async () => {
    const created = await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });
    const { client } = (await created.json()) as { client: { id: string } };

    const suspend = await apiCall('/api/admin/clients/suspend', {
      method: 'POST',
      token: adminToken,
      body: { clientId: client.id },
    });
    assert.equal(suspend.status, 200);

    const whileSuspended = await apiCall('/api/credentials/me', {
      token: clientAToken,
    });
    assert.equal(whileSuspended.status, 403);

    const reactivate = await apiCall('/api/admin/clients/reactivate', {
      method: 'POST',
      token: adminToken,
      body: { clientId: client.id },
    });
    assert.equal(reactivate.status, 200);

    const whileActive = await apiCall('/api/credentials/me', {
      token: clientAToken,
    });
    assert.equal(whileActive.status, 200);

    const revokeAll = await apiCall('/api/admin/clients/revoke', {
      method: 'POST',
      token: adminToken,
      body: { clientId: client.id },
    });
    assert.equal(revokeAll.status, 200);

    const afterRevoke = await apiCall(
      `/api/credentials/documents/${DOC_RESUME}`,
      { token: clientAToken },
    );
    assert.equal(afterRevoke.status, 403);
  });

  it('11-12. Enforces expired invitation denial and cross-client document isolation', async () => {
    // Client A gets only DOC_RESUME; Client B gets only DOC_BOOTCAMP
    await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client A',
        email: CLIENT_A,
        documentKeys: [DOC_RESUME],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });

    await apiCall('/api/admin/invitations', {
      method: 'POST',
      token: adminToken,
      body: {
        clientName: 'Client B',
        email: CLIENT_B,
        documentKeys: [DOC_BOOTCAMP],
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
      },
    });

    // Cross-client isolation
    const aWantsBDoc = await apiCall(
      `/api/credentials/documents/${DOC_BOOTCAMP}`,
      { token: clientAToken },
    );
    assert.equal(aWantsBDoc.status, 403);

    const bWantsADoc = await apiCall(
      `/api/credentials/documents/${DOC_RESUME}`,
      { token: clientBToken },
    );
    assert.equal(bWantsADoc.status, 403);

    // Expire Client A's invitation directly in DB to simulate time passing
    sqlite
      .prepare(`UPDATE INVITATIONS SET expires_at = ?`)
      .run(new Date(Date.now() - 10_000).toISOString());

    const expiredAccess = await apiCall('/api/credentials/me', {
      token: clientAToken,
    });
    assert.equal(expiredAccess.status, 403);

    const logsRes = await apiCall('/api/admin/access-logs', {
      token: adminToken,
    });
    assert.equal(logsRes.status, 200);
  });
});
