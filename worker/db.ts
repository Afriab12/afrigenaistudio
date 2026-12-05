import type {
  AccessLogRow,
  AccessRequestRow,
  AccessRequestStatus,
  ClientRow,
  DocumentPermissionRow,
  InvitationRow,
} from './types.ts';

export interface ActiveClientAccess {
  client: ClientRow;
  invitation: InvitationRow;
  permissions: DocumentPermissionRow[];
}

export async function getActiveClientAccess(
  db: D1Database,
  verifiedEmail: string,
): Promise<ActiveClientAccess | null> {
  const nowIso = new Date().toISOString();

  const client = await db
    .prepare(
      `SELECT id, email, client_name, status, created_at
       FROM CLIENTS
       WHERE email = ? AND status = 'active'
       LIMIT 1`,
    )
    .bind(verifiedEmail.toLowerCase())
    .first<ClientRow>();

  if (!client) return null;

  const invitation = await db
    .prepare(
      `SELECT id, client_id, invitation_status, invited_at, expires_at, revoked_at
       FROM INVITATIONS
       WHERE client_id = ?
         AND invitation_status = 'active'
         AND revoked_at IS NULL
         AND expires_at > ?
       ORDER BY invited_at DESC
       LIMIT 1`,
    )
    .bind(client.id, nowIso)
    .first<InvitationRow>();

  if (!invitation) return null;

  const permissionsResult = await db
    .prepare(
      `SELECT id, client_id, document_key, granted_at, expires_at, revoked_at
       FROM DOCUMENT_PERMISSIONS
       WHERE client_id = ?
         AND revoked_at IS NULL
         AND expires_at > ?
       ORDER BY granted_at DESC`,
    )
    .bind(client.id, nowIso)
    .all<DocumentPermissionRow>();

  return {
    client,
    invitation,
    permissions: permissionsResult.results ?? [],
  };
}

export async function checkDocumentPermission(
  db: D1Database,
  verifiedEmail: string,
  documentKey: string,
): Promise<{
  client: ClientRow;
  invitation: InvitationRow;
  permission: DocumentPermissionRow;
} | null> {
  const nowIso = new Date().toISOString();

  const client = await db
    .prepare(
      `SELECT id, email, client_name, status, created_at
       FROM CLIENTS
       WHERE email = ? AND status = 'active'
       LIMIT 1`,
    )
    .bind(verifiedEmail.toLowerCase())
    .first<ClientRow>();

  if (!client) return null;

  const invitation = await db
    .prepare(
      `SELECT id, client_id, invitation_status, invited_at, expires_at, revoked_at
       FROM INVITATIONS
       WHERE client_id = ?
         AND invitation_status = 'active'
         AND revoked_at IS NULL
         AND expires_at > ?
       ORDER BY invited_at DESC
       LIMIT 1`,
    )
    .bind(client.id, nowIso)
    .first<InvitationRow>();

  if (!invitation) return null;

  const permission = await db
    .prepare(
      `SELECT id, client_id, document_key, granted_at, expires_at, revoked_at
       FROM DOCUMENT_PERMISSIONS
       WHERE client_id = ?
         AND document_key = ?
         AND revoked_at IS NULL
         AND expires_at > ?
       LIMIT 1`,
    )
    .bind(client.id, documentKey, nowIso)
    .first<DocumentPermissionRow>();

  if (!permission) return null;

  return { client, invitation, permission };
}

export async function grantOrReactivateDocumentPermission(
  db: D1Database,
  clientId: string,
  documentKey: string,
  expiresAt: string,
): Promise<{ id: string; reactivated: boolean }> {
  const nowIso = new Date().toISOString();
  const existing = await db
    .prepare(
      `SELECT id, revoked_at
       FROM DOCUMENT_PERMISSIONS
       WHERE client_id = ? AND document_key = ?
       LIMIT 1`,
    )
    .bind(clientId, documentKey)
    .first<{ id: string; revoked_at: string | null }>();

  const id = existing?.id ?? crypto.randomUUID();
  const reactivated = Boolean(existing);

  await db
    .prepare(
      `INSERT INTO DOCUMENT_PERMISSIONS (id, client_id, document_key, granted_at, expires_at, revoked_at)
       VALUES (?, ?, ?, ?, ?, NULL)
       ON CONFLICT(client_id, document_key) DO UPDATE SET
         granted_at = excluded.granted_at,
         expires_at = excluded.expires_at,
         revoked_at = NULL`,
    )
    .bind(id, clientId, documentKey, nowIso, expiresAt)
    .run();

  return { id, reactivated };
}

