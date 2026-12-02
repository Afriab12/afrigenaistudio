import {
  Briefcase,
  Building,
  Check,
  Compass,
  Cpu,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { aboutPrinciples, targetIndustries } from '../data/content';
import { siteConfig } from '../data/siteConfig';

const principleIcons = {
  ShieldCheck,
  Cpu,
  Eye,
  Briefcase,
} as const;

export function About() {
  return (
    <section id="about" className="bg-white py-20 sm:py-24 border-b border-border-subtle">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Our Approach & Principles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left: Our Approach & Who We Build For */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
                Our Approach
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
                Technology Built Around Real Business Needs.
              </h2>
            </div>

            <p className="text-base text-slate-secondary leading-relaxed">
              We believe good software should solve real problems, not create
              new complexity. We work closely with business owners and teams to
              understand their operations, plan the right solution, and build
              technology that supports long-term growth.
            </p>

            <div className="rounded-xl border border-border-subtle bg-surface-light p-6">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-navy-950 mb-4">
                <Building className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Industries &amp; Teams We Serve</span>
              </div>
              <ul className="space-y-2.5">
                {targetIndustries.map((industry) => (
                  <li
                    key={industry}
                    className="flex items-center gap-2.5 text-sm text-navy-900"
                  >
                    <Check className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                    <span>{industry}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Four Core Principles */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {aboutPrinciples.map((principle) => {
              const Icon = principleIcons[principle.iconName];
              return (
                <div
                  key={principle.title}
                  className="rounded-xl border border-border-subtle bg-white p-6 shadow-xs hover:border-emerald-500/40 hover:shadow-md transition-all duration-200"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-950 text-emerald-400 mb-5">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-navy-950">
                    {principle.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-secondary leading-relaxed">
                    {principle.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Founder Profile Card */}
        <div
          id="founder"
          className="rounded-2xl border border-border-subtle bg-surface-light p-6 sm:p-8 lg:p-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Founder Photograph + Bio */}
            <div className="lg:col-span-8 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
              <div className="aspect-square w-28 sm:w-36 lg:w-40 rounded-2xl overflow-hidden border border-border-subtle bg-navy-900 shadow-sm shrink-0">
                <img
                  src={siteConfig.founder.photoUrl}
                  alt={`${siteConfig.founder.name}, ${siteConfig.founder.title}`}
                  className="h-full w-full object-cover object-top"
                  width={160}
                  height={160}
                />
              </div>

              <div className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white border border-border-subtle px-3 py-1 text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 mb-2">
                    <Compass className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Founder Profile
                  </div>
                  <h3 className="font-display text-2xl font-bold text-navy-950">
                    {siteConfig.founder.name}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-emerald-700">
                    {siteConfig.founder.title}
                  </p>
                </div>

                <div className="space-y-3 text-sm sm:text-base text-slate-secondary leading-relaxed">
                  <p>
                    Abdullahi AbdulRaheem Akanbi is the Founder &amp; AI Software
                    Solutions Developer at AfriGen AI Studio. He specialises in
                    building custom business software, digital platforms,
                    operational dashboards, and AI-powered workflow solutions.
                  </p>
                  <p>
                    He focuses on translating business challenges into practical
                    software systems, combining application development, system
                    design, and AI integration to help organisations streamline
                    operations and build for growth.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {siteConfig.founder.expertiseTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-md border border-border-subtle bg-white px-2.5 py-1 text-xs font-medium text-navy-900"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm text-navy-900 pt-1">
                  <MapPin className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>{siteConfig.contact.locationLabel}</span>
                </div>
              </div>
            </div>

            {/* Direct Links */}
            <div className="lg:col-span-4 flex flex-col gap-3">
              <a
                href={siteConfig.founder.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-600 transition-colors"
              >
                Connect on LinkedIn
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Email
                </a>
                <a
                  href={siteConfig.contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-white px-3.5 py-2.5 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
