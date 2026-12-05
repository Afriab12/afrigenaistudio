import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCheck,
  History,
  Inbox,
  Lock,
  MailWarning,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';

interface SelectableDoc {
  key: string;
  title: string;
  category: string;
  contentType: string;
  description: string;
}

interface AdminClient {
  id: string;
  email: string;
  client_name: string;
  status: 'active' | 'revoked' | 'suspended';
  created_at: string;
}

interface AdminInvitation {
  id: string;
  client_id: string;
  invitation_status: 'active' | 'revoked' | 'expired';
  invited_at: string;
  expires_at: string;
  revoked_at: string | null;
  client_email: string;
  client_name: string;
}

interface AdminPermission {
  id: string;
  client_id: string;
  document_key: string;
  granted_at: string;
  expires_at: string;
  revoked_at: string | null;
}

interface AdminAccessLog {
  id: string;
  client_id: string | null;
  document_key: string | null;
  event_type: string;
  timestamp: string;
  request_id: string;
  client_email: string | null;
  client_name: string | null;
}

interface AdminAccessRequest {
  id: string;
  name: string;
  business_email: string;
  organization: string;
  company_website: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'contacted';
  review_note: string | null;
  reviewed_by: string | null;
  created_at: string;
  reviewed_at: string | null;
}

interface DashboardResponse {
  adminEmail: string;
  emailDeliveryConfigured: boolean;
  summary: {
    activeClients: number;
    activeInvitations: number;
    activePermissions: number;
    revokedInvitations: number;
    pendingRequests: number;
  };
  selectableDocuments: SelectableDoc[];
  clients: AdminClient[];
  invitations: AdminInvitation[];
  permissions: AdminPermission[];
  accessLogs: AdminAccessLog[];
  accessRequests: AdminAccessRequest[];
}

type AdminTab = 'overview' | 'clients' | 'invitations' | 'logs' | 'requests';

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => Promise<void>;
}

interface AdminPortalProps {
  onBackHome: () => void;
}

function defaultExpiryInputValue(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString();
}

