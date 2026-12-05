import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { siteConfig } from '../data/siteConfig';

interface RequestAccessProps {
  onBackHome: () => void;
}

export function RequestAccess({ onBackHome }: RequestAccessProps) {
  const [name, setName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [reason, setReason] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = businessEmail.trim();
    const trimmedCompany = companyName.trim();
    const trimmedWebsite = companyWebsite.trim();
    const trimmedReason = reason.trim();

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setErrorMessage('Full name must be between 2 and 120 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid business email address.');
      return;
    }
    if (trimmedCompany.length < 2 || trimmedCompany.length > 150) {
      setErrorMessage('Company name must be between 2 and 150 characters.');
      return;
    }
    if (trimmedWebsite) {
      try {
        const parsed = new URL(trimmedWebsite);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setErrorMessage(
            'Company website must begin with http:// or https://.',
          );
          return;
        }
      } catch {
        setErrorMessage(
          'Company website must be a valid URL (e.g. https://company.com).',
        );
        return;
      }
    }
    if (trimmedReason.length < 10 || trimmedReason.length > 1000) {
      setErrorMessage(
        'Please provide a brief reason for requesting access (10 to 1,000 characters).',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          businessEmail: trimmedEmail,
          companyName: trimmedCompany,
          companyWebsite: trimmedWebsite || undefined,
          reason: trimmedReason,
          honeypot,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        setErrorMessage(
          payload.error || 'Unable to submit your request. Please try again.',
        );
        return;
      }

      setSuccessMessage(
        payload.message ||
          'Thank you. Your credentials request has been received and will be manually reviewed.',
      );
      setName('');
      setBusinessEmail('');
      setCompanyName('');
      setCompanyWebsite('');
      setReason('');
      setHoneypot('');
    } catch {
      setErrorMessage('Network error submitting request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-surface-light py-12 sm:py-16 min-h-[80vh]">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Public Website
        </button>

        <div className="rounded-2xl border border-border-subtle bg-white shadow-sm overflow-hidden">
          <div className="bg-navy-950 text-white p-6 sm:p-8 space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              INVITATION-ONLY CREDENTIALS ROOM
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Request Professional Credentials
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Submit your business details to request time-limited access to{' '}
              {siteConfig.founder.name}&apos;s full CV and verified technical
              certifications.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="rounded-xl border border-border-subtle bg-surface-light p-4 flex items-start gap-3 text-xs sm:text-sm text-navy-900">
              <ShieldCheck
                className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">Manual Review Required</p>
                <p className="text-slate-secondary leading-relaxed">
                  Submitting this form does not automatically grant access. Each
                  request is manually reviewed by {siteConfig.companyName}, and
                  approved applicants are explicitly invited with specific
                  document permissions and an expiration date.
                </p>
              </div>
            </div>

            {successMessage ? (
              <div
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3"
              >
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600 shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-lg font-bold">
                    Request Received
                  </h2>
                </div>
                <p className="text-sm text-emerald-900 leading-relaxed">
                  {successMessage}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
                  >
                    Return to Homepage
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-5"
                noValidate
              >
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-red-900"
                  >
                    <AlertCircle
                      className="h-4 w-4 text-red-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Honeypot field — hidden from human users */}
                <div
                  className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
                  aria-hidden="true"
                >
                  <label htmlFor="req-company-fax">Company Fax</label>
                  <input
                    id="req-company-fax"
                    name="companyFax"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="req-full-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                    >
                      Full Name *
                    </label>
                    <input
                      id="req-full-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Sarah Johnson"
                      className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-business-email"
                      className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                    >
                      Business Email *
                    </label>
                    <input
                      id="req-business-email"
                      type="email"
                      required
                      maxLength={254}
                      value={businessEmail}
                      onChange={(e) => setBusinessEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="req-company-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                    >
                      Company Name *
                    </label>
                    <input
                      id="req-company-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={150}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Logistics Ltd"
                      className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="req-company-website"
                      className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                    >
                      Company Website (Optional)
                    </label>
                    <input
                      id="req-company-website"
                      type="url"
                      maxLength={255}
                      value={companyWebsite}
                      onChange={(e) => setCompanyWebsite(e.target.value)}
                      placeholder="https://company.com"
                      className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="req-reason"
                    className="block text-xs font-semibold uppercase tracking-wider text-navy-900 mb-2"
                  >
                    Reason for Requesting Access *
                  </label>
                  <textarea
                    id="req-reason"
                    required
                    rows={4}
                    minLength={10}
                    maxLength={1000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe your project, vendor evaluation, or technical review context..."
                    className="w-full rounded-lg border border-border-subtle bg-surface-light px-3.5 py-2.5 text-sm text-navy-950 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <p className="text-xs text-slate-secondary leading-relaxed">
                  <strong>Privacy Notice:</strong> Your submitted name,
                  business email, company details, and request reason are used
                  solely to evaluate your credentials access request and
                  communicate about potential engineering collaboration.
                </p>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border-subtle">
                  <a
                    href="/credentials"
                    className="text-xs font-semibold text-slate-secondary hover:text-navy-950 transition-colors"
                  >
                    Already invited? Enter Credentials Room &rarr;
                  </a>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    {submitting ? 'Submitting...' : 'Submit Access Request'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
