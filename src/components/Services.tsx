import { BarChart3, Code2, Database, Layers, Workflow } from 'lucide-react';
import { services } from '../data/content';

const serviceIcons = {
  Code2,
  Database,
  BarChart3,
  Workflow,
  Layers,
} as const;

export function Services() {
  return (
    <section
      id="services"
      className="bg-surface-light py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Specialisation
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
            What We Specialise In
          </h2>
          <p className="mt-4 text-base text-slate-secondary leading-relaxed">
            Focused software engineering and automation services built around
            clear operational outcomes.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => {
            const Icon = serviceIcons[service.iconName];
            return (
              <article
                key={service.id}
                className="group flex flex-col rounded-xl border border-border-subtle bg-white p-7 shadow-xs hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md transition-all duration-200"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 group-hover:bg-navy-950 group-hover:text-emerald-400 transition-colors">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>

                <h3 className="mt-5 font-display text-lg font-bold text-navy-950">
                  {service.title}
                </h3>

                <p className="mt-2.5 text-sm text-slate-secondary leading-relaxed flex-1">
                  {service.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
