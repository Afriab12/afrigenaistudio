import { isAdminEmail, verifyCloudflareAccessJwt } from './auth.ts';
import {
  createInvitationRecord,
  createOrUpdateClient,
  getClientByEmail,
  getClientById,
  grantOrReactivateDocumentPermission,
  hasActiveInvitation,
  listAccessRequests,
  listAllClients,
  listAllInvitations,
  listAllPermissions,
  listRecentAccessLogs,
  reviewAccessRequest,
  revokeAllClientAccess,
  revokeDocumentPermission,
  revokeInvitationById,
  setClientStatus,
  writeAccessLog,
} from './db.ts';
import { jsonError, jsonResponse } from './security.ts';
import {
  ADMIN_SELECTABLE_DOCUMENT_KEYS,
  ADMIN_SELECTABLE_DOCUMENTS,
  VALID_DOCUMENT_KEYS,
  type Env,
} from './types.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

function isValidFutureIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && parsed > Date.now();
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Browser-based admin mutations require a matching Origin header and, when
 * Sec-Fetch-Site is present, it must be strictly "same-origin".
 * Non-browser / automated clients performing admin mutations must explicitly
 * send a matching Origin header (and not a non-same-origin Sec-Fetch-Site)
 * or they will be rejected with 403.
 */
function isSameOriginMutationAllowed(request: Request): boolean {
  const secFetchSite = request.headers.get('Sec-Fetch-Site');
  if (secFetchSite !== null && secFetchSite !== 'same-origin') {
    return false;
  }

  const originHeader = request.headers.get('Origin');
  if (!originHeader) {
    return false;
  }

  try {
    const reqOrigin = new URL(request.url).origin;
    const suppliedOrigin = new URL(originHeader).origin;
    return suppliedOrigin === reqOrigin;
  } catch {
    return false;
  }
}

