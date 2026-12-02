import {
  Layers,
  LifeBuoy,
  MessageSquare,
  Server,
  Target,
  Zap,
} from 'lucide-react';
import { whyWorkWithUs } from '../data/content';

const reasonIcons = {
  Target,
  Layers,
  Zap,
  Server,
  MessageSquare,
  LifeBuoy,
} as const;

export function WhyWorkWithUs() {
  return (
    <section className="bg-navy-950 text-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-400">
            Why Work With Us
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            A disciplined engineering partner for growing organizations.
          </h2>
          <p className="mt-4 text-base text-slate-300 leading-relaxed">
            We build software that fits your operations today while establishing
            a clean technical foundation for tomorrow.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {whyWorkWithUs.map((reason) => {
            const Icon = reasonIcons[reason.iconName];
            return (
              <div
                key={reason.title}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-6 hover:border-emerald-500/40 hover:bg-white/[0.05] transition-all duration-200"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-white">
                  {reason.title}
                </h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                  {reason.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
