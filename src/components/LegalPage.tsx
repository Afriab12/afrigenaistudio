import { ArrowLeft, Mail, MessageCircle } from 'lucide-react';
import { siteConfig } from '../data/siteConfig';
import type { LegalRoute } from './Footer';

interface LegalPageProps {
  page: LegalRoute;
  onBackHome: () => void;
}

export function LegalPage({ page, onBackHome }: LegalPageProps) {
  const isPrivacy = page === 'privacy';

  return (
    <section className="bg-surface-light py-16 sm:py-20 min-h-[70vh]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 hover:text-emerald-700 transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </button>

        <article className="rounded-2xl border border-border-subtle bg-white p-6 sm:p-10 shadow-xs space-y-8">
          <header className="border-b border-border-subtle pb-6">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
              {siteConfig.companyName}
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
              {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
            </h1>
            <p className="mt-2 text-sm text-slate-secondary">
              {siteConfig.contact.locationLabel}
            </p>
          </header>

          {isPrivacy ? (
            <div className="space-y-6 text-sm sm:text-base text-navy-900 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  1. Overview
                </h2>
                <p className="text-slate-secondary">
                  {siteConfig.companyName} is a software development and
                  business automation studio founded by{' '}
                  {siteConfig.founder.name}. This Privacy Policy explains how
                  information is handled when you visit this website or
                  contact us directly regarding our services or products.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  2. How Enquiry Details Are Handled
                </h2>
                <p className="text-slate-secondary">
                  This website operates as a static informational site. When
                  you complete the project enquiry form or select an early
                  product interest option, your details are validated locally in
                  your browser and are{' '}
                  <strong className="text-navy-950 font-semibold">
                    not stored in a website database or automatically
                    transmitted to a server
                  </strong>
                  .
                </p>
                <p className="text-slate-secondary">
                  Instead, you choose to open a pre-filled message in your own
                  email client (addressed to {siteConfig.contact.email}) or
                  WhatsApp to send your enquiry directly to the founder.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  3. Use of Information You Share Directly
                </h2>
                <p className="text-slate-secondary">
                  If you contact us by email, WhatsApp, or LinkedIn, we use the
                  name, business email, company name, and project details you
                  provide solely to respond to your enquiry, discuss potential
                  software development or automation work, or follow up on your
                  early product interest. We do not sell or rent your contact
                  details to third parties.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  4. External Links
                </h2>
                <p className="text-slate-secondary">
                  This website includes links to external platforms such as
                  PropVendor Technologies, LinkedIn, Facebook, GitHub, and
                  WhatsApp. Those external sites operate under their own privacy
                  policies and practices.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  5. Contact for Privacy Questions
                </h2>
                <p className="text-slate-secondary">
                  If you would like us to update or delete correspondence you
                  have sent to us, please contact {siteConfig.founder.name}{' '}
                  directly:
                </p>
                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-light px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50"
                  >
                    <Mail className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    {siteConfig.contact.email}
                  </a>
                  <a
                    href={siteConfig.contact.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-light px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    WhatsApp Direct
                  </a>
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-6 text-sm sm:text-base text-navy-900 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  1. Scope of This Website
                </h2>
                <p className="text-slate-secondary">
                  This website presents general information about{' '}
                  {siteConfig.companyName}, our software development and
                  business automation services, our product roadmap, and
                  selected portfolio work. Accessing this website does not by
                  itself create a client contract or service agreement.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  2. Project Engagements
                </h2>
                <p className="text-slate-secondary">
                  All custom software, dashboard, portal, or automation projects
                  are scoped, priced, and delivered only under a separate
                  written agreement or statement of work mutually agreed between{' '}
                  {siteConfig.companyName} and the client.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  3. Product Roadmap &amp; Demonstrations
                </h2>
                <p className="text-slate-secondary">
                  Products marked as &ldquo;Planned Product&rdquo; represent
                  future initiatives and are not currently offered as live
                  production services. Portfolio demonstrations such as the
                  Zaventra Holdings interface use simulated sample data solely
                  to illustrate frontend design and workflow concepts.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  4. Intellectual Property
                </h2>
                <p className="text-slate-secondary">
                  The {siteConfig.companyName} name, logo, and original website
                  content belong to {siteConfig.companyName}. External
                  platforms linked from this site remain subject to their
                  respective owners&apos; terms.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-navy-950">
                  5. Direct Enquiries
                </h2>
                <p className="text-slate-secondary">
                  For questions regarding these terms or potential project work,
                  please reach out directly via{' '}
                  <a
                    href={`mailto:${siteConfig.contact.email}`}
                    className="text-emerald-700 font-medium hover:underline"
                  >
                    {siteConfig.contact.email}
                  </a>{' '}
                  or{' '}
                  <a
                    href={siteConfig.contact.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 font-medium hover:underline"
                  >
                    WhatsApp
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
