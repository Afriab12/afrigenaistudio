-- Migration: 0001_credentials_portal.sql
-- AfriGen AI Studio — Private Professional Credentials Room Schema
-- Compatible with Cloudflare D1 (SQLite)

PRAGMA foreign_keys = ON;

-- 1. Authorized / invited client identities
CREATE TABLE IF NOT EXISTS CLIENTS (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  client_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'suspended')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_clients_email_status
  ON CLIENTS (email, status);

-- 2. Invitation lifecycle records
CREATE TABLE IF NOT EXISTS INVITATIONS (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  invitation_status TEXT NOT NULL DEFAULT 'active' CHECK (invitation_status IN ('active', 'revoked', 'expired')),
  invited_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  revoked_at TEXT DEFAULT NULL,
  FOREIGN KEY (client_id) REFERENCES CLIENTS(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_invitations_client_active
  ON INVITATIONS (client_id, invitation_status, expires_at, revoked_at);

-- 3. Per-client, per-document authorization records
CREATE TABLE IF NOT EXISTS DOCUMENT_PERMISSIONS (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  document_key TEXT NOT NULL,
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  expires_at TEXT NOT NULL,
  revoked_at TEXT DEFAULT NULL,
  FOREIGN KEY (client_id) REFERENCES CLIENTS(id) ON DELETE CASCADE,
  UNIQUE (client_id, document_key)
);

CREATE INDEX IF NOT EXISTS idx_doc_perms_lookup
  ON DOCUMENT_PERMISSIONS (client_id, document_key, revoked_at, expires_at);

-- 4. Security & access audit trail (no document bytes, no tokens, no passwords)
CREATE TABLE IF NOT EXISTS ACCESS_LOGS (
  id TEXT PRIMARY KEY,
  client_id TEXT DEFAULT NULL,
  document_key TEXT DEFAULT NULL,
  event_type TEXT NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  request_id TEXT NOT NULL,
  FOREIGN KEY (client_id) REFERENCES CLIENTS(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_access_logs_client_time
  ON ACCESS_LOGS (client_id, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_access_logs_request_id
  ON ACCESS_LOGS (request_id);

-- 5. Public credential access requests (never auto-grants access)
CREATE TABLE IF NOT EXISTS ACCESS_REQUESTS (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  business_email TEXT NOT NULL COLLATE NOCASE,
  organization TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_access_requests_status_created
  ON ACCESS_REQUESTS (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_requests_ip_created
  ON ACCESS_REQUESTS (ip_hash, created_at DESC);

-- 6. Shared rate limiting counters across Worker isolates
CREATE TABLE IF NOT EXISTS RATE_LIMITS (
  rate_key TEXT PRIMARY KEY,
  window_start_ms INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window
  ON RATE_LIMITS (window_start_ms);