export function AdminPortal({ onBackHome }: AdminPortalProps) {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<{
    status: number;
    message: string;
  } | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    type: 'success' | 'error' | 'warning';
    text: string;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [busyAction, setBusyAction] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null,
  );

  // Invitation Form State
  const [clientName, setClientName] = useState('');
  const [email, setEmail] = useState('');
  const [expiresAtInput, setExpiresAtInput] = useState(defaultExpiryInputValue);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/dashboard', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      } & Partial<DashboardResponse>;

      if (!res.ok) {
        setAuthError({
          status: res.status,
          message:
            payload.error ||
            (res.status === 401
              ? 'Cloudflare Access authentication is required.'
              : 'Administrator authorization is required.'),
        });
        setData(null);
        return;
      }

      const dashboard = payload as DashboardResponse;
      setData(dashboard);
      if (selectedDocs.length === 0 && dashboard.selectableDocuments.length > 0) {
        setSelectedDocs(dashboard.selectableDocuments.map((d) => d.key));
      }
    } catch {
      setAuthError({
        status: 503,
        message: 'Unable to reach the administration API.',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedDocs.length]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const permissionsByClient = useMemo(() => {
    const map = new Map<string, AdminPermission[]>();
    if (!data) return map;
    for (const perm of data.permissions) {
      const list = map.get(perm.client_id) ?? [];
      list.push(perm);
      map.set(perm.client_id, list);
    }
    return map;
  }, [data]);

  const toggleDocSelection = (key: string) => {
    setSelectedDocs((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const runAdminMutation = async (
    url: string,
    body: Record<string, unknown>,
    successMessage: string,
  ) => {
    setBusyAction(true);
    setActionBanner(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        setActionBanner({
          type: 'error',
          text: payload.error || 'Operation failed.',
        });
        return false;
      }
      setActionBanner({ type: 'success', text: successMessage });
      await loadDashboard();
      return true;
    } catch {
      setActionBanner({
        type: 'error',
        text: 'Network error communicating with administration API.',
      });
      return false;
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDate = new Date(expiresAtInput);
    if (Number.isNaN(parsedDate.getTime())) {
      setActionBanner({
        type: 'error',
        text: 'Please provide a valid expiration date and time.',
      });
      return;
    }

    const ok = await runAdminMutation(
      '/api/admin/invitations',
      {
        clientName,
        email,
        documentKeys: selectedDocs,
        expiresAt: parsedDate.toISOString(),
      },
      'Invitation and document permissions created. Automatic email delivery is not configured — share /credentials and Cloudflare Access one-time PIN instructions manually.',
    );

    if (ok) {
      setClientName('');
      setEmail('');
    }
  };

  if (loading && !data && !authError) {
    return (
      <section className="bg-surface-light py-20 min-h-[75vh]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border-subtle bg-white p-10 text-center shadow-xs">
            <RefreshCw
              className="mx-auto h-8 w-8 animate-spin text-emerald-600"
              aria-hidden="true"
            />
            <p className="mt-4 text-sm font-medium text-navy-950">
              Verifying administrator authorization...
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (authError) {
    return (
      <section className="bg-surface-light py-20 min-h-[75vh]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Public Website
          </button>

          <div className="rounded-2xl border border-border-subtle bg-white p-8 shadow-sm space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-950 text-emerald-400">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold text-navy-950">
              {authError.status === 401
                ? 'Administrator Authentication Required'
                : 'Access Denied'}
            </h1>
            <p className="text-sm text-slate-secondary leading-relaxed">
              {authError.message}
            </p>
            <p className="text-xs font-mono text-slate-500">
              HTTP {authError.status} &bull; Protected by Cloudflare Access &amp;
              server-side ADMIN_EMAIL verification.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!data) return null;

  const nowIso = new Date().toISOString();

  return (
    <section className="bg-surface-light py-10 sm:py-14 min-h-[80vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Bar */}
        <div className="rounded-2xl bg-navy-950 text-white p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ADMINISTRATOR CONTROL ROOM
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Credentials &amp; Client Access Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Verified administrator:{' '}
              <span className="font-mono text-white">{data.adminEmail}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loading || busyAction}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Public Site
            </button>
          </div>
        </div>

        {/* Email Delivery Notice */}
        {!data.emailDeliveryConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <MailWarning
              className="h-5 w-5 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold">
                Email Delivery Pending Configuration:
              </span>{' '}
              Creating an invitation authorizes the client in D1 immediately, but
              outbound email is not configured. Share the{' '}
              <span className="font-mono font-semibold">/credentials</span>{' '}
              portal URL manually so the client can sign in via Cloudflare Access
              one-time PIN.
            </div>
          </div>
        )}

        {/* Action Feedback Banner */}
        {actionBanner && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm ${
              actionBanner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : actionBanner.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-950'
                  : 'border-red-200 bg-red-50 text-red-950'
            }`}
          >
            {actionBanner.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-red-600 shrink-0" aria-hidden="true" />
            )}
            <span>{actionBanner.text}</span>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            {
              label: 'Active Clients',
              value: data.summary.activeClients,
              icon: Users,
            },
            {
              label: 'Active Invitations',
              value: data.summary.activeInvitations,
              icon: UserCheck,
            },
            {
              label: 'Active Permissions',
              value: data.summary.activePermissions,
              icon: FileCheck,
            },
            {
              label: 'Revoked Invitations',
              value: data.summary.revokedInvitations,
              icon: UserX,
            },
            {
              label: 'Pending Requests',
              value: data.summary.pendingRequests,
              icon: Inbox,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl border border-border-subtle bg-white p-4 sm:p-5 shadow-xs"
              >
                <div className="flex items-center justify-between text-slate-secondary">
                  <span className="text-xs font-medium">{stat.label}</span>
                  <Icon className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-bold text-navy-950">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <div
          className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
          role="tablist"
          aria-label="Administrator sections"
        >
          {(
            [
              { id: 'overview', label: 'Invite Client', icon: UserPlus },
              {
                id: 'clients',
                label: `Clients & Permissions (${data.clients.length})`,
                icon: Users,
              },
              {
                id: 'invitations',
                label: `Invitations (${data.invitations.length})`,
                icon: Clock,
              },
              {
                id: 'logs',
                label: `Access History (${data.accessLogs.length})`,
                icon: History,
              },
              {
                id: 'requests',
                label: `Access Requests (${data.accessRequests.length})`,
                icon: Inbox,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  selected
                    ? 'bg-navy-950 text-white'
                    : 'bg-white text-navy-900 border border-border-subtle hover:border-emerald-500/50'
                }`}
              >
                <Icon className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: CREATE INVITATION */}
        {activeTab === 'overview' && (
          <div className="rounded-2xl border border-border-subtle bg-white p-6 sm:p-8 shadow-xs">
            <h2 className="font-display text-xl font-bold text-navy-950">
              Create Client Invitation
            </h2>
            <p className="mt-1 text-sm text-slate-secondary">
              Authorize a client email to access selected credential documents
              until the specified expiration date.
            </p>

            <form
              onSubmit={(e) => void handleCreateInvitation(e)}
              className="mt-6 space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label
                    htmlFor="invite-client-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                  >
                    Client Name
                  </label>
                  <input
                    id="invite-client-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-client-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                  >
                    Business Email
                  </label>
                  <input
                    id="invite-client-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="client@company.com"
                    className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-expires-at"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                  >
                    Invitation Expiration
                  </label>
                  <input
                    id="invite-expires-at"
                    type="datetime-local"
                    required
                    value={expiresAtInput}
                    onChange={(e) => setExpiresAtInput(e.target.value)}
                    className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-navy-900 mb-3">
                  Authorized Documents
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {data.selectableDocuments.map((doc) => {
                    const checked = selectedDocs.includes(doc.key);
                    return (
                      <label
                        key={doc.key}
                        className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                          checked
                            ? 'border-emerald-500 bg-emerald-50/50'
                            : 'border-border-subtle bg-surface-light/60 hover:bg-white'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDocSelection(doc.key)}
                          className="mt-1 h-4 w-4 rounded border-border-subtle text-emerald-600 focus:ring-emerald-500"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-navy-950">
                            {doc.title}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-secondary">
                            {doc.category}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-subtle">
                <button
                  type="submit"
                  disabled={busyAction || selectedDocs.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Create Client Invitation
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 2: CLIENTS & PERMISSIONS */}
        {activeTab === 'clients' && (
          <div className="space-y-4">
            {data.clients.length === 0 ? (
              <div className="rounded-2xl border border-border-subtle bg-white p-10 text-center text-sm text-slate-secondary">
                No clients have been invited yet.
              </div>
            ) : (
              data.clients.map((client) => {
                const clientPerms = permissionsByClient.get(client.id) ?? [];
                return (
                  <article
                    key={client.id}
                    className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-display text-lg font-bold text-navy-950">
                            {client.client_name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                              client.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : client.status === 'suspended'
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {client.status}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-xs text-slate-secondary">
                          {client.email} &bull; Added {formatDate(client.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {client.status === 'active' ? (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              void runAdminMutation(
                                '/api/admin/clients/suspend',
                                { clientId: client.id },
                                `Suspended access for ${client.email}.`,
                              )
                            }
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
                          >
                            Suspend Client
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              void runAdminMutation(
                                '/api/admin/clients/reactivate',
                                { clientId: client.id },
                                `Reactivated client ${client.email}.`,
                              )
                            }
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                          >
                            Reactivate Client
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            setPendingConfirm({
                              title: 'Revoke All Client Access',
                              message: `Immediately revoke client status, all invitations, and all document permissions for ${client.email}?`,
                              confirmLabel: 'Revoke All Access',
                              action: async () => {
                                await runAdminMutation(
                                  '/api/admin/clients/revoke',
                                  { clientId: client.id },
                                  `All access revoked for ${client.email}.`,
                                );
                              },
                            })
                          }
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
                        >
                          Revoke All Access
                        </button>
                      </div>
                    </div>

                    {/* Per-document permissions */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {data.selectableDocuments.map((doc) => {
                        const perm = clientPerms.find(
                          (p) => p.document_key === doc.key,
                        );
                        const isActive =
                          Boolean(perm) &&
                          !perm?.revoked_at &&
                          (perm?.expires_at ?? '') > nowIso;
                        const defaultNewExpiry = new Date(
                          Date.now() + 7 * 24 * 60 * 60 * 1000,
                        ).toISOString();

                        return (
                          <div
                            key={doc.key}
                            className="rounded-xl border border-border-subtle bg-surface-light/60 p-4 flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-navy-950">
                                  {doc.title}
                                </span>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    isActive
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {isActive
                                    ? 'Authorized'
                                    : perm?.revoked_at
                                      ? 'Revoked'
                                      : perm
                                        ? 'Expired'
                                        : 'Not Granted'}
                                </span>
                              </div>
                              {perm && (
                                <p className="mt-1.5 font-mono text-[11px] text-slate-secondary">
                                  Expires: {formatDate(perm.expires_at)}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {isActive ? (
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() =>
                                    void runAdminMutation(
                                      '/api/admin/permissions/revoke',
                                      {
                                        clientId: client.id,
                                        documentKey: doc.key,
                                      },
                                      `Revoked ${doc.title} for ${client.email}.`,
                                    )
                                  }
                                  className="w-full rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                                >
                                  Revoke Document
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyAction}
                                  onClick={() =>
                                    void runAdminMutation(
                                      '/api/admin/permissions',
                                      {
                                        clientId: client.id,
                                        documentKey: doc.key,
                                        expiresAt: defaultNewExpiry,
                                      },
                                      `Authorized ${doc.title} for ${client.email} (+7 days).`,
                                    )
                                  }
                                  className="w-full rounded-lg bg-navy-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
                                >
                                  {perm ? 'Reactivate (+7d)' : 'Grant (+7d)'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: INVITATIONS */}
        {activeTab === 'invitations' && (
          <div className="rounded-2xl border border-border-subtle bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs sm:text-sm">
                <thead className="bg-surface-light text-xs font-semibold uppercase tracking-wider text-slate-secondary">
                  <tr>
                    <th className="px-5 py-3.5">Client</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Invited</th>
                    <th className="px-5 py-3.5">Expires</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data.invitations.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-8 text-center text-slate-secondary"
                      >
                        No invitations recorded.
                      </td>
                    </tr>
                  ) : (
                    data.invitations.map((inv) => {
                      const isRevoked =
                        inv.invitation_status === 'revoked' ||
                        Boolean(inv.revoked_at);
                      const isExpired = !isRevoked && inv.expires_at <= nowIso;
                      return (
                        <tr key={inv.id}>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-navy-950">
                              {inv.client_name}
                            </p>
                            <p className="font-mono text-xs text-slate-secondary">
                              {inv.client_email}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                isRevoked
                                  ? 'bg-red-50 text-red-700'
                                  : isExpired
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {isRevoked
                                ? 'Revoked'
                                : isExpired
                                  ? 'Expired'
                                  : 'Active'}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-secondary">
                            {formatDate(inv.invited_at)}
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-slate-secondary">
                            {formatDate(inv.expires_at)}
                          </td>
                          <td className="px-5 py-4 text-right">
                            {!isRevoked && (
                              <button
                                type="button"
                                disabled={busyAction}
                                onClick={() =>
                                  void runAdminMutation(
                                    '/api/admin/invitations/revoke',
                                    { invitationId: inv.id },
                                    `Invitation revoked for ${inv.client_email}.`,
                                  )
                                }
                                className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                              >
                                Revoke
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: ACCESS HISTORY */}
        {activeTab === 'logs' && (
          <div className="rounded-2xl border border-border-subtle bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border-subtle text-left text-xs sm:text-sm">
                <thead className="bg-surface-light text-xs font-semibold uppercase tracking-wider text-slate-secondary">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Client</th>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-5 py-3.5">Request ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {data.accessLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-5 py-8 text-center text-slate-secondary"
                      >
                        No audit events recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.accessLogs.map((log) => {
                      const isDenied = log.event_type.includes('DENIED') ||
                        log.event_type.includes('REVOKED') ||
                        log.event_type.includes('SUSPENDED');
                      return (
                        <tr key={log.id}>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-secondary whitespace-nowrap">
                            {formatDate(log.timestamp)}
                          </td>
                          <td className="px-5 py-3.5">
                            {log.client_email ? (
                              <div>
                                <p className="font-medium text-navy-950">
                                  {log.client_name}
                                </p>
                                <p className="font-mono text-[11px] text-slate-secondary">
                                  {log.client_email}
                                </p>
                              </div>
                            ) : (
                              <span className="font-mono text-xs text-slate-400">
                                Unlinked / Denied
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                                isDenied
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {isDenied ? (
                                <XCircle className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Lock className="h-3 w-3" aria-hidden="true" />
                              )}
                              {log.event_type}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-navy-900">
                            {log.document_key ?? '—'}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-[11px] text-slate-500">
                            {log.request_id}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: ACCESS REQUESTS */}
        {activeTab === 'requests' && (
          <div className="rounded-2xl border border-border-subtle bg-white p-6 shadow-xs">
            {data.accessRequests.length === 0 ? (
              <p className="text-center text-sm text-slate-secondary py-6">
                No public credential access requests submitted yet.
              </p>
            ) : (
              <div className="space-y-4">
                {data.accessRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-border-subtle bg-surface-light/60 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-navy-950">
                            {req.name}{' '}
                            <span className="font-normal text-slate-secondary">
                              ({req.organization})
                            </span>
                          </p>
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                              req.status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : req.status === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : req.status === 'contacted'
                                    ? 'bg-navy-950 text-white'
                                    : 'bg-slate-200 text-navy-900'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-emerald-700">
                          {req.business_email}
                        </p>
                        {req.company_website && (
                          <p className="font-mono text-xs text-slate-secondary">
                            Website: {req.company_website}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-navy-900 leading-relaxed pt-1">
                          {req.reason}
                        </p>
                      </div>

                      <div className="sm:text-right space-y-1 shrink-0">
                        <p className="font-mono text-[11px] text-slate-secondary">
                          Submitted: {formatDate(req.created_at)}
                        </p>
                        {req.reviewed_at && (
                          <p className="font-mono text-[11px] text-slate-secondary">
                            Reviewed: {formatDate(req.reviewed_at)}
                          </p>
                        )}
                        {req.review_note && (
                          <p className="text-xs text-slate-secondary italic">
                            Note: {req.review_note}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <input
                        type="text"
                        maxLength={500}
                        value={reviewNotes[req.id] ?? req.review_note ?? ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({
                            ...prev,
                            [req.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional review note..."
                        aria-label={`Review note for ${req.name}`}
                        className="flex-1 rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs text-navy-950 focus:border-emerald-500 focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            void runAdminMutation(
                              '/api/admin/access-requests/review',
                              {
                                requestId: req.id,
                                status: 'approved',
                                reviewNote:
                                  reviewNotes[req.id] ?? req.review_note ?? '',
                              },
                              `Marked ${req.business_email} as approved. Explicitly create an invitation to grant document access.`,
                            )
                          }
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            void runAdminMutation(
                              '/api/admin/access-requests/review',
                              {
                                requestId: req.id,
                                status: 'contacted',
                                reviewNote:
                                  reviewNotes[req.id] ?? req.review_note ?? '',
                              },
                              `Marked ${req.business_email} as contacted.`,
                            )
                          }
                          className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors"
                        >
                          Mark Contacted
                        </button>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            void runAdminMutation(
                              '/api/admin/access-requests/review',
                              {
                                requestId: req.id,
                                status: 'rejected',
                                reviewNote:
                                  reviewNotes[req.id] ?? req.review_note ?? '',
                              },
                              `Rejected request from ${req.business_email}.`,
                            )
                          }
                          className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors"
                        >
                          Reject
                        </button>
                        {req.status === 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setClientName(req.name);
                              setEmail(req.business_email);
                              setActiveTab('overview');
                            }}
                            className="rounded-lg bg-navy-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
                          >
                            Prepare Invitation &rarr;
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-border-subtle bg-white p-6 shadow-2xl space-y-4">
            <h2
              id="confirm-dialog-title"
              className="font-display text-lg font-bold text-navy-950"
            >
              {pendingConfirm.title}
            </h2>
            <p className="text-sm text-slate-secondary leading-relaxed">
              {pendingConfirm.message}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="rounded-lg border border-border-subtle px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-surface-light"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={async () => {
                  const fn = pendingConfirm.action;
                  setPendingConfirm(null);
                  await fn();
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
