import React, { useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useCmsPortfolio } from '../context/CmsContext';
import { Award, Briefcase, GraduationCap, Compass } from 'lucide-react';
import { ReadingTimeBadge } from './ReadingTimeBadge';
import { TiltGlowCard } from './ui/TiltGlowCard';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const DeveloperJourney: React.FC = () => {
  const { portfolio, effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();
  const milestones = portfolio.milestones;
  const sectionRef = useRef<HTMLElement>(null);
  const railFillRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (typeof window === 'undefined' || !sectionRef.current) return;
      const prefersReduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      if (
        prefersReduced ||
        effectiveAnimationIntensity === 'off' ||
        effectiveAnimationIntensity === 'minimal' ||
        effectiveDesignSettings.highContrastMode ||
        !effectiveDesignSettings.effectiveEnableScrollEffects
      ) {
        return;
      }

      if (railFillRef.current) {
        gsap.fromTo(
          railFillRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-journey-track]',
              start: 'top 78%',
              end: 'bottom 68%',
              scrub: 0.45,
            },
          }
        );
      }

      gsap.from('[data-journey-card]', {
        y: 22,
        opacity: 0.01,
        duration: 0.58,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-journey-track]',
          start: 'top 82%',
          once: true,
        },
      });
    },
    {
      scope: sectionRef,
      dependencies: [
        milestones.length,
        effectiveAnimationIntensity,
        effectiveDesignSettings.highContrastMode,
        effectiveDesignSettings.effectiveEnableScrollEffects,
      ],
    }
  );

  const getIcon = (category: string) => {
    switch (category) {
      case 'Education':
        return GraduationCap;
      case 'Internship':
        return Briefcase;
      case 'Project':
        return Award;
      default:
        return Compass;
    }
  };

  const journeyCorpus = useMemo(() => {
    return milestones.flatMap((m) => [
      m.title,
      m.organization,
      m.description,
      ...m.badges
    ]);
  }, [milestones]);

  return (
    <section ref={sectionRef} id="journey" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-3xl mb-16 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold block">
            Milestones & Progression
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              Developer Journey Timeline
            </h2>
            <ReadingTimeBadge content={journeyCorpus} defaultWpm={200} />
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            A chronological timeline of academic achievements, production internships, campus leadership, and full-stack software milestones.
          </p>
        </div>

        {/* Timeline Line & Milestone Blocks */}
        <div
          data-journey-track
          className="relative border-l border-slate-200 dark:border-slate-800 ml-4 sm:ml-8 space-y-12 pl-6 sm:pl-10"
        >
          {/* Scrubbed GSAP ScrollTrigger luminous progress beam */}
          <div
            ref={railFillRef}
            data-testid="journey-scroll-rail"
            aria-hidden="true"
            className="nexus-scroll-rail-fill pointer-events-none absolute -left-[1px] top-0 bottom-0 w-[2px] rounded-full shadow-[0_0_10px_rgba(34,211,238,0.45)]"
            style={{ transform: 'scaleY(0)' }}
          />
          {milestones.map((milestone, idx) => {
            const Icon = getIcon(milestone.category);
            return (
              <div key={idx} data-journey-card className="relative group">
                {/* Timeline Node Dot */}
                <div className="absolute -left-[35px] sm:-left-[51px] top-1.5 w-7 h-7 rounded-full bg-[var(--bg-canvas)] border-2 border-[var(--border-accent)] group-hover:border-[var(--text-cyan-accent)] flex items-center justify-center transition-all shadow-[0_0_10px_-2px_rgba(99,102,241,0.45)] group-hover:shadow-[0_0_14px_rgba(6,182,212,0.55)]">
                  <Icon className="w-3.5 h-3.5 theme-text-accent group-hover:text-[var(--text-cyan-accent)] transition-colors" />
                </div>

                {/* Milestone Content Card */}
                <TiltGlowCard
                  maxTilt={2.5}
                  glowColor="cyan"
                  className="p-6 rounded-2xl theme-card-surface space-y-3 max-w-3xl"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold theme-accent-soft px-2.5 py-1 rounded border w-fit">
                      {milestone.year}
                    </span>
                    <span className="text-xs font-mono text-slate-600 dark:text-slate-400">
                      {milestone.organization}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors">
                    {milestone.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {milestone.description}
                  </p>

                  {/* Highlights / Badges (Unboxed metadata per Zero-Pill rule) */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800/60 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                    {milestone.badges.map((badge, bIdx) => (
                      <React.Fragment key={badge}>
                        {bIdx > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>}
                        <span className="hover:text-[var(--text-cyan-accent)] transition-colors">{badge}</span>
                      </React.Fragment>
                    ))}
                  </div>
                </TiltGlowCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