export async function handleAdminRequest(
  request: Request,
  env: Env,
  pathname: string,
  requestId: string,
): Promise<Response> {
  const identity = await verifyCloudflareAccessJwt(request, env);
  if (!isAdminEmail(identity.email, env)) {
    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: null,
      documentKey: null,
      eventType: 'ADMIN_ACCESS_DENIED',
      requestId,
    });
    return jsonError(403, 'Administrator authorization required.', requestId);
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    if (!isSameOriginMutationAllowed(request)) {
      return jsonError(
        403,
        'Cross-origin administrative mutations are not permitted.',
        requestId,
      );
    }

    const contentType = request.headers.get('Content-Type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return jsonError(
        415,
        'Content-Type must be application/json.',
        requestId,
      );
    }
  }

  if (
    (pathname === '/api/admin' || pathname === '/api/admin/me') &&
    request.method === 'GET'
  ) {
    return jsonResponse(
      { authorized: true, email: identity.email },
      200,
      requestId,
    );
  }

  if (pathname === '/api/admin/dashboard' && request.method === 'GET') {
    const [clients, invitations, permissions, accessLogs, accessRequests] =
      await Promise.all([
        listAllClients(env.CREDENTIALS_DB),
        listAllInvitations(env.CREDENTIALS_DB),
        listAllPermissions(env.CREDENTIALS_DB),
        listRecentAccessLogs(env.CREDENTIALS_DB, 100),
        listAccessRequests(env.CREDENTIALS_DB),
      ]);

    const nowIso = new Date().toISOString();
    const activeClients = clients.filter((c) => c.status === 'active').length;
    const activeInvitations = invitations.filter(
      (i) =>
        i.invitation_status === 'active' &&
        !i.revoked_at &&
        i.expires_at > nowIso,
    ).length;
    const revokedInvitations = invitations.filter(
      (i) => i.invitation_status === 'revoked' || Boolean(i.revoked_at),
    ).length;
    const activePermissions = permissions.filter(
      (p) => !p.revoked_at && p.expires_at > nowIso,
    ).length;
    const pendingRequests = accessRequests.filter(
      (r) => r.status === 'pending',
    ).length;

    return jsonResponse(
      {
        adminEmail: identity.email,
        emailDeliveryConfigured: false,
        summary: {
          activeClients,
          activeInvitations,
          activePermissions,
          revokedInvitations,
          pendingRequests,
        },
        selectableDocuments: ADMIN_SELECTABLE_DOCUMENTS,
        clients,
        invitations,
        permissions,
        accessLogs,
        accessRequests,
      },
      200,
      requestId,
    );
  }

  if (pathname === '/api/admin/clients' && request.method === 'GET') {
    const clients = await listAllClients(env.CREDENTIALS_DB);
    return jsonResponse({ clients }, 200, requestId);
  }

  if (pathname === '/api/admin/invitations' && request.method === 'GET') {
    const invitations = await listAllInvitations(env.CREDENTIALS_DB);
    return jsonResponse({ invitations }, 200, requestId);
  }

  if (pathname === '/api/admin/invitations' && request.method === 'POST') {
    const body = await parseJsonBody<{
      clientName?: unknown;
      email?: unknown;
      documentKeys?: unknown;
      expiresAt?: unknown;
    }>(request);

    if (!body) {
      return jsonError(400, 'Invalid JSON request body.', requestId);
    }

    const clientName =
      typeof body.clientName === 'string' ? body.clientName.trim() : '';
    const email = normalizeEmail(body.email);
    const expiresAt = body.expiresAt;
    const rawKeys = Array.isArray(body.documentKeys) ? body.documentKeys : [];
    const documentKeys = Array.from(
      new Set(
        rawKeys.filter(
          (k): k is string =>
            typeof k === 'string' && ADMIN_SELECTABLE_DOCUMENT_KEYS.has(k),
        ),
      ),
    );

    if (clientName.length < 2 || clientName.length > 120) {
      return jsonError(
        400,
        'Client name must be between 2 and 120 characters.',
        requestId,
      );
    }
    if (!email) {
      return jsonError(400, 'A valid business email is required.', requestId);
    }
    if (!isValidFutureIsoDate(expiresAt)) {
      return jsonError(
        400,
        'A valid future expiration date is required.',
        requestId,
      );
    }
    if (documentKeys.length === 0) {
      return jsonError(
        400,
        'Select at least one authorized document.',
        requestId,
      );
    }

    const existingClient = await getClientByEmail(env.CREDENTIALS_DB, email);
    if (existingClient) {
      const alreadyActive = await hasActiveInvitation(
        env.CREDENTIALS_DB,
        existingClient.id,
      );
      if (alreadyActive) {
        return jsonError(
          409,
          'An active invitation already exists for this client email.',
          requestId,
        );
      }
    }

    const client = await createOrUpdateClient(
      env.CREDENTIALS_DB,
      email,
      clientName,
    );
    const invitation = await createInvitationRecord(
      env.CREDENTIALS_DB,
      client.id,
      new Date(expiresAt).toISOString(),
    );

    for (const key of documentKeys) {
      await grantOrReactivateDocumentPermission(
        env.CREDENTIALS_DB,
        client.id,
        key,
        invitation.expires_at,
      );
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: client.id,
      documentKey: documentKeys.join(','),
      eventType: 'INVITATION_CREATED',
      requestId,
    });

    return jsonResponse(
      {
        client,
        invitation,
        documentKeys,
        deliveryStatus: 'manual_pending_email_config',
      },
      201,
      requestId,
    );
  }

  if (
    pathname === '/api/admin/invitations/revoke' &&
    request.method === 'POST'
  ) {
    const body = await parseJsonBody<{ invitationId?: unknown }>(request);
    const invitationId =
      typeof body?.invitationId === 'string' ? body.invitationId.trim() : '';
    if (!invitationId) {
      return jsonError(400, 'invitationId is required.', requestId);
    }

    const revoked = await revokeInvitationById(env.CREDENTIALS_DB, invitationId);
    if (!revoked) {
      return jsonError(404, 'Invitation not found.', requestId);
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: revoked.clientId,
      documentKey: null,
      eventType: 'INVITATION_REVOKED',
      requestId,
    });

    return jsonResponse({ revoked: true, invitationId }, 200, requestId);
  }

  if (pathname === '/api/admin/permissions' && request.method === 'POST') {
    const body = await parseJsonBody<{
      clientId?: unknown;
      documentKey?: unknown;
      expiresAt?: unknown;
    }>(request);

    const clientId =
      typeof body?.clientId === 'string' ? body.clientId.trim() : '';
    const documentKey =
      typeof body?.documentKey === 'string' ? body.documentKey.trim() : '';
    const expiresAt = body?.expiresAt;

    if (!clientId || !VALID_DOCUMENT_KEYS.has(documentKey)) {
      return jsonError(
        400,
        'Valid clientId and documentKey are required.',
        requestId,
      );
    }
    if (!isValidFutureIsoDate(expiresAt)) {
      return jsonError(
        400,
        'A valid future expiration date is required.',
        requestId,
      );
    }

    const client = await getClientById(env.CREDENTIALS_DB, clientId);
    if (!client) {
      return jsonError(404, 'Client not found.', requestId);
    }

    const result = await grantOrReactivateDocumentPermission(
      env.CREDENTIALS_DB,
      clientId,
      documentKey,
      new Date(expiresAt).toISOString(),
    );

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId,
      documentKey,
      eventType: result.reactivated
        ? 'PERMISSION_REACTIVATED'
        : 'PERMISSION_GRANTED',
      requestId,
    });

    return jsonResponse(
      {
        permissionId: result.id,
        reactivated: result.reactivated,
        clientId,
        documentKey,
      },
      200,
      requestId,
    );
  }

  if (
    pathname === '/api/admin/permissions/revoke' &&
    request.method === 'POST'
  ) {
    const body = await parseJsonBody<{
      clientId?: unknown;
      documentKey?: unknown;
    }>(request);

    const clientId =
      typeof body?.clientId === 'string' ? body.clientId.trim() : '';
    const documentKey =
      typeof body?.documentKey === 'string' ? body.documentKey.trim() : '';

    if (!clientId || !VALID_DOCUMENT_KEYS.has(documentKey)) {
      return jsonError(
        400,
        'Valid clientId and documentKey are required.',
        requestId,
      );
    }

    const revoked = await revokeDocumentPermission(
      env.CREDENTIALS_DB,
      clientId,
      documentKey,
    );
    if (!revoked) {
      return jsonError(
        404,
        'Active permission not found for this client and document.',
        requestId,
      );
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId,
      documentKey,
      eventType: 'PERMISSION_REVOKED',
      requestId,
    });

    return jsonResponse({ revoked: true, clientId, documentKey }, 200, requestId);
  }

  if (pathname === '/api/admin/clients/suspend' && request.method === 'POST') {
    const body = await parseJsonBody<{ clientId?: unknown }>(request);
    const clientId =
      typeof body?.clientId === 'string' ? body.clientId.trim() : '';
    if (!clientId) {
      return jsonError(400, 'clientId is required.', requestId);
    }

    const updated = await setClientStatus(
      env.CREDENTIALS_DB,
      clientId,
      'suspended',
    );
    if (!updated) {
      return jsonError(404, 'Client not found.', requestId);
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId,
      documentKey: null,
      eventType: 'CLIENT_SUSPENDED',
      requestId,
    });

    return jsonResponse({ suspended: true, clientId }, 200, requestId);
  }

  if (
    pathname === '/api/admin/clients/reactivate' &&
    request.method === 'POST'
  ) {
    const body = await parseJsonBody<{ clientId?: unknown }>(request);
    const clientId =
      typeof body?.clientId === 'string' ? body.clientId.trim() : '';
    if (!clientId) {
      return jsonError(400, 'clientId is required.', requestId);
    }

    const updated = await setClientStatus(env.CREDENTIALS_DB, clientId, 'active');
    if (!updated) {
      return jsonError(404, 'Client not found.', requestId);
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId,
      documentKey: null,
      eventType: 'CLIENT_REACTIVATED',
      requestId,
    });

    return jsonResponse({ reactivated: true, clientId }, 200, requestId);
  }

  if (pathname === '/api/admin/clients/revoke' && request.method === 'POST') {
    const body = await parseJsonBody<{ clientId?: unknown }>(request);
    const clientId =
      typeof body?.clientId === 'string' ? body.clientId.trim() : '';
    if (!clientId) {
      return jsonError(400, 'clientId is required.', requestId);
    }

    const revoked = await revokeAllClientAccess(env.CREDENTIALS_DB, clientId);
    if (!revoked) {
      return jsonError(404, 'Client not found.', requestId);
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId,
      documentKey: null,
      eventType: 'CLIENT_ACCESS_REVOKED',
      requestId,
    });

    return jsonResponse({ revoked: true, clientId }, 200, requestId);
  }

  if (pathname === '/api/admin/access-logs' && request.method === 'GET') {
    const accessLogs = await listRecentAccessLogs(env.CREDENTIALS_DB, 100);
    return jsonResponse({ accessLogs }, 200, requestId);
  }

  if (
    pathname === '/api/admin/access-requests/review' &&
    request.method === 'POST'
  ) {
    const body = await parseJsonBody<{
      requestId?: unknown;
      status?: unknown;
      reviewNote?: unknown;
    }>(request);

    const targetRequestId =
      typeof body?.requestId === 'string' ? body.requestId.trim() : '';
    const status = body?.status;
    const rawNote =
      typeof body?.reviewNote === 'string' ? body.reviewNote.trim() : '';

    if (
      !targetRequestId ||
      (status !== 'approved' && status !== 'rejected' && status !== 'contacted')
    ) {
      return jsonError(
        400,
        'Valid requestId and status (approved, rejected, or contacted) are required.',
        requestId,
      );
    }
    if (rawNote.length > 500) {
      return jsonError(
        400,
        'Review note must be 500 characters or fewer.',
        requestId,
      );
    }

    const updated = await reviewAccessRequest(env.CREDENTIALS_DB, {
      requestId: targetRequestId,
      status,
      reviewNote: rawNote || null,
      reviewedBy: identity.email,
    });

    if (!updated) {
      return jsonError(404, 'Access request not found.', requestId);
    }

    await writeAccessLog(env.CREDENTIALS_DB, {
      clientId: null,
      documentKey: null,
      eventType: `ACCESS_REQUEST_${status.toUpperCase()}`,
      requestId,
    });

    return jsonResponse({ accessRequest: updated }, 200, requestId);
  }

  return jsonError(404, 'Admin endpoint not found.', requestId);
}
