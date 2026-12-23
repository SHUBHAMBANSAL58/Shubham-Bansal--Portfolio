import React, { useState, useEffect, useRef, Suspense } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  FileDown,
  Mail,
  Github,
  Linkedin,
  Award,
  Code2,
  MapPin,
  UserCheck,
  Megaphone,
  Globe,
  Twitter,
  Youtube,
  Link2,
  Search,
  Presentation,
  Network,
  Orbit,
  Image as ImageIcon,
  Clock,
  ChevronDown,
} from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import type { HeroCtaButton, SocialPlatform } from '../types/cms';
import { DimensionalCard, StatCard } from './ui/DesignPrimitives';
import { MagneticButton } from './MagneticButton';
import { formatDeveloperLocalTime } from '../utils/localClock';
import { lazyWithRetry } from '../utils/lazyWithRetry';

gsap.registerPlugin(useGSAP);

const ThreeCanvas = lazyWithRetry(
  () => import('./ThreeCanvas').then((m) => ({ default: m.ThreeCanvas })),
  'ThreeCanvas'
);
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

function HeroSocialIcon({ platform }: { platform: SocialPlatform }) {
  switch (platform) {
    case 'github':
      return <Github className="w-4 h-4" />;
    case 'linkedin':
      return <Linkedin className="w-4 h-4" />;
    case 'google_skills':
      return <Award className="w-4 h-4" />;
    case 'email':
      return <Mail className="w-4 h-4" />;
    case 'twitter':
      return <Twitter className="w-4 h-4" />;
    case 'youtube':
      return <Youtube className="w-4 h-4" />;
    case 'website':
      return <Globe className="w-4 h-4" />;
    default:
      return <Link2 className="w-4 h-4" />;
  }
}

function ctaClassForVariant(variant: HeroCtaButton['variant']): string {
  switch (variant) {
    case 'primary':
      return 'theme-btn-primary justify-center px-3.5 xl:px-4 py-2.5 text-[13px] xl:text-sm font-semibold rounded-lg gap-1.5 whitespace-nowrap hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)]';
    case 'secondary':
      return 'theme-btn-secondary justify-center px-3 xl:px-3.5 py-2.5 text-[13px] xl:text-sm font-semibold rounded-lg gap-1.5 whitespace-nowrap hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] cursor-pointer';
    case 'cyan':
      return 'theme-btn-cyan justify-center px-3 xl:px-3.5 py-2.5 text-xs xl:text-[13px] font-semibold rounded-lg gap-1.5 whitespace-nowrap hover:-translate-y-0.5 active:translate-y-0 cursor-pointer';
    default:
      return 'theme-btn-ghost justify-center px-3 xl:px-3.5 py-2.5 text-[13px] xl:text-sm font-semibold rounded-lg gap-1.5 whitespace-nowrap hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)]';
  }
}

