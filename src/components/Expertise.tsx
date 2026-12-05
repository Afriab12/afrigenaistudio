import { Code2, Cpu, Database, Layout, Wrench } from 'lucide-react';
import { technicalExpertise } from '../data/content';

const expertiseIcons = {
  Code2,
  Cpu,
  Layout,
  Database,
  Wrench,
} as const;

export function Expertise() {
  return (
    <section
      id="expertise"
      className="bg-white py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Technical Expertise
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
            Core Engineering Stack &amp; Capabilities
          </h2>
          <p className="mt-4 text-base text-slate-secondary leading-relaxed">
            Technologies and tools applied across backend architecture, AI
            workflow integration, database design, and full-stack web delivery.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {technicalExpertise.map((group) => {
            const Icon = expertiseIcons[group.iconName];
            return (
              <article
                key={group.id}
                className="flex flex-col rounded-2xl border border-border-subtle bg-surface-light/60 p-6 sm:p-7 hover:border-emerald-500/40 hover:bg-white hover:shadow-sm transition-all duration-200"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-950 text-emerald-400 shrink-0">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-navy-950">
                    {group.title}
                  </h3>
                </div>

                <p className="mt-3.5 text-sm text-slate-secondary leading-relaxed">
                  {group.subtitle}
                </p>

                <ul className="mt-5 pt-4 border-t border-border-subtle flex flex-wrap gap-2">
                  {group.skills.map((skill) => (
                    <li
                      key={skill}
                      className="inline-flex items-center rounded-lg border border-border-subtle bg-white px-3 py-1.5 text-xs font-medium text-navy-900"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