export async function revokeDocumentPermission(
  db: D1Database,
  clientId: string,
  documentKey: string,
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const result = await db
    .prepare(
      `UPDATE DOCUMENT_PERMISSIONS
       SET revoked_at = ?
       WHERE client_id = ? AND document_key = ? AND revoked_at IS NULL`,
    )
    .bind(nowIso, clientId, documentKey)
    .run();

  const changes = Number(result.meta?.changes ?? 0);
  return changes > 0;
}

export async function checkSharedRateLimit(
  db: D1Database,
  rateKey: string,
  maxRequests: number,
  windowMs: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number; remaining: number }> {
  const nowMs = Date.now();
  const windowCutoffMs = nowMs - windowMs;

  await db
    .prepare(
      `INSERT INTO RATE_LIMITS (rate_key, window_start_ms, request_count)
       VALUES (?, ?, 1)
       ON CONFLICT(rate_key) DO UPDATE SET
         window_start_ms = CASE
           WHEN RATE_LIMITS.window_start_ms <= ? THEN excluded.window_start_ms
           ELSE RATE_LIMITS.window_start_ms
         END,
         request_count = CASE
           WHEN RATE_LIMITS.window_start_ms <= ? THEN 1
           ELSE RATE_LIMITS.request_count + 1
         END`,
    )
    .bind(rateKey, nowMs, windowCutoffMs, windowCutoffMs)
    .run();

  const row = await db
    .prepare(
      `SELECT window_start_ms, request_count
       FROM RATE_LIMITS
       WHERE rate_key = ?
       LIMIT 1`,
    )
    .bind(rateKey)
    .first<{ window_start_ms: number; request_count: number }>();

  if (!row) {
    return { allowed: false, retryAfterSeconds: 60, remaining: 0 };
  }

  if (row.request_count > maxRequests) {
    const resetAtMs = row.window_start_ms + windowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((resetAtMs - nowMs) / 1000),
    );
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, maxRequests - row.request_count),
  };
}

export async function writeAccessLog(
  db: D1Database,
  entry: {
    clientId: string | null;
    documentKey: string | null;
    eventType: string;
    requestId: string;
  },
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO ACCESS_LOGS (id, client_id, document_key, event_type, request_id)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      entry.clientId,
      entry.documentKey,
      entry.eventType,
      entry.requestId,
    )
    .run();
}

export async function listAllClients(db: D1Database): Promise<ClientRow[]> {
  const result = await db
    .prepare(
      `SELECT id, email, client_name, status, created_at
       FROM CLIENTS
       ORDER BY created_at DESC`,
    )
    .all<ClientRow>();
  return result.results ?? [];
}

export async function getClientById(
  db: D1Database,
  clientId: string,
): Promise<ClientRow | null> {
  return db
    .prepare(
      `SELECT id, email, client_name, status, created_at
       FROM CLIENTS
       WHERE id = ?
       LIMIT 1`,
    )
    .bind(clientId)
    .first<ClientRow>();
}

export async function getClientByEmail(
  db: D1Database,
  email: string,
): Promise<ClientRow | null> {
  return db
    .prepare(
      `SELECT id, email, client_name, status, created_at
       FROM CLIENTS
       WHERE email = ?
       LIMIT 1`,
    )
    .bind(email.trim().toLowerCase())
    .first<ClientRow>();
}

export async function createOrUpdateClient(
  db: D1Database,
  email: string,
  clientName: string,
): Promise<ClientRow> {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await getClientByEmail(db, normalizedEmail);
  if (existing) {
    await db
      .prepare(
        `UPDATE CLIENTS
         SET client_name = ?, status = 'active'
         WHERE id = ?`,
      )
      .bind(clientName.trim(), existing.id)
      .run();
    const updated = await getClientById(db, existing.id);
    if (updated) return updated;
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO CLIENTS (id, email, client_name, status)
       VALUES (?, ?, ?, 'active')`,
    )
    .bind(id, normalizedEmail, clientName.trim())
    .run();

  const created = await getClientById(db, id);
  if (!created) {
    throw new Error('Failed to create client record.');
  }
  return created;
}

export async function hasActiveInvitation(
  db: D1Database,
  clientId: string,
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  const row = await db
    .prepare(
      `SELECT id
       FROM INVITATIONS
       WHERE client_id = ?
         AND invitation_status = 'active'
         AND revoked_at IS NULL
         AND expires_at > ?
       LIMIT 1`,
    )
    .bind(clientId, nowIso)
    .first<{ id: string }>();
  return Boolean(row);
}

export async function createInvitationRecord(
  db: D1Database,
  clientId: string,
  expiresAt: string,
): Promise<InvitationRow> {
  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO INVITATIONS (id, client_id, invitation_status, expires_at)
       VALUES (?, ?, 'active', ?)`,
    )
    .bind(id, clientId, expiresAt)
    .run();

  const row = await db
    .prepare(
      `SELECT id, client_id, invitation_status, invited_at, expires_at, revoked_at
       FROM INVITATIONS
       WHERE id = ?
       LIMIT 1`,
    )
    .bind(id)
    .first<InvitationRow>();

  if (!row) {
    throw new Error('Failed to create invitation record.');
  }
  return row;
}

