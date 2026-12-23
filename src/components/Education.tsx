import React from 'react';
import { useCmsPortfolio } from '../context/CmsContext';
import { GraduationCap, Calendar, CheckCircle2, Award, ExternalLink } from 'lucide-react';
import { TiltGlowCard } from './ui/TiltGlowCard';

export const Education: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const education = portfolio.education;

  if (education.length === 0) return null;

  return (
    <section id="education" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-16 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
            Academic Background
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Education & Academic Foundations
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Computer science coursework, engineering fundamentals, and verified secondary academic milestones.
          </p>
        </div>

        {/* Education Timeline Cards */}
        <div className="space-y-6">
          {education.map((item, idx) => {
            const formattedPeriod =
              item.startDate || item.endDate
                ? [item.startDate, item.endDate || 'Present'].filter(Boolean).join(' – ')
                : item.period;
            return (
              <TiltGlowCard
                key={item.id || idx}
                maxTilt={2.2}
                glowColor="accent"
                className="p-6 sm:p-8 rounded-2xl theme-card-surface"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg border theme-accent-soft flex items-center justify-center">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {item.degree}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm theme-text-accent font-medium pl-11">
                      {item.institution}
                      {item.department ? ` · ${item.department}` : ''}
                      {item.affiliation ? ` · ${item.affiliation}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-600 dark:text-slate-400 sm:text-right pl-11 sm:pl-0">
                    {item.academicYear && (
                      <span className="px-2 py-0.5 rounded theme-accent-soft border font-semibold">
                        {item.academicYear}
                      </span>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                      <span>{formattedPeriod}</span>
                    </div>
                    {item.score && (
                      <div className="flex items-center gap-1 theme-text-secondary-accent font-bold theme-accent-soft px-2.5 py-1 rounded border">
                        <Award className="w-3.5 h-3.5 theme-text-secondary-accent" />
                        <span>{item.score}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status, Description & Highlights */}
                <div className="pt-4 space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.75)] shrink-0"
                    />
                    <span>
                      Status:{' '}
                      <span className="text-slate-900 dark:text-slate-200 font-medium">
                        {item.statusLabel || item.status}
                      </span>
                    </span>
                  </div>
                  {item.description && (
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                  <ul className="space-y-2">
                    {item.highlights.map((highlight, hIdx) => (
                      <li key={hIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="w-4 h-4 theme-text-secondary-accent shrink-0 mt-0.5" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                  {item.links && item.links.length > 0 && (
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      {item.links.map((link, lIdx) => (
                        <a
                          key={lIdx}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-medium theme-text-accent hover:underline"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </TiltGlowCard>
            );
          })}
        </div>
      </div>
    </section>
  );
};
