import {
  Briefcase,
  CheckCircle2,
  Code2,
  ExternalLink,
  Github,
  Linkedin,
  Lock,
  MapPin,
} from 'lucide-react';
import { siteConfig } from '../data/siteConfig';

export function Founder() {
  const { founder, contact } = siteConfig;

  return (
    <section
      id="founder"
      className="bg-surface-light py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Founder &amp; Engineering Profile
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
            Engineering leadership behind {siteConfig.companyName}.
          </h2>
        </div>

        <div className="mt-10 rounded-2xl border border-border-subtle bg-white shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Column: Portrait, Identity, Direct Links & Resume */}
            <div className="lg:col-span-4 bg-navy-950 text-white p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div className="aspect-square w-36 sm:w-44 rounded-2xl overflow-hidden border border-white/15 bg-navy-900 shadow-md">
                  <img
                    src={founder.photoUrl}
                    alt={`${founder.name}, ${founder.title}`}
                    className="h-full w-full object-cover object-top"
                    width={176}
                    height={176}
                  />
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {founder.name}
                  </h3>
                  <p className="mt-1.5 text-sm font-semibold text-emerald-400">
                    {founder.title}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {founder.organization}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {founder.country}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {founder.expertiseTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Buttons: Protected Credentials Room & Request Access */}
              <div className="space-y-3 pt-6 border-t border-white/10">
                <a
                  href="/request-access"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-3 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Request Professional Credentials
                </a>
                <a
                  href="/credentials"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
                >
                  Already Invited? Open Credentials Room
                </a>
                <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                  Resume &amp; verified certificates are reviewed and shared privately by invitation only.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={founder.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Abdullahi Abdulraheem on GitHub"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white hover:border-emerald-500/50 hover:bg-white/10 transition-colors"
                  >
                    <Github className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    GitHub
                    <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </a>
                  <a
                    href={founder.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Abdullahi Abdulraheem on LinkedIn"
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white hover:border-emerald-500/50 hover:bg-white/10 transition-colors"
                  >
                    <Linkedin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    LinkedIn
                    <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            {/* Right Column: Positioning, Experience & Capabilities */}
            <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 space-y-8">
              {/* Positioning Statement */}
              <blockquote className="rounded-xl border-l-4 border-emerald-500 bg-surface-light p-5 text-base sm:text-lg font-medium text-navy-950 leading-relaxed">
                &ldquo;{founder.positioning}&rdquo;
              </blockquote>

              {/* Professional Introduction & Founder Role */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700">
                    Professional Introduction
                  </h4>
                  <p className="text-sm text-slate-secondary leading-relaxed">
                    Abdullahi Abdulraheem is the Founder and Lead AI Backend &amp;
                    Full-Stack Developer at {siteConfig.companyName}. He works with
                    international businesses, startups, and growing SMEs to turn
                    operational requirements into reliable, maintainable software
                    systems.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700">
                    Engineering Specialization
                  </h4>
                  <p className="text-sm text-slate-secondary leading-relaxed">
                    His core engineering focus spans Python backend services
                    (FastAPI, Django, Flask), Node.js APIs, relational and vector
                    databases (PostgreSQL, MySQL), and applied AI workflows using
                    LangChain, LLM integration, and RAG pipelines.
                  </p>
                </div>
              </div>

              {/* Practical Development Experience */}
              <div className="rounded-xl border border-border-subtle bg-surface-light/70 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <h4 className="font-display text-base font-bold text-navy-950">
                      Practical Development Experience
                    </h4>
                  </div>
                  <span className="font-mono text-xs text-slate-secondary">
                    {siteConfig.companyName} &bull; 2022 – Present
                  </span>
                </div>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-navy-900">
                  {[
                    'Architect and build custom software, business management systems, and AI-powered automation workflows.',
                    'Develop backend REST APIs and intelligent workflows using Python, FastAPI, Django, Node.js, and LangChain.',
                    'Design and manage relational and vector database schemas with PostgreSQL and MySQL.',
                    'Deliver end-to-end responsive web applications, including independently built platforms such as PropVendor Technologies.',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="text-slate-secondary leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Direct Contact Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border-subtle text-xs sm:text-sm text-slate-secondary">
                <span>
                  Direct engineering enquiries:{' '}
                  <a
                    href={`mailto:${contact.email}`}
                    className="font-semibold text-navy-950 hover:text-emerald-600 transition-colors"
                  >
                    {contact.email}
                  </a>
                </span>
                <a
                  href="#contact"
                  className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Start a Technical Discussion &rarr;
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