export async function listAllInvitations(db: D1Database): Promise<
  Array<InvitationRow & { client_email: string; client_name: string }>
> {
  const result = await db
    .prepare(
      `SELECT i.id, i.client_id, i.invitation_status, i.invited_at, i.expires_at, i.revoked_at,
              c.email AS client_email, c.client_name AS client_name
       FROM INVITATIONS i
       INNER JOIN CLIENTS c ON c.id = i.client_id
       ORDER BY i.invited_at DESC`,
    )
    .all<InvitationRow & { client_email: string; client_name: string }>();
  return result.results ?? [];
}

export async function listAllPermissions(
  db: D1Database,
): Promise<DocumentPermissionRow[]> {
  const result = await db
    .prepare(
      `SELECT id, client_id, document_key, granted_at, expires_at, revoked_at
       FROM DOCUMENT_PERMISSIONS
       ORDER BY granted_at DESC`,
    )
    .all<DocumentPermissionRow>();
  return result.results ?? [];
}

export async function revokeInvitationById(
  db: D1Database,
  invitationId: string,
): Promise<{ clientId: string } | null> {
  const existing = await db
    .prepare(
      `SELECT id, client_id
       FROM INVITATIONS
       WHERE id = ?
       LIMIT 1`,
    )
    .bind(invitationId)
    .first<{ id: string; client_id: string }>();

  if (!existing) return null;

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE INVITATIONS
       SET invitation_status = 'revoked', revoked_at = ?
       WHERE id = ? AND revoked_at IS NULL`,
    )
    .bind(nowIso, invitationId)
    .run();

  return { clientId: existing.client_id };
}

export async function setClientStatus(
  db: D1Database,
  clientId: string,
  status: 'active' | 'suspended' | 'revoked',
): Promise<boolean> {
  const result = await db
    .prepare(
      `UPDATE CLIENTS
       SET status = ?
       WHERE id = ?`,
    )
    .bind(status, clientId)
    .run();
  return Number(result.meta?.changes ?? 0) > 0;
}

export async function revokeAllClientAccess(
  db: D1Database,
  clientId: string,
): Promise<boolean> {
  const client = await getClientById(db, clientId);
  if (!client) return false;

  const nowIso = new Date().toISOString();
  await db.batch([
    db
      .prepare(`UPDATE CLIENTS SET status = 'revoked' WHERE id = ?`)
      .bind(clientId),
    db
      .prepare(
        `UPDATE INVITATIONS
         SET invitation_status = 'revoked', revoked_at = ?
         WHERE client_id = ? AND revoked_at IS NULL`,
      )
      .bind(nowIso, clientId),
    db
      .prepare(
        `UPDATE DOCUMENT_PERMISSIONS
         SET revoked_at = ?
         WHERE client_id = ? AND revoked_at IS NULL`,
      )
      .bind(nowIso, clientId),
  ]);

  return true;
}

export async function listRecentAccessLogs(
  db: D1Database,
  limit = 100,
): Promise<
  Array<
    AccessLogRow & {
      client_email: string | null;
      client_name: string | null;
    }
  >
> {
  const safeLimit = Math.min(Math.max(1, limit), 250);
  const result = await db
    .prepare(
      `SELECT l.id, l.client_id, l.document_key, l.event_type, l.timestamp, l.request_id,
              c.email AS client_email, c.client_name AS client_name
       FROM ACCESS_LOGS l
       LEFT JOIN CLIENTS c ON c.id = l.client_id
       ORDER BY l.timestamp DESC
       LIMIT ?`,
    )
    .bind(safeLimit)
    .all<
      AccessLogRow & {
        client_email: string | null;
        client_name: string | null;
      }
    >();
  return result.results ?? [];
}

export type DenialReasonCode =
  | 'ACCESS_REVOKED'
  | 'CLIENT_SUSPENDED'
  | 'INVITATION_EXPIRED'
  | 'NO_ACTIVE_INVITATION';

export async function diagnoseClientDenialReason(
  db: D1Database,
  verifiedEmail: string,
): Promise<{ clientId: string | null; code: DenialReasonCode }> {
  const client = await getClientByEmail(db, verifiedEmail);
  if (!client) {
    return { clientId: null, code: 'NO_ACTIVE_INVITATION' };
  }
  if (client.status === 'suspended') {
    return { clientId: client.id, code: 'CLIENT_SUSPENDED' };
  }
  if (client.status === 'revoked') {
    return { clientId: client.id, code: 'ACCESS_REVOKED' };
  }

  const latestInvitation = await db
    .prepare(
      `SELECT invitation_status, expires_at, revoked_at
       FROM INVITATIONS
       WHERE client_id = ?
       ORDER BY invited_at DESC
       LIMIT 1`,
    )
    .bind(client.id)
    .first<{
      invitation_status: string;
      expires_at: string;
      revoked_at: string | null;
    }>();

  if (!latestInvitation) {
    return { clientId: client.id, code: 'NO_ACTIVE_INVITATION' };
  }
  if (
    latestInvitation.invitation_status === 'revoked' ||
    latestInvitation.revoked_at
  ) {
    return { clientId: client.id, code: 'ACCESS_REVOKED' };
  }
  if (latestInvitation.expires_at <= new Date().toISOString()) {
    return { clientId: client.id, code: 'INVITATION_EXPIRED' };
  }

  return { clientId: client.id, code: 'NO_ACTIVE_INVITATION' };
}

export async function listAccessRequests(
  db: D1Database,
): Promise<AccessRequestRow[]> {
  const result = await db
    .prepare(
      `SELECT id, name, business_email, organization, company_website, reason,
              status, review_note, reviewed_by, ip_hash, created_at, reviewed_at
       FROM ACCESS_REQUESTS
       ORDER BY created_at DESC
       LIMIT 100`,
    )
    .all<AccessRequestRow>();
  return result.results ?? [];
}

export async function createAccessRequestIfNotDuplicate(
  db: D1Database,
  input: {
    name: string;
    businessEmail: string;
    organization: string;
    companyWebsite: string | null;
    reason: string;
    ipHash: string;
  },
): Promise<{ created: boolean; id: string | null }> {
  const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const existingPending = await db
    .prepare(
      `SELECT id
       FROM ACCESS_REQUESTS
       WHERE business_email = ?
         AND status = 'pending'
         AND created_at > ?
       LIMIT 1`,
    )
    .bind(input.businessEmail.toLowerCase(), cutoffIso)
    .first<{ id: string }>();

  if (existingPending) {
    return { created: false, id: existingPending.id };
  }

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO ACCESS_REQUESTS (
         id, name, business_email, organization, company_website, reason, status, ip_hash
       ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
    )
    .bind(
      id,
      input.name,
      input.businessEmail.toLowerCase(),
      input.organization,
      input.companyWebsite,
      input.reason,
      input.ipHash,
    )
    .run();

  return { created: true, id };
}

export async function reviewAccessRequest(
  db: D1Database,
  input: {
    requestId: string;
    status: Exclude<AccessRequestStatus, 'pending'>;
    reviewNote: string | null;
    reviewedBy: string;
  },
): Promise<AccessRequestRow | null> {
  const existing = await db
    .prepare(
      `SELECT id
       FROM ACCESS_REQUESTS
       WHERE id = ?
       LIMIT 1`,
    )
    .bind(input.requestId)
    .first<{ id: string }>();

  if (!existing) return null;

  const nowIso = new Date().toISOString();
  await db
    .prepare(
      `UPDATE ACCESS_REQUESTS
       SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = ?
       WHERE id = ?`,
    )
    .bind(
      input.status,
      input.reviewNote,
      input.reviewedBy,
      nowIso,
      input.requestId,
    )
    .run();

  return db
    .prepare(
      `SELECT id, name, business_email, organization, company_website, reason,
              status, review_note, reviewed_by, ip_hash, created_at, reviewed_at
       FROM ACCESS_REQUESTS
       WHERE id = ?
       LIMIT 1`,
    )
    .bind(input.requestId)
    .first<AccessRequestRow>();
}
