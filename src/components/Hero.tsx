import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Layers,
  Lock,
  Workflow,
} from 'lucide-react';

export function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-navy-950 text-white"
    >
      {/* Subtle architectural grid & ambient radial glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Positioning & CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-[11px] sm:text-xs font-mono font-medium tracking-wider text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
              AFRIGEN AI STUDIO | SOFTWARE ENGINEERING &amp; BUSINESS AUTOMATION
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
              We Build Software That Moves Businesses Forward.
            </h1>

            <div className="space-y-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              <p>
                We design and develop custom software, intelligent business
                systems, operational dashboards, and AI-powered workflows that
                help businesses simplify operations, improve efficiency, and
                scale with confidence.
              </p>
              <p className="text-sm sm:text-base text-slate-300/90">
                From business management platforms and logistics systems to
                digital products and workflow automation, we turn complex
                business needs into practical technology solutions.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
              >
                Discuss Your Project
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#portfolio"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
              >
                Explore Our Work
              </a>
            </div>

            <div className="pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <span>Custom Business Systems</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <span>Operational Dashboards</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
                <span>AI Workflow Integration</span>
              </div>
            </div>
          </div>

          {/* Right Column: Enterprise Software Dashboard Preview */}
          <div className="lg:col-span-6">
            <div
              className="rounded-2xl border border-white/15 bg-navy-900/95 shadow-2xl overflow-hidden"
              aria-label="Illustrative enterprise software dashboard interface preview"
            >
              {/* Window Top Bar */}
              <div className="flex items-center justify-between border-b border-white/10 bg-navy-950/80 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="ml-2 font-mono text-[11px] text-slate-400">
                    business-systems-workspace.preview
                  </span>
                </div>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-400">
                  UI CONCEPT
                </span>
              </div>

              {/* Dashboard Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Top Module Cards */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-medium">Architecture</span>
                      <Layers className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white">
                      Business Hub
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-emerald-400">
                      Connected Systems
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-medium">Automation</span>
                      <Workflow className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white">
                      AI Workflows
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">
                      Reduced Manual Work
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-medium">Platforms</span>
                      <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white">
                      SaaS &amp; Portals
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">
                      Industry-Focused
                    </p>
                  </div>
                </div>

                {/* Workflow Queue Table Preview */}
                <div className="rounded-xl border border-white/10 bg-navy-950/60 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                      <span className="text-xs font-semibold text-white">
                        Core Engineering Capabilities
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      Illustrative Layout
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        code: 'SYS-01',
                        name: 'Custom Web Applications & Business Platforms',
                        tag: 'Custom Software',
                      },
                      {
                        code: 'SYS-02',
                        name: 'Connected Process & Daily Operations Management',
                        tag: 'Management',
                      },
                      {
                        code: 'SYS-03',
                        name: 'Actionable Business Activity & Performance Views',
                        tag: 'Dashboards',
                      },
                      {
                        code: 'SYS-04',
                        name: 'Practical AI Integrations & Automated Workflows',
                        tag: 'Automation',
                      },
                    ].map((row) => (
                      <div
                        key={row.code}
                        className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-[11px] text-emerald-400 shrink-0">
                            {row.code}
                          </span>
                          <span className="text-xs text-slate-200 truncate">
                            {row.name}
                          </span>
                        </div>
                        <span className="ml-2 shrink-0 rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-white/10">
                          {row.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
