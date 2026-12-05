import { Award, BookOpen, GraduationCap, Lock } from 'lucide-react';
import { certificationsAndEducation } from '../data/content';

const categoryIcons = {
  Certification: Award,
  Education: GraduationCap,
  'Additional Training': BookOpen,
} as const;

export function Certifications() {
  return (
    <section
      id="certifications"
      className="bg-surface-light py-20 sm:py-24 border-b border-border-subtle"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Certifications &amp; Education
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
            Formal Training &amp; Professional Credentials
          </h2>
          <p className="mt-4 text-base text-slate-secondary leading-relaxed">
            Academic foundations and specialized backend &amp; AI engineering
            certifications. Original credential documents are available to
            authorized clients inside the private Credentials Room.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {certificationsAndEducation.map((item) => {
            const Icon = categoryIcons[item.category];
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-white p-6 sm:p-7 shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-950 text-emerald-400 shrink-0">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <span className="inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                          {item.category}
                        </span>
                        <h3 className="font-display text-lg font-bold text-navy-950">
                          {item.title}
                        </h3>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-navy-900 font-medium">
                    <span>{item.institution}</span>
                    <span className="text-slate-400">&bull;</span>
                    <span className="text-slate-secondary">{item.period}</span>
                  </div>

                  {item.certificateId && (
                    <div className="inline-flex items-center gap-2 rounded-md border border-border-subtle bg-surface-light px-3 py-1 font-mono text-xs text-navy-900">
                      <span className="text-slate-secondary">Certificate ID:</span>
                      <span className="font-semibold">{item.certificateId}</span>
                    </div>
                  )}

                  <p className="text-sm text-slate-secondary leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {item.hasPrivateDocument && (
                  <div className="mt-6 pt-4 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3 text-xs text-slate-secondary">
                    <span className="inline-flex items-center gap-1.5 font-medium text-navy-900">
                      <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Available in Private Credentials Room
                    </span>
                    <a
                      href="/request-access"
                      className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
                    >
                      Request Access &rarr;
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
