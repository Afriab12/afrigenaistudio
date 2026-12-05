import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  Cpu,
  ExternalLink,
  GitBranch,
  LayoutDashboard,
  MapPin,
  Package,
  Search,
  Server,
  Shield,
  Truck,
} from 'lucide-react';
import {
  afriGenStudioCaseStudy,
  propVendorCaseStudy,
  zaventraCaseStudy,
} from '../data/content';

type ZaventraTab = 'tracking' | 'operations' | 'dispatch';

export function Portfolio() {
  const [activeTab, setActiveTab] = useState<ZaventraTab>('tracking');

  return (
    <section
      id="portfolio"
      className="bg-surface-light py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Portfolio &amp; Case Studies
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
            Practical platforms and interface demonstrations.
          </h2>
          <p className="mt-4 text-base text-slate-secondary leading-relaxed">
            Explore a live independently built digital marketplace alongside an
            interactive frontend logistics demonstration. We clearly distinguish
            live platforms from simulated interface concepts.
          </p>
        </div>

        <div className="mt-12 space-y-10">
          {/* CASE STUDY 1: PROPVENDOR TECHNOLOGIES */}
          <article className="rounded-2xl border border-border-subtle bg-white shadow-sm overflow-hidden">
            {/* Case Study Header Bar */}
            <div className="border-b border-border-subtle bg-navy-950 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {propVendorCaseStudy.classification}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-mono text-slate-200">
                    Status: {propVendorCaseStudy.status}
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-2xl font-bold text-white">
                  {propVendorCaseStudy.name}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  {propVendorCaseStudy.category}
                </p>
              </div>

              <a
                href={propVendorCaseStudy.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
              >
                Visit Live Website
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left: Business Problem, Solution Developed & Capabilities */}
              <div className="lg:col-span-6 space-y-6">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs sm:text-sm text-navy-900">
                  {propVendorCaseStudy.ownershipNote}
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Business Problem Addressed
                  </h4>
                  <p className="mt-2 text-sm text-slate-secondary leading-relaxed">
                    {propVendorCaseStudy.businessProblem}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Solution Developed
                  </h4>
                  <p className="mt-2 text-sm sm:text-base text-navy-900 leading-relaxed">
                    {propVendorCaseStudy.solutionDeveloped}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Features &amp; Capabilities
                  </h4>
                  <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {propVendorCaseStudy.capabilities.map((capability) => (
                      <li
                        key={capability}
                        className="flex items-start gap-2 text-sm text-navy-900"
                      >
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{capability}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Technical Capabilities
                  </h4>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {propVendorCaseStudy.technicalCapabilities.map((tech) => (
                      <span
                        key={tech}
                        className="inline-flex items-center rounded-md border border-border-subtle bg-surface-light px-2.5 py-1 text-xs font-medium text-navy-900"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Clean Architectural Marketplace Preview */}
              <div className="lg:col-span-6">
                <div
                  className="rounded-xl border border-border-subtle bg-surface-light overflow-hidden shadow-xs"
                  aria-label="PropVendor Technologies marketplace interface preview"
                >
                  {/* Browser Chrome */}
                  <div className="flex items-center justify-between border-b border-border-subtle bg-white px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    </div>
                    <span className="rounded-md bg-surface-light px-3 py-1 font-mono text-[11px] text-slate-secondary border border-border-subtle">
                      propvendor.com.ng
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-emerald-600">
                      LIVE SITE
                    </span>
                  </div>

                  {/* Preview Canvas */}
                  <div className="p-5 space-y-4">
                    {/* Search & State Filter Bar Concept */}
                    <div className="rounded-lg border border-border-subtle bg-white p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-navy-950">
                          Marketplace Discovery Interface
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-secondary">
                          <MapPin className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                          Nigerian States Filter
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-surface-light px-2.5 py-2 text-xs text-slate-secondary">
                          <Search className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          <span>Search listings...</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-surface-light px-2.5 py-2 text-xs text-navy-900">
                          <Building2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>Properties &amp; Land</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-md border border-border-subtle bg-surface-light px-2.5 py-2 text-xs text-navy-900">
                          <Car className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>Vehicles</span>
                        </div>
                      </div>
                    </div>

                    {/* Category Cards Concept */}
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          title: 'Residential & Rentals',
                          subtitle: 'Apartments, houses & short-lets',
                        },
                        {
                          title: 'Land & Commercial',
                          subtitle: 'Plots, offices & retail spaces',
                        },
                        {
                          title: 'Vehicle Listings',
                          subtitle: 'Cars, SUVs & commercial fleet',
                        },
                        {
                          title: 'Vendor & Buyer Pathways',
                          subtitle: 'Structured listing enquiries',
                        },
                      ].map((item) => (
                        <div
                          key={item.title}
                          className="rounded-lg border border-border-subtle bg-white p-3.5"
                        >
                          <p className="text-xs font-semibold text-navy-950">
                            {item.title}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-secondary">
                            {item.subtitle}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Trust & Moderation Strip */}
                    <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-navy-950 px-4 py-3 text-xs text-slate-200">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>Trust, Safety &amp; Listing Moderation Concepts</span>
                      </div>
                      <a
                        href={propVendorCaseStudy.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-400 hover:text-emerald-300 shrink-0 ml-2"
                      >
                        Open &rarr;
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* CASE STUDY 2: ZAVENTRA HOLDINGS */}
          <article className="rounded-2xl border border-border-subtle bg-white shadow-sm overflow-hidden">
            {/* Header Bar */}
            <div className="border-b border-border-subtle bg-navy-900 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-semibold text-amber-300">
                    {zaventraCaseStudy.classification}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-mono text-slate-200">
                    Status: {zaventraCaseStudy.status}
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-2xl font-bold text-white">
                  {zaventraCaseStudy.name}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  {zaventraCaseStudy.category}
                </p>
              </div>

              {/* Interactive Demo Tabs */}
              <div
                className="inline-flex rounded-lg bg-navy-950 p-1 border border-white/10 self-start sm:self-auto"
                role="tablist"
                aria-label="Zaventra Holdings demonstration views"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'tracking'}
                  onClick={() => setActiveTab('tracking')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'tracking'
                      ? 'bg-emerald-500 text-navy-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  Tracking
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'operations'}
                  onClick={() => setActiveTab('operations')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'operations'
                      ? 'bg-emerald-500 text-navy-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Operations
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'dispatch'}
                  onClick={() => setActiveTab('dispatch')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    activeTab === 'dispatch'
                      ? 'bg-emerald-500 text-navy-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                  Dispatch
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                      Business Problem Addressed
                    </h4>
                    <p className="mt-1.5 text-sm text-slate-secondary leading-relaxed">
                      {zaventraCaseStudy.businessProblem}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                      Solution Developed
                    </h4>
                    <p className="mt-1.5 text-sm text-navy-900 leading-relaxed">
                      {zaventraCaseStudy.solutionDeveloped}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                      Technical Capabilities
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {zaventraCaseStudy.technicalCapabilities.map((tech) => (
                        <span
                          key={tech}
                          className="inline-flex items-center rounded-md border border-border-subtle bg-surface-light px-2.5 py-1 text-xs font-medium text-navy-900"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Explicit Simulated Data Disclosure */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
                    <AlertCircle
                      className="h-5 w-5 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                      {zaventraCaseStudy.disclosure}
                    </p>
                  </div>
                </div>

                {/* Interactive Demonstration Panel */}
                <div className="lg:col-span-7 rounded-xl border border-border-subtle bg-surface-light p-4 sm:p-5">
                  {activeTab === 'tracking' && (
                    <div className="space-y-3" role="tabpanel" aria-label="Shipment Tracking">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-navy-950">
                          Simulated Shipment Tracking Queue
                        </span>
                        <span className="font-mono text-[11px] text-slate-secondary">
                          Sample Records Only
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {zaventraCaseStudy.simulatedShipments.map((shipment) => (
                          <div
                            key={shipment.id}
                            className="rounded-lg border border-border-subtle bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-navy-950">
                                  {shipment.id}
                                </span>
                                <span className="text-xs text-slate-secondary">
                                  &bull; {shipment.client}
                                </span>
                              </div>
                              <p className="text-xs font-medium text-navy-900">
                                {shipment.route}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 sm:text-right">
                              <div>
                                <p className="text-[11px] text-slate-secondary">
                                  {shipment.stage}
                                </p>
                                <p className="font-mono text-[10px] text-slate-500">
                                  {shipment.eta}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  shipment.status === 'Delivered'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : shipment.status === 'In Transit'
                                      ? 'bg-navy-950 text-white'
                                      : 'bg-slate-100 text-navy-900 border border-border-subtle'
                                }`}
                              >
                                {shipment.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'operations' && (
                    <div className="space-y-4" role="tabpanel" aria-label="Operations Overview">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-navy-950">
                          Operations Overview Concept
                        </span>
                        <span className="font-mono text-[11px] text-slate-secondary">
                          Frontend UI Preview
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-lg border border-border-subtle bg-white p-4">
                          <Package className="h-4 w-4 text-emerald-600 mb-2" aria-hidden="true" />
                          <p className="text-xs font-semibold text-navy-950">
                            Manifest Registry
                          </p>
                          <p className="mt-1 text-xs text-slate-secondary">
                            Centralized shipment records with structured status checkpoints.
                          </p>
                        </div>
                        <div className="rounded-lg border border-border-subtle bg-white p-4">
                          <Truck className="h-4 w-4 text-emerald-600 mb-2" aria-hidden="true" />
                          <p className="text-xs font-semibold text-navy-950">
                            Fleet &amp; Route View
                          </p>
                          <p className="mt-1 text-xs text-slate-secondary">
                            Corridor assignment and hub-to-hub scheduling layout.
                          </p>
                        </div>
                        <div className="rounded-lg border border-border-subtle bg-white p-4">
                          <LayoutDashboard className="h-4 w-4 text-emerald-600 mb-2" aria-hidden="true" />
                          <p className="text-xs font-semibold text-navy-950">
                            Exception Alerts
                          </p>
                          <p className="mt-1 text-xs text-slate-secondary">
                            Clear operator flags for delayed or pending consignments.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'dispatch' && (
                    <div className="space-y-3" role="tabpanel" aria-label="Dispatch Workflow">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-navy-950">
                          Structured Dispatch Workflow
                        </span>
                        <span className="font-mono text-[11px] text-slate-secondary">
                          4-Stage Interface Flow
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {zaventraCaseStudy.dispatchSteps.map((item) => (
                          <div
                            key={item.step}
                            className="rounded-lg border border-border-subtle bg-white p-4"
                          >
                            <span className="font-mono text-xs font-semibold text-emerald-600">
                              STEP {item.step}
                            </span>
                            <h5 className="mt-1 text-sm font-bold text-navy-950">
                              {item.title}
                            </h5>
                            <p className="mt-1 text-xs text-slate-secondary leading-relaxed">
                              {item.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* CASE STUDY 3: AFRIGEN AI STUDIO */}
          <article className="rounded-2xl border border-border-subtle bg-white shadow-sm overflow-hidden">
            <div className="border-b border-border-subtle bg-navy-950 px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {afriGenStudioCaseStudy.classification}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-mono text-slate-200">
                    Status: {afriGenStudioCaseStudy.status}
                  </span>
                </div>
                <h3 className="mt-2.5 font-display text-2xl font-bold text-white">
                  {afriGenStudioCaseStudy.name}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  {afriGenStudioCaseStudy.category}
                </p>
              </div>

              <a
                href="#contact"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
              >
                Start a Project
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Business Problem Addressed
                  </h4>
                  <p className="mt-2 text-sm text-slate-secondary leading-relaxed">
                    {afriGenStudioCaseStudy.businessProblem}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Solution Developed
                  </h4>
                  <p className="mt-2 text-sm sm:text-base text-navy-900 leading-relaxed">
                    {afriGenStudioCaseStudy.solutionDeveloped}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-secondary">
                    Technical Capabilities
                  </h4>
                  <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {afriGenStudioCaseStudy.technicalCapabilities.map((cap) => (
                      <li
                        key={cap}
                        className="flex items-start gap-2 text-sm text-navy-900"
                      >
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-border-subtle bg-surface-light p-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-950 text-emerald-400">
                    <Cpu className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-navy-950">
                      Studio Engineering Delivery
                    </p>
                    <p className="font-mono text-[11px] text-slate-secondary">
                      Backend &bull; AI &bull; Full-Stack
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      label: 'Backend & API Architecture',
                      detail: 'FastAPI, Django, Flask & Node.js REST services',
                    },
                    {
                      label: 'AI & RAG Automation',
                      detail: 'LangChain, LLM integration & vector retrieval',
                    },
                    {
                      label: 'Data & Edge Deployment',
                      detail: 'PostgreSQL, MySQL & Cloudflare Workers',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-border-subtle bg-white p-3.5 flex items-start gap-3"
                    >
                      <Server className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-navy-950">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-secondary">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
