import React, { useState, useMemo } from 'react';
import { Trophy, ExternalLink, Award, ShieldCheck, Calendar, Sparkles } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { sanitizeHttpUrl } from '../utils/urlSanitizer';
import { TiltGlowCard } from './ui/TiltGlowCard';

export const AchievementsSection: React.FC = () => {
  const { portfolio } = useCmsPortfolio();
  const achievements = portfolio.achievements;
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(achievements.map((a) => a.category)));
    return ['All', ...unique];
  }, [achievements]);

  const visibleAchievements = useMemo(() => {
    if (selectedCategory === 'All') return achievements;
    return achievements.filter((a) => a.category === selectedCategory);
  }, [achievements, selectedCategory]);

  if (achievements.length === 0) return null;

  return (
    <section
      id="achievements"
      className="py-20 sm:py-24 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] relative"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold block">
              Recognition
            </span>
            <h2
              className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              Achievements &amp; Honors
            </h2>
            <p className="text-[16px] leading-[1.6] text-[var(--text-body)]">
              Engineering team leadership, national campus ambassadorship, and milestone accomplishments.
            </p>
          </div>

          {/* Interactive Category Filter */}
          {categories.length > 2 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'theme-accent-active shadow-xs font-semibold'
                        : 'bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Achievements Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleAchievements.map((ach) => {
            const safeProof = sanitizeHttpUrl(ach.proofUrl);
            const hasImage = Boolean(ach.imageUrl && !brokenImages[ach.id]);

            return (
              <TiltGlowCard
                key={ach.id}
                maxTilt={3.5}
                glowColor={ach.featured ? 'amber' : safeProof ? 'emerald' : 'accent'}
                className="theme-card-surface rounded-2xl overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {hasImage && (
                    <div className="h-44 w-full bg-slate-100 dark:bg-slate-900 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                      <img
                        src={ach.imageUrl}
                        alt={ach.title}
                        loading="lazy"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [ach.id]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                  )}

                  <div className="p-6 space-y-4">
                    {/* Metadata Row (Unboxed typography per design system) */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2 theme-text-accent font-semibold">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>{ach.category}</span>
                        {ach.featured && (
                          <>
                            <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.75)] shrink-0"
                              />
                              <Sparkles className="w-3 h-3" />
                              Featured
                            </span>
                          </>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <Calendar className="w-3 h-3" />
                        {ach.date}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-mono theme-text-secondary-accent font-medium">
                        {ach.issuerOrEvent}
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[var(--text-accent)] transition-colors">
                        {ach.title}
                      </h3>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {ach.description}
                    </p>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                    {safeProof ? (
                      <>
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0"
                        />
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verified Reference</span>
                      </>
                    ) : (
                      <>
                        <Award className="w-3.5 h-3.5 theme-text-accent" />
                        <span className="text-slate-600 dark:text-slate-400">Milestone Record</span>
                      </>
                    )}
                  </span>

                  {safeProof && (
                    <a
                      href={safeProof}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1 theme-text-accent hover:underline font-semibold"
                    >
                      <span>View Proof</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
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