export const Hero: React.FC<HeroProps> = ({
  onOpenResume,
  onOpenCommandCenter,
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

  const heroScopeRef = useRef<HTMLElement>(null);
  const [currentRoleIndex, setCurrentRoleIndex] = useState(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [heroVisualMode, setHeroVisualMode] = useState<'core' | 'photo'>('photo');
  const [deferReady, setDeferReady] = useState(false);
  const [localTime, setLocalTime] = useState<string>(() =>
    formatDeveloperLocalTime(new Date(), 'Asia/Kolkata')
  );

  // Coordinated GSAP hero entrance timeline (auto-reverted cleanly on unmount/Strict Mode)
  useGSAP(
    () => {
      if (typeof window === 'undefined') return;
      const prefersReduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      if (
        prefersReduced ||
        effectiveAnimationIntensity === 'off' ||
        effectiveAnimationIntensity === 'minimal' ||
        effectiveDesignSettings.highContrastMode
      ) {
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('[data-hero-stagger]', {
        y: 18,
        opacity: 0.01,
        duration: 0.62,
        stagger: 0.075,
        clearProps: 'transform,opacity',
      }).from(
        '[data-hero-visual]',
        {
          scale: 0.965,
          y: 16,
          opacity: 0.01,
          duration: 0.72,
          clearProps: 'transform,opacity',
        },
        '-=0.45'
      );
    },
    { scope: heroScopeRef, dependencies: [] }
  );

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setDeferReady(true), { timeout: 600 });
      return () => {
        if (typeof win.cancelIdleCallback === 'function') win.cancelIdleCallback(id);
      };
    }
    const timer = window.setTimeout(() => setDeferReady(true), 180);
    return () => window.clearTimeout(timer);
  }, []);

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
    if (effectiveAnimationIntensity === 'off') return;
    const intervalMs = effectiveAnimationIntensity === 'minimal' ? 5000 : 2800;
    const timer = setInterval(() => {
      setCurrentRoleIndex((prev) => (prev + 1) % roles.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [roles.length, effectiveAnimationIntensity]);

  const showThreeBg =
    profile.heroShowThreeBg !== false && effectiveDesignSettings.enableThreeBackground !== false;

  const ctas: HeroCtaButton[] =
    profile.heroCtas && profile.heroCtas.length > 0
      ? profile.heroCtas.filter((c) => c.visible)
      : [
          {
            id: 'cta_work',
            label: 'Explore My Work',
            href: '#projects',
            actionType: 'scroll',
            variant: 'primary',
            visible: true,
          },
          {
            id: 'cta_resume',
            label: 'Download Resume',
            href: '#resume',
            actionType: 'resume',
            variant: 'secondary',
            visible: profile.resumeVisible !== false,
          },
          {
            id: 'cta_connect',
            label: "Let's Connect",
            href: '#contact',
            actionType: 'scroll',
            variant: 'ghost',
            visible: true,
          },
          {
            id: 'cta_recruiter',
            label: 'Recruiter Quick View',
            href: '#recruiter',
            actionType: 'recruiter',
            variant: 'cyan',
            visible: Boolean(onOpenRecruiterView),
          },
        ];

  const socialItems =
    profile.socialLinks && profile.socialLinks.length > 0
      ? [...profile.socialLinks].filter((s) => s.visible).sort((a, b) => a.displayOrder - b.displayOrder)
      : [
          { id: 'gh', label: 'GitHub', platform: 'github' as SocialPlatform, url: profile.github, visible: true, displayOrder: 1 },
          { id: 'li', label: 'LinkedIn', platform: 'linkedin' as SocialPlatform, url: profile.linkedin, visible: true, displayOrder: 2 },
          { id: 'gs', label: 'Google Skills', platform: 'google_skills' as SocialPlatform, url: profile.googleSkills, visible: true, displayOrder: 3 },
          { id: 'em', label: 'Email', platform: 'email' as SocialPlatform, url: `mailto:${profile.email}`, visible: true, displayOrder: 4 },
        ];

  const focusStack =
    profile.heroFocusStack && profile.heroFocusStack.length > 0
      ? profile.heroFocusStack
      : ['TypeScript', 'React 19', 'Node.js', 'Firebase'];

  return (
    <section
      ref={heroScopeRef}
      id="home"
      className="relative pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden min-h-[88vh] flex flex-col justify-center"
    >
      {/* Defer ambient ThreeCanvas until after initial paint so headline & portrait render immediately */}
      {deferReady && showThreeBg && heroVisualMode === 'photo' && (
        <Suspense fallback={null}>
          <ThreeCanvas />
        </Suspense>
      )}

      <div className="max-w-7xl mx-auto px-6 relative z-10 w-full">
        {/* Optional Top Announcement Banner managed by Owner CMS */}
        {profile.announcementBanner?.enabled && profile.announcementBanner.text && (
          <div className="mb-8 px-4 py-2.5 rounded-xl theme-accent-soft border flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <Megaphone className="w-4 h-4 theme-text-accent shrink-0" />
              <span>{profile.announcementBanner.text}</span>
            </div>
            {profile.announcementBanner.linkText && profile.announcementBanner.linkUrl && (
              <a
                href={profile.announcementBanner.linkUrl}
                target={profile.announcementBanner.linkUrl.startsWith('http') ? '_blank' : undefined}
                rel={profile.announcementBanner.linkUrl.startsWith('http') ? 'noreferrer' : undefined}
                className="font-mono font-semibold theme-text-secondary-accent hover:underline inline-flex items-center gap-1"
              >
                <span>{profile.announcementBanner.linkText}</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Split Grid: Left = Typographic hierarchy, Right = Visual showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Typographic Content (col-span-7) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Tagline & Location Line */}
            <div data-hero-stagger className="flex flex-wrap items-center gap-2 text-[11px] font-mono tracking-wide text-slate-600 dark:text-slate-400">
              <span className="theme-text-secondary-accent font-semibold uppercase tracking-wider">
                {profile.tagline}
              </span>
              <span aria-hidden="true" className="hidden sm:inline opacity-40">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                <MapPin className="w-3 h-3 theme-text-accent" aria-hidden="true" />
                {profile.location}
              </span>
              {localTime && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline opacity-40">·</span>
                  <span
                    data-testid="hero-local-clock"
                    className="inline-flex items-center gap-1 tabular-nums"
                    title="Local time in Ghaziabad, India (IST)"
                  >
                    <Clock className="w-3 h-3 theme-text-secondary-accent" aria-hidden="true" />
                    {localTime}
                  </span>
                </>
              )}
            </div>

            {/* Main Heading */}
            <div data-hero-stagger className="space-y-2.5">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-[-0.03em] text-slate-900 dark:text-white leading-[1.08]">
                {profile.heroHeadlinePrefix || "Hi, I'm"}{' '}
                <span className="nexus-chrome-text nexus-chrome-animate">
                  {profile.name}
                </span>
                .
              </h1>

              {/* Dynamic Animated Role */}
              <div className="min-h-[1.85rem] sm:min-h-[2.1rem] flex items-center">
                <p className="text-lg sm:text-xl font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <span className="theme-text-accent font-mono text-base">{'>'}</span>
                  <span
                    key={currentRoleIndex}
                    className="nexus-role-swap text-slate-800 dark:text-slate-100 border-b pb-0.5"
                    style={{ borderColor: 'var(--border-accent)' }}
                  >
                    {roles[currentRoleIndex]}
                  </span>
                </p>
              </div>
            </div>

            {/* Intro Copy */}
            <p data-hero-stagger className="text-[15px] sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl text-pretty font-normal">
              {profile.bio}
            </p>

            {/* Primary CTA Buttons */}
            <div data-hero-stagger className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-2">
              {ctas.map((cta) => {
                if (cta.actionType === 'resume') {
                  if (profile.resumeVisible === false) return null;
                  return (
                    <button
                      key={cta.id}
                      type="button"
                      onClick={onOpenResume}
                      className={ctaClassForVariant(cta.variant)}
                    >
                      <FileDown className="w-4 h-4 theme-text-accent" aria-hidden="true" />
                      <span>{cta.label}</span>
                    </button>
                  );
                }
                if (cta.actionType === 'recruiter') {
                  if (!onOpenRecruiterView) return null;
                  return (
                    <button
                      key={cta.id}
                      type="button"
                      onClick={onOpenRecruiterView}
                      className={ctaClassForVariant(cta.variant)}
                    >
                      <UserCheck className="w-4 h-4 theme-text-secondary-accent" />
                      <span>{cta.label}</span>
                    </button>
                  );
                }
                if (cta.actionType === 'command') {
                  if (!onOpenCommandCenter) return null;
                  return (
                    <button
                      key={cta.id}
                      type="button"
                      onClick={onOpenCommandCenter}
                      className={ctaClassForVariant(cta.variant)}
                    >
                      <Search className="w-4 h-4" />
                      <span>{cta.label}</span>
                    </button>
                  );
                }
                const isExt = cta.actionType === 'external' || cta.href.startsWith('http');
                const anchor = (
                  <a
                    key={cta.id}
                    href={cta.href}
                    target={isExt ? '_blank' : undefined}
                    rel={isExt ? 'noreferrer' : undefined}
                    className={ctaClassForVariant(cta.variant)}
                  >
                    {cta.href === '#contact' ? (
                      <Mail className="w-4 h-4 theme-text-secondary-accent" aria-hidden="true" />
                    ) : null}
                    <span>{cta.label}</span>
                    {cta.variant === 'primary' ? (
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    ) : null}
                  </a>
                );
                return cta.variant === 'primary' ? (
                  <MagneticButton key={cta.id} strength={0.18}>
                    {anchor}
                  </MagneticButton>
                ) : (
                  anchor
                );
              })}
            </div>

            {/* Consolidated Social & Interactive Views Hairline Row */}
            {(socialItems.length > 0 || onOpenPresentation || onOpenPortfolioMap) && (
              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-y-2.5 gap-x-5 text-xs text-slate-600 dark:text-slate-400">
                {socialItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3">
                    {socialItems.map((soc, idx) => {
                      const isMail = soc.platform === 'email' || soc.url.startsWith('mailto:');
                      return (
                        <React.Fragment key={soc.id}>
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                          )}
                          <a
                            href={soc.url}
                            target={isMail ? undefined : '_blank'}
                            rel={isMail ? undefined : 'noreferrer'}
                            className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 hover:text-[var(--text-accent)] transition-colors"
                            aria-label={`${soc.label} profile of ${profile.name}`}
                          >
                            <HeroSocialIcon platform={soc.platform} />
                            <span className="hidden sm:inline">{soc.label}</span>
                          </a>
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}

                {(onOpenPresentation || onOpenPortfolioMap) && (
                  <div className="flex flex-wrap items-center gap-3 font-mono">
                    {onOpenPresentation && (
                      <button
                        type="button"
                        data-testid="hero-open-presentation"
                        onClick={onOpenPresentation}
                        className="inline-flex items-center gap-1.5 font-medium theme-text-accent hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Deck</span>
                      </button>
                    )}
                    {onOpenPresentation && onOpenPortfolioMap && (
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                    )}
                    {onOpenPortfolioMap && (
                      <button
                        type="button"
                        data-testid="hero-open-map"
                        onClick={onOpenPortfolioMap}
                        className="inline-flex items-center gap-1.5 font-medium theme-text-secondary-accent hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <Network className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Knowledge Map</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Interactive 3D Centerpiece — THE OMEGA CORE (col-span-5) */}
          <div data-hero-visual className="lg:col-span-5 flex justify-center lg:justify-end">
            <DimensionalCard
              spotlight={effectiveDesignSettings.effectiveEnableCursorLighting}
              interactive={false}
              className="relative w-full max-w-[460px] aspect-square rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xl shadow-black/15 dark:shadow-black/50 group"
            >
              {heroVisualMode === 'core' && showThreeBg ? (
                <Suspense
                  fallback={
                    <div className="w-full h-full bg-[radial-gradient(circle_at_50%_42%,var(--glow-orb-1),var(--bg-card-elevated)_100%)] flex items-center justify-center">
                      <span className="text-xs font-mono theme-text-accent">Loading 3D Core...</span>
                    </div>
                  }
                >
                  <OmegaCoreCanvas />
                </Suspense>
              ) : profile.heroImage && !heroImgError ? (
                <img
                  src={profile.heroImage}
                  alt={`Portrait of ${profile.name}, ${profile.role}`}
                  decoding="async"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover object-top group-hover:scale-[1.02] transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full bg-[radial-gradient(circle_at_25%_20%,var(--glow-orb-1),var(--bg-card-elevated)_65%)] flex flex-col items-center justify-center p-8 text-center">
                  <Code2 className="w-12 h-12 theme-text-accent mb-3" />
                  <p className="text-sm font-mono font-semibold text-slate-200">
                    Full Stack &amp; AI Engineering
                  </p>
                </div>
              )}

              {/* Subtle 3D Core / Photo Mode Switcher (preserves owner heroImage) */}
              {showThreeBg && profile.heroImage && !heroImgError && (
                <div
                  role="group"
                  aria-label="Hero showcase visual mode"
                  className="absolute top-3 right-3 z-20 inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-elevated)]/95 backdrop-blur-md text-[11px] font-mono shadow-xs"
                >
                  <button
                    type="button"
                    data-testid="hero-mode-core"
                    aria-pressed={heroVisualMode === 'core'}
                    onClick={() => setHeroVisualMode('core')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      heroVisualMode === 'core'
                        ? 'theme-btn-primary font-semibold'
                        : 'text-[var(--text-body)] hover:text-[var(--text-primary)]'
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
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition-colors cursor-pointer ${
                      heroVisualMode === 'photo'
                        ? 'theme-btn-primary font-semibold'
                        : 'text-[var(--text-body)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <ImageIcon className="w-3 h-3" aria-hidden="true" />
                    <span>Photo</span>
                  </button>
                </div>
              )}

              {/* Measured contrast scrim (adapts seamlessly to active theme canvas) */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    heroVisualMode === 'core' && showThreeBg
                      ? 'linear-gradient(to top, var(--bg-canvas), transparent 42%)'
                      : 'linear-gradient(to top, rgba(2, 6, 23, 0.72), rgba(2, 6, 23, 0.08) 46%, transparent 72%)',
                }}
              />

              {/* Bottom Card Overlay with Verified Highlights */}
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl theme-card-surface backdrop-blur-md z-10">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-4 h-4 theme-text-accent" />
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      {profile.heroFocusLabel || 'Engineering Focus'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono theme-text-secondary-accent font-semibold">
                    {heroVisualMode === 'core' && showThreeBg
                      ? 'Move to orbit · Click to pulse'
                      : profile.heroFocusBadge || 'Full Stack & AI'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-body)] font-mono font-medium">
                  {focusStack.map((item, idx) => (
                    <React.Fragment key={item}>
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{item}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </DimensionalCard>
          </div>
        </div>

        {/* Full-width Stats Strip Below Split */}
        <DimensionalCard
          spotlight={effectiveDesignSettings.effectiveEnableCursorLighting}
          interactive={false}
          className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 p-5 rounded-2xl"
        >
          {profile.stats.map((stat, idx) => (
            <StatCard key={idx} value={stat.value} label={stat.label} />
          ))}
        </DimensionalCard>

        {/* Subtle Accessible Scroll-to-Explore Cue */}
        <div className="mt-8 flex justify-center">
          <a
            href="#about"
            data-testid="hero-scroll-cue"
            aria-label="Scroll to About section"
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 hover:text-[var(--text-accent)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] rounded-md px-2 py-1"
          >
            <span>Scroll to explore</span>
            <ChevronDown className="w-3.5 h-3.5 animate-bounce motion-reduce:animate-none" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
};
