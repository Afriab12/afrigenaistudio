-- Migration: 0002_access_requests_review.sql
-- Extends ACCESS_REQUESTS with optional company_website, review_note, reviewed_by,
-- and statuses ('pending', 'approved', 'rejected', 'contacted').

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS ACCESS_REQUESTS_NEW (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  business_email TEXT NOT NULL COLLATE NOCASE,
  organization TEXT NOT NULL,
  company_website TEXT DEFAULT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'contacted')),
  review_note TEXT DEFAULT NULL,
  reviewed_by TEXT DEFAULT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at TEXT DEFAULT NULL
);

INSERT INTO ACCESS_REQUESTS_NEW (
  id, name, business_email, organization, reason, status, ip_hash, created_at, reviewed_at
)
SELECT
  id,
  name,
  business_email,
  organization,
  reason,
  CASE WHEN status = 'declined' THEN 'rejected' ELSE status END,
  ip_hash,
  created_at,
  reviewed_at
FROM ACCESS_REQUESTS;

DROP TABLE ACCESS_REQUESTS;
ALTER TABLE ACCESS_REQUESTS_NEW RENAME TO ACCESS_REQUESTS;

CREATE INDEX IF NOT EXISTS idx_access_requests_status_created
  ON ACCESS_REQUESTS (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_requests_ip_created
  ON ACCESS_REQUESTS (ip_hash, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_requests_email_created
  ON ACCESS_REQUESTS (business_email, created_at DESC);
