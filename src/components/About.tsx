import React, { useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Terminal, Brain, Compass, Cpu, CheckCircle2, FileDown, ExternalLink } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { ReadingTimeBadge } from './ReadingTimeBadge';
import { TiltGlowCard } from './ui/TiltGlowCard';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ABOUT_PILLARS = [
  {
    icon: Terminal,
    title: 'Full Stack Engineering',
    description: 'Building end-to-end web architectures, connecting reactive interfaces with RESTful server backends, database layers, and authentication systems.'
  },
  {
    icon: Brain,
    title: 'AI Exploration & Tools',
    description: 'Investigating practical applications of generative AI, prompt engineering, and intelligent recommendations to build smart career and workflow tools.'
  },
  {
    icon: Cpu,
    title: 'Foundations & Problem Solving',
    description: 'Strengthening knowledge in Data Structures, Algorithms, Operating Systems, and clean software engineering principles through regular practice.'
  },
  {
    icon: Compass,
    title: 'Leadership & Community',
    description: 'Google Student Ambassador 2026 (India), MyGov India Campus Ambassador, and participant at Hacktoberfest 2026 Hack Day.'
  }
];

export const About: React.FC = () => {
  const { portfolio, effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();
  const pillars = ABOUT_PILLARS;
  const aboutDetailed = portfolio.profile.aboutDetailed;
  const highlights = portfolio.profile.aboutHighlights;
  const sectionRef = useRef<HTMLElement>(null);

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

      gsap.from('[data-about-pillar]', {
        y: 20,
        opacity: 0.01,
        duration: 0.56,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '[data-about-pillars]',
          start: 'top 84%',
          once: true,
        },
      });
    },
    {
      scope: sectionRef,
      dependencies: [
        effectiveAnimationIntensity,
        effectiveDesignSettings.highContrastMode,
        effectiveDesignSettings.effectiveEnableScrollEffects,
      ],
    }
  );

  const aboutCorpus = useMemo(() => [
    ...aboutDetailed,
    ...highlights,
    ...ABOUT_PILLARS.map((p) => `${p.title}. ${p.description}`)
  ], [aboutDetailed, highlights]);

  return (
    <section ref={sectionRef} id="about" className="py-24 border-t border-slate-200 dark:border-slate-800/60 relative">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="max-w-3xl mb-16 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-mono uppercase tracking-widest theme-text-accent font-semibold">
              About Me
            </span>
            <ReadingTimeBadge content={aboutCorpus} defaultWpm={200} />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Driven by curiosity, focused on building practical software.
          </h2>
        </div>

        {/* 2-Column Story & Pillars Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Narrative & Highlights (col-span-6) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              {aboutDetailed.map((paragraph, idx) => (
                <p key={idx} className="text-pretty">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Quick Key Takeaways */}
            <div className="pt-4 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
                Core Profile Highlights
              </h3>
              <ul className="space-y-2.5">
                {highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 theme-text-secondary-accent shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {portfolio.profile.resumeVisible !== false && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800/70 flex flex-wrap items-center gap-2.5">
                <a
                  href={portfolio.profile.resumeUrl || '/Shubham_Bansal_Resume.pdf'}
                  download={portfolio.profile.resumeFilename || 'Shubham_Bansal_Resume.pdf'}
                  data-testid="about-download-cv"
                  aria-label="Download CV as PDF"
                  className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download CV</span>
                </a>
                <a
                  href={portfolio.profile.resumeUrl || '/Shubham_Bansal_Resume.pdf'}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="about-view-cv"
                  aria-label="View CV PDF in a new tab"
                  className="theme-btn-secondary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>View CV</span>
                </a>
              </div>
            )}
          </div>

          {/* Right Column: 4 Strategic Focus Pillars (col-span-6) */}
          <div data-about-pillars className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div key={idx} data-about-pillar className="h-full">
                  <TiltGlowCard
                    maxTilt={3.0}
                    glowColor={idx % 2 === 0 ? 'accent' : 'cyan'}
                    className="h-full p-6 rounded-xl theme-card-surface flex flex-col justify-between"
                  >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-lg border theme-accent-soft flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {pillar.title}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                  </TiltGlowCard>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
