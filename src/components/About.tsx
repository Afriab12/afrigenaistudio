import {
  Briefcase,
  Building,
  Check,
  Cpu,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { aboutPrinciples, targetIndustries } from '../data/content';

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
      </div>
    </section>
  );
}
