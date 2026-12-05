export interface Env {
  ASSETS: Fetcher;
  CREDENTIALS_DB: D1Database;
  SUPABASE_URL: string;
  SUPABASE_STORAGE_BUCKET: string;
  SUPABASE_SECRET_KEY: string;
  CF_ACCESS_TEAM_DOMAIN: string;
  CF_ACCESS_AUD: string;
  ADMIN_EMAIL: string;
  RATE_LIMIT_SALT: string;
}

export interface PrivateDocumentMeta {
  key: string;
  title: string;
  category: 'Resume' | 'Certification';
  contentType: 'application/pdf' | 'image/jpeg';
  description: string;
  adminSelectable: boolean;
}

export const PRIVATE_DOCUMENTS: readonly PrivateDocumentMeta[] = [
  {
    key: 'abdullahi-abdulraheem-resume.pdf',
    title: 'Curriculum Vitae / Resume (PDF)',
    category: 'Resume',
    contentType: 'application/pdf',
    description:
      'Complete engineering resume for Abdullahi Abdulraheem (AI Backend Engineer & Full-Stack Developer).',
    adminSelectable: true,
  },
  {
    key: 'abdullahi-abdulraheem-resume.jpeg',
    title: 'Curriculum Vitae / Resume (Visual Format)',
    category: 'Resume',
    contentType: 'image/jpeg',
    description:
      'Visual layout resume for Abdullahi Abdulraheem.',
    adminSelectable: false,
  },
  {
    key: 'ai-backend-engineer-bootcamp-certificate.jpeg',
    title: 'AI Backend Engineer Bootcamp Certificate',
    category: 'Certification',
    contentType: 'image/jpeg',
    description:
      'Certificate of Completion issued by Mastering Backend (December 2026).',
    adminSelectable: true,
  },
  {
    key: 'antigravity-backend-engineers-certificate.pdf',
    title: 'AntiGravity for Backend Engineers Certificate',
    category: 'Certification',
    contentType: 'application/pdf',
    description:
      'Certificate of Completion issued by Mastering Backend (December 2, 2026 • ID: ANA80BD2A48).',
    adminSelectable: true,
  },
] as const;

export const VALID_DOCUMENT_KEYS = new Set(
  PRIVATE_DOCUMENTS.map((doc) => doc.key),
);

export const ADMIN_SELECTABLE_DOCUMENTS = PRIVATE_DOCUMENTS.filter(
  (doc) => doc.adminSelectable,
);

export const ADMIN_SELECTABLE_DOCUMENT_KEYS = new Set(
  ADMIN_SELECTABLE_DOCUMENTS.map((doc) => doc.key),
);

export interface VerifiedIdentity {
  email: string;
  sub: string;
  exp: number;
}

export interface ClientRow {
  id: string;
  email: string;
  client_name: string;
  status: 'active' | 'revoked' | 'suspended';
  created_at: string;
}

export interface InvitationRow {
  id: string;
  client_id: string;
  invitation_status: 'active' | 'revoked' | 'expired';
  invited_at: string;
  expires_at: string;
  revoked_at: string | null;
}

export interface DocumentPermissionRow {
  id: string;
  client_id: string;
  document_key: string;
  granted_at: string;
  expires_at: string;
  revoked_at: string | null;
}

export interface AccessLogRow {
  id: string;
  client_id: string | null;
  document_key: string | null;
  event_type: string;
  timestamp: string;
  request_id: string;
}

export type AccessRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'contacted';

export interface AccessRequestRow {
  id: string;
  name: string;
  business_email: string;
  organization: string;
  company_website: string | null;
  reason: string;
  status: AccessRequestStatus;
  review_note: string | null;
  reviewed_by: string | null;
  ip_hash: string;
  created_at: string;
  reviewed_at: string | null;
}
