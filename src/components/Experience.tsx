import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useCmsPortfolio } from '../context/CmsContext';
import { CheckCircle2, ChevronRight, Building2, ExternalLink } from 'lucide-react';
import { TiltGlowCard } from './ui/TiltGlowCard';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const Experience: React.FC = () => {
  const { portfolio, effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();
  const experiences = portfolio.experiences;
  const [activeExpId, setActiveExpId] = useState<string>(() => experiences[0]?.id || '');
  const sectionRef = useRef<HTMLElement>(null);
  const expRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (experiences.length > 0 && !experiences.some((e) => e.id === activeExpId)) {
      setActiveExpId(experiences[0].id);
    }
  }, [experiences, activeExpId]);

  useGSAP(
    () => {
      if (typeof window === 'undefined' || !sectionRef.current || experiences.length === 0) return;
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

      if (expRailRef.current) {
        gsap.fromTo(
          expRailRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '[data-exp-list]',
              start: 'top 80%',
              end: 'bottom 58%',
              scrub: 0.4,
            },
          }
        );
      }

      gsap.from('[data-exp-item]', {
        y: 16,
        opacity: 0.01,
        duration: 0.5,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-exp-list]',
          start: 'top 84%',
          once: true,
        },
      });
    },
    {
      scope: sectionRef,
      dependencies: [
        experiences.length,
        effectiveAnimationIntensity,
        effectiveDesignSettings.highContrastMode,
        effectiveDesignSettings.effectiveEnableScrollEffects,
      ],
    }
  );

  if (experiences.length === 0) return null;

  const activeExp = experiences.find((e) => e.id === activeExpId) || experiences[0];

  return (
    <section ref={sectionRef} id="experience" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-2xl mb-16 space-y-3">
          <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
            Work History & Leadership
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Internships & Professional Experience
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            Real-world software engineering internships, collaborative development sprints, and campus outreach leadership.
          </p>
        </div>

        {/* Desktop Interactive Layout: Left Organizations List, Right Detailed Dossier */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Organizations Column (col-span-4) with scrubbed scroll rail */}
          <div data-exp-list className="relative lg:col-span-4 space-y-2.5 pl-3.5 border-l border-slate-200 dark:border-slate-800">
            <div
              ref={expRailRef}
              data-testid="experience-scroll-rail"
              aria-hidden="true"
              className="nexus-scroll-rail-fill pointer-events-none absolute -left-[1px] top-0 bottom-0 w-[2px] rounded-full shadow-[0_0_8px_rgba(99,102,241,0.45)]"
              style={{ transform: 'scaleY(0)' }}
            />
            {(['Internship', 'Ambassadorship'] as const).map((groupType) => {
              const items = experiences.filter((e) => e.type === groupType);
              if (items.length === 0) return null;
              const groupLabel =
                groupType === 'Internship'
                  ? 'Work Experience'
                  : 'Leadership & Positions of Responsibility';
              return (
                <div key={groupType} className="space-y-2.5 pt-2 first:pt-0">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold px-1">
                    {groupLabel}
                  </div>
                  {items.map((exp) => {
                    const isSelected = exp.id === activeExpId;
                    return (
                      <button
                        key={exp.id}
                        data-exp-item
                        data-cursor-label="VIEW"
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setActiveExpId(exp.id)}
                        className={`w-full text-left p-4 rounded-xl transition-all duration-200 border flex items-center justify-between group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${
                          isSelected
                            ? 'bg-[var(--bg-card-elevated)] border-[var(--border-accent)] shadow-md'
                            : 'bg-white/70 dark:bg-slate-900/40 border-slate-300 dark:border-slate-800 hover:bg-[var(--bg-card-elevated)] hover:border-slate-400 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors">
                              {exp.organization}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300">
                            {exp.role}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 pt-0.5">
                            <span>{exp.period}</span>
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isSelected ? 'theme-text-accent translate-x-1' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {experiences.filter((e) => e.type !== 'Internship' && e.type !== 'Ambassadorship').map((exp) => {
              const isSelected = exp.id === activeExpId;
              return (
                <button
                  key={exp.id}
                  data-exp-item
                  data-cursor-label="VIEW"
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveExpId(exp.id)}
                  className={`w-full text-left p-4 rounded-xl transition-all duration-200 border flex items-center justify-between group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${
                    isSelected
                      ? 'bg-[var(--bg-card-elevated)] border-[var(--border-accent)] shadow-md'
                      : 'bg-white/70 dark:bg-slate-900/40 border-slate-300 dark:border-slate-800 hover:bg-[var(--bg-card-elevated)] hover:border-slate-400 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[var(--text-accent)] transition-colors">
                        {exp.organization}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {exp.role}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400 pt-0.5">
                      <span>{exp.period}</span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isSelected ? 'theme-text-accent translate-x-1' : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Experience Detail View (col-span-8) */}
          <TiltGlowCard
            maxTilt={2.0}
            glowColor="emerald"
            className="lg:col-span-8 p-6 sm:p-8 rounded-2xl theme-card-surface space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/80">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-5 h-5 theme-text-accent" />
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {activeExp.organization}
                  </h3>
                </div>
                <p className="text-sm font-medium theme-text-accent">
                  {activeExp.role}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)] shrink-0"
                />
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">Verified Status:</span>
                <span>{activeExp.verifiedStatus}</span>
              </div>
            </div>

            {/* Overview */}
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activeExp.description}
            </p>

            {/* Key Responsibilities */}
            <div className="space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-slate-900 dark:text-slate-400 font-semibold">
                Key Responsibilities & Deliverables
              </h4>
              <ul className="space-y-2.5">
                {activeExp.responsibilities.map((resp, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 theme-text-secondary-accent shrink-0 mt-0.5" />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Technologies Used (Unboxed text with separators per Zero-Pill rule) */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
              <span className="text-xs font-mono text-slate-600 dark:text-slate-400 uppercase tracking-wider font-medium">
                Technologies & Tools Applied:
              </span>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                {activeExp.technologies.map((tech, idx) => (
                  <React.Fragment key={tech}>
                    {idx > 0 && <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>}
                    <span className="hover:text-[var(--text-accent)] transition-colors">{tech}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {activeExp.supportingUrls && activeExp.supportingUrls.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
                {activeExp.supportingUrls.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs font-medium theme-text-accent hover:underline"
                  >
                    <span>{link.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </TiltGlowCard>
        </div>
      </div>
    </section>
  );
};
