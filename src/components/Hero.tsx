import React, { useState, useEffect, useRef, Suspense } from 'react';
import {
  ArrowRight,
  FileDown,
  Mail,
  UserCheck,
  MapPin,
  Clock,
  Github,
  Linkedin,
  Award,
  Presentation,
  Compass,
  Code2,
  Orbit,
  Image as ImageIcon,
  Megaphone,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { formatDeveloperLocalTime } from '../utils/localClock';
import { detectLowPowerDevice } from '../utils/lowPower';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const OmegaCoreCanvas = lazyWithRetry(
  () => import('./OmegaCoreCanvas').then((m) => ({ default: m.OmegaCoreCanvas })),
  'OmegaCoreCanvas'
);

interface HeroProps {
  onOpenResume: () => void;
  onOpenCommandCenter?: () => void;
  onOpenRecruiterView?: () => void;
  onOpenPresentation?: () => void;
  onOpenPortfolioMap?: () => void;
}

function CountUpStat({ value, label }: { value: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const match = value.match(/^(\d+)(.*)$/);
  const targetNum = match ? parseInt(match[1], 10) : null;
  const suffix = match ? match[2] : '';
  const [display, setDisplay] = useState<string>(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (targetNum === null || hasAnimated.current) return;
    if (typeof window === 'undefined') return;
    const prefersReduced =
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) ||
      detectLowPowerDevice();
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const runCountUp = () => {
      if (hasAnimated.current) return;
      hasAnimated.current = true;
      const start = performance.now();
      const duration = 800;
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * targetNum);
        setDisplay(`${current}${suffix}`);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          setDisplay(value);
        }
      };
      requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          runCountUp();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetNum, suffix, value]);

  return (
    <div ref={ref} className="px-4 py-4 sm:px-6 sm:py-5 text-center sm:text-left">
      <div
        className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums"
        style={{ fontFamily: 'var(--font-heading)' }}
      >
        {display}
      </div>
      <div className="mt-1 text-xs font-medium text-[var(--text-muted)]">
        {label}
      </div>
    </div>
  );
}

