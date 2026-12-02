import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  PackageCheck,
} from 'lucide-react';
import { products } from '../data/content';
import { buildMailtoUrl, buildWhatsAppUrl, siteConfig } from '../data/siteConfig';

const productIcons = {
  PackageCheck,
  Building2,
  Bot,
} as const;

export function Products() {
  return (
    <section
      id="products"
      className="bg-white py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
              SaaS Product Engineering
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
              R&amp;D &amp; Product Engineering
            </h2>
            <p className="mt-4 text-base text-slate-secondary leading-relaxed">
              Alongside custom client engineering, we are developing dedicated
              SaaS products for specific industries. Planned products are not
              yet commercially launched; early-interest requests connect you
              directly with our founder.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-light px-4 py-2.5 text-xs text-slate-secondary shrink-0">
            <Clock className="h-4 w-4 text-navy-950 shrink-0" aria-hidden="true" />
            <span>Planned products are in roadmap &amp; architecture phase</span>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const Icon = productIcons[product.iconName];
            const emailHref = buildMailtoUrl(
              `Early Interest: ${product.name}`,
              `Hello ${siteConfig.founder.name},\n\nI would like to register early interest in ${product.name} from ${siteConfig.companyName}.\n\nCompany / Organization:\nKey Use Case:\n`,
            );
            const whatsappHref = buildWhatsAppUrl(
              `Hello ${siteConfig.founder.name}, I would like to register early interest in ${product.name} (${siteConfig.companyName}).`,
            );

            return (
              <article
                key={product.id}
                className={`flex flex-col rounded-2xl border p-7 transition-all duration-200 ${
                  product.isPlanned
                    ? 'border-border-subtle bg-surface-light/60'
                    : 'border-emerald-500/40 bg-white shadow-md ring-1 ring-emerald-500/10'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                      product.isPlanned
                        ? 'bg-white border border-border-subtle text-navy-950'
                        : 'bg-navy-950 text-emerald-400'
                    }`}
                  >
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      product.isPlanned
                        ? 'bg-slate-200/80 text-navy-900'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        product.isPlanned ? 'bg-slate-500' : 'bg-emerald-500'
                      }`}
                    />
                    {product.status}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-xl font-bold text-navy-950">
                  {product.name}
                </h3>

                <p className="mt-3 text-sm text-slate-secondary leading-relaxed">
                  {product.summary}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-border-subtle pt-5 flex-1">
                  {product.capabilities.map((cap) => (
                    <li
                      key={cap}
                      className="flex items-start gap-2.5 text-sm text-navy-900"
                    >
                      <CheckCircle2
                        className={`h-4 w-4 mt-0.5 shrink-0 ${
                          product.isPlanned
                            ? 'text-slate-400'
                            : 'text-emerald-500'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-5 border-t border-border-subtle space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-secondary">
                    Register Early Interest
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href={emailHref}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy-950 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-600 transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Via Email
                    </a>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3 py-2.5 text-xs font-semibold text-navy-950 hover:border-emerald-500/60 hover:text-emerald-700 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Via WhatsApp
                    </a>
                  </div>

                  {!product.isPlanned && (
                    <a
                      href="#portfolio"
                      className="inline-flex items-center gap-1.5 pt-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
                    >
                      View Logistics Interface Demo
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
