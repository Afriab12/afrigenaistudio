import { ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import { navItems } from '../data/content';
import { siteConfig } from '../data/siteConfig';

export type LegalRoute = 'privacy' | 'terms';

interface FooterProps {
  onSectionNavigate?: (hash: string) => void;
  onOpenLegalPage?: (page: LegalRoute) => void;
}

export function Footer({ onSectionNavigate, onOpenLegalPage }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const handleSectionClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (onSectionNavigate && href.startsWith('#')) {
      event.preventDefault();
      onSectionNavigate(href);
    }
  };

  return (
    <footer className="bg-navy-950 text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="md:col-span-5 space-y-4">
            <a
              href="#home"
              onClick={(e) => handleSectionClick(e, '#home')}
              className="inline-flex items-center gap-3 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white p-0.5 shrink-0 overflow-hidden">
                <img
                  src="/logo.jpg"
                  alt="AfriGen AI Studio logo"
                  className="h-full w-full object-contain"
                  width={44}
                  height={44}
                />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                AfriGen <span className="text-emerald-500">AI Studio</span>
              </span>
            </a>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {siteConfig.tagline} We design and build custom software,
              operational dashboards, customer portals, and practical AI
              workflows.
            </p>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(e) => handleSectionClick(e, item.href)}
                    className="text-slate-400 hover:text-emerald-400 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Contact & Verified Socials */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Connect
            </h3>
            <div className="space-y-2.5 text-sm text-slate-400">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="hover:text-white transition-colors break-all"
                >
                  {siteConfig.contact.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <a
                  href={siteConfig.contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  WhatsApp Direct
                </a>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{siteConfig.contact.locationLabel}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-2">
              {siteConfig.socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-emerald-500/40 hover:text-white transition-colors"
                >
                  <span>{social.label}</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; {currentYear} {siteConfig.companyName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/privacy-policy"
              onClick={(e) => {
                if (onOpenLegalPage) {
                  e.preventDefault();
                  onOpenLegalPage('privacy');
                }
              }}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms-of-service"
              onClick={(e) => {
                if (onOpenLegalPage) {
                  e.preventDefault();
                  onOpenLegalPage('terms');
                }
              }}
              className="hover:text-white transition-colors"
            >
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