export const Hero: React.FC<HeroProps> = ({
  onOpenResume,
  onOpenRecruiterView,
  onOpenPresentation,
  onOpenPortfolioMap,
}) => {
  const { portfolio, effectiveDesignSettings, effectiveAnimationIntensity } = useCmsPortfolio();
  const profile = portfolio.profile;

  const roles = [
    profile.role || 'Aspiring Full Stack Developer',
    'AI Enthusiast',
    'Computer Science Undergrad',
    'Problem Solver & Builder',
  ];

  const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [heroVisualMode, setHeroVisualMode] = useState<'photo' | 'core'>('photo');
  const [lowPower, setLowPower] = useState(false);
  const [localTime, setLocalTime] = useState<string>(() =>
    formatDeveloperLocalTime(new Date(), 'Asia/Kolkata')
  );

  useEffect(() => {
    setLowPower(detectLowPowerDevice());
  }, []);

  const motionDisabled =
    lowPower ||
    effectiveAnimationIntensity === 'off' ||
    effectiveAnimationIntensity === 'minimal' ||
    effectiveDesignSettings.highContrastMode;

  useEffect(() => {
    setLocalTime(formatDeveloperLocalTime(new Date(), 'Asia/Kolkata'));
    const clockTimer = setInterval(() => {
      setLocalTime(formatDeveloperLocalTime(new Date(), 'Asia/Kolkata'));
    }, 60_000);
    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    setHeroImgError(false);
  }, [profile.heroImage]);

  useEffect(() => {
    if (motionDisabled) return;
    const timer = setInterval(() => {
      setCurrentRoleIndex((prev) => (prev + 1) % roles.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [roles.length, motionDisabled]);

  const showThreeCore =
    profile.heroShowThreeBg !== false &&
    effectiveDesignSettings.enableThreeBackground !== false &&
    !lowPower;

  const primaryFocusTech = 'TypeScript · React 19 · Node.js · Firebase';

  return (
    <section
      id="home"
      className="relative pt-24 pb-12 md:pt-28 md:pb-16 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 w-full">
        {/* Optional Owner CMS announcement strip */}
        {profile.announcementBanner?.enabled && profile.announcementBanner.text && (
          <div className="mb-8 px-4 py-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft-bg)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <Megaphone className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
              <span>{profile.announcementBanner.text}</span>
            </div>
            {profile.announcementBanner.linkText && profile.announcementBanner.linkUrl && (
              <a
                href={profile.announcementBanner.linkUrl}
                target={profile.announcementBanner.linkUrl.startsWith('http') ? '_blank' : undefined}
                rel={profile.announcementBanner.linkUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="text-[var(--text-accent)] hover:underline inline-flex items-center gap-1 font-semibold"
              >
                <span>{profile.announcementBanner.linkText}</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Main Split Grid matching original pre-redesign hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Eyebrow, Greeting + Gradient Name, Rotating Role, Bio, 4 CTAs, Socials + Utility Links */}
          <div className="lg:col-span-8 space-y-6">
            {/* Eyebrow Line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs font-mono">
              <span className="uppercase tracking-[0.14em] font-semibold text-[var(--text-cyan-accent)]">
                BUILD. INNOVATE. ENGINEER THE FUTURE.
              </span>
              <span aria-hidden="true" className="text-[var(--border-strong)]">·</span>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {profile.location}
              </span>
              {localTime && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-[var(--border-strong)]">·</span>
                  <span
                    data-testid="hero-local-clock"
                    className="hidden sm:inline-flex items-center gap-1 text-[var(--text-muted)] tabular-nums"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {localTime}
                  </span>
                </>
              )}
            </div>

            {/* Headline */}
            <div className="space-y-3">
              <h1
                data-testid="hero-headline"
                className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[var(--text-primary)]"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                Hi, I&apos;m{' '}
                <span className="theme-brand-gradient-text">{profile.name}.</span>
              </h1>

              {/* Rotating Role Subtitle */}
              <div className="flex items-center gap-2 text-lg sm:text-xl font-medium text-[var(--text-secondary)] min-h-[2rem]">
                <span className="font-mono text-[var(--text-cyan-accent)] font-bold" aria-hidden="true">
                  &gt;
                </span>
                <span
                  key={currentRoleIndex}
                  className="underline decoration-indigo-500/60 decoration-2 underline-offset-4 transition-opacity leading-snug"
                >
                  {roles[currentRoleIndex]}
                </span>
              </div>
            </div>

            {/* Bio */}
            <p className="text-base sm:text-[17px] leading-relaxed text-[var(--text-body)] max-w-2xl">
              {profile.bio}
            </p>

            {/* 4 CTA Buttons matching historical single-row layout */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#projects"
                className="theme-btn-primary px-4 sm:px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap min-h-[44px]"
              >
                <span>Explore My Work</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              {profile.resumeVisible !== false && (
                <button
                  type="button"
                  onClick={onOpenResume}
                  className="theme-btn-secondary px-3.5 sm:px-4 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  <span>Download Resume</span>
                </button>
              )}

              <a
                href="#contact"
                className="theme-btn-secondary px-3.5 sm:px-4 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap min-h-[44px]"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>Let&apos;s Connect</span>
              </a>

              {onOpenRecruiterView && (
                <button
                  type="button"
                  onClick={onOpenRecruiterView}
                  className="theme-btn-cyan px-3.5 sm:px-4 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  <UserCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Recruiter Quick View</span>
                </button>
              )}
            </div>

            {/* Social Links & Presentation / Knowledge Map Utility Row */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)]/70">
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--text-muted)]">
                {profile.github && (
                  <a
                    href={profile.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}
                {profile.linkedin && (
                  <a
                    href={profile.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {profile.googleSkills && (
                  <a
                    href={profile.googleSkills}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Google Skills</span>
                  </a>
                )}
                {profile.email && (
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                )}
              </div>

              {(onOpenPresentation || onOpenPortfolioMap) && (
                <div className="flex items-center gap-3 text-xs font-medium text-[var(--text-muted)]">
                  {onOpenPresentation && (
                    <button
                      type="button"
                      onClick={onOpenPresentation}
                      className="inline-flex items-center gap-1.5 hover:text-[var(--text-accent)] transition-colors cursor-pointer"
                    >
                      <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Deck</span>
                    </button>
                  )}
                  {onOpenPresentation && onOpenPortfolioMap && (
                    <span aria-hidden="true" className="text-[var(--border-strong)]">·</span>
                  )}
                  {onOpenPortfolioMap && (
                    <button
                      type="button"
                      onClick={onOpenPortfolioMap}
                      className="inline-flex items-center gap-1.5 hover:text-[var(--text-cyan-accent)] transition-colors cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Knowledge Map</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Original Natural Full-Color Rounded Portrait / 3D Core Card */}
          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="hero-visual-shell relative w-full max-w-[360px] lg:max-w-[390px]">
              <div className="hero-visual-card relative rounded-2xl overflow-hidden aspect-[4/5] w-full bg-[var(--bg-card)]">
                {heroVisualMode === 'core' && showThreeCore ? (
                  <Suspense
                    fallback={
                      <div className="w-full h-full bg-[var(--bg-card)] flex items-center justify-center font-mono text-xs text-[var(--text-muted)]">
                        Initializing 3D Core...
                      </div>
                    }
                  >
                    <OmegaCoreCanvas />
                  </Suspense>
                ) : profile.heroImage && !heroImgError ? (
                  <img
                    src={profile.heroImage}
                    alt={`Portrait of ${profile.name}, ${profile.role}`}
                    width={390}
                    height={488}
                    fetchPriority="high"
                    decoding="async"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full bg-[var(--bg-card)] flex flex-col items-center justify-center p-6 text-center">
                    <span
                      className="text-5xl font-extrabold theme-brand-gradient-text"
                      style={{ fontFamily: 'var(--font-heading)' }}
                    >
                      SB
                    </span>
                    <span className="mt-2 text-sm text-[var(--text-muted)]">{profile.name}</span>
                  </div>
                )}

                {/* Top-right Photo / 3D Core Segmented Toggle Pill */}
                {showThreeCore && profile.heroImage && !heroImgError && (
                  <div
                    role="group"
                    aria-label="Hero visual mode"
                    className={`absolute top-3.5 right-3.5 z-20 inline-flex items-center p-0.5 rounded-full border border-[var(--border-subtle)] shadow-sm text-[11px] font-medium ${
                      heroVisualMode === 'core'
                        ? 'bg-[var(--bg-canvas)]/95'
                        : 'bg-[var(--bg-canvas)]/85 backdrop-blur-md'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid="hero-mode-core"
                      aria-pressed={heroVisualMode === 'core'}
                      onClick={() => setHeroVisualMode('core')}
                      className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        heroVisualMode === 'core'
                          ? 'bg-indigo-600 text-white font-semibold'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Orbit className="w-3 h-3" aria-hidden="true" />
                      <span>3D Core</span>
                    </button>
                    <button
                      type="button"
                      data-testid="hero-mode-photo"
                      aria-pressed={heroVisualMode === 'photo'}
                      onClick={() => setHeroVisualMode('photo')}
                      className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        heroVisualMode === 'photo'
                          ? 'bg-indigo-600 text-white font-semibold'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" aria-hidden="true" />
                      <span>Photo</span>
                    </button>
                  </div>
                )}

                {/* Bottom Frosted Glass Engineering Focus Caption */}
                <div
                  className={`absolute bottom-3 left-3 right-3 z-10 px-4 py-3 rounded-xl border border-white/15 text-white shadow-lg ${
                    heroVisualMode === 'core'
                      ? 'bg-slate-950/92'
                      : 'bg-slate-950/75 dark:bg-slate-950/80 backdrop-blur-md'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                      <Code2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                      <span>Engineering Focus</span>
                    </span>
                    <span className="font-semibold text-cyan-400">
                      {heroVisualMode === 'core' ? 'Interactive 3D' : 'Full Stack & AI'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] font-mono text-slate-300 truncate">
                    {primaryFocusTech}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 4-Stat Rounded Glass Card matching before-desktop-home.png */}
        {profile.stats && profile.stats.length > 0 && (
          <div
            data-testid="hero-stats-strip"
            className="mt-12 theme-card-surface rounded-2xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]/70"
          >
            {profile.stats.map((stat, idx) => (
              <CountUpStat key={idx} value={stat.value} label={stat.label} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
