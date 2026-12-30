import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, FileDown, ExternalLink, Search, Sparkles, UserCheck, Sun, Moon, SlidersHorizontal, RotateCcw, Eye, Volume2, VolumeX, Compass, BookmarkCheck } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';
import { THEME_VARIANTS } from '../utils/theme';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';
import { useSavedProjects } from '../utils/savedProjects';
import {
  AUDIO_PREF_CHANGED_EVENT,
  isSoundEnabled,
  playProjectCardClickSound,
  setSoundEnabled,
} from '../utils/soundEffects';
import {
  COMPANION_PREF_CHANGED_EVENT,
  getInitialCompanionEnabled,
  saveCompanionEnabled,
} from '../utils/nexusCompanionEngine';
import { APEX_ENVIRONMENT_PRESETS } from '../utils/sceneDirector';
import type {
  VisitorDensityOverride,
  VisitorMotionOverride,
} from '../utils/visitorPreferences';
import {
  detectRenderingCapabilities,
  EXPERIENCE_MODE_PRESETS,
  matchesExperiencePreset,
  type RenderingCapabilities,
} from '../utils/renderingCapabilities';

interface NavbarProps {
  onOpenResume: () => void;
  onOpenCommandCenter: () => void;
  onOpenRecruiterView: () => void;
  onOpenAIAssistant: () => void;
  onNavigate?: (path: string) => void;
}

const ANCHOR_VISIBILITY_MAP: Record<string, keyof ReturnType<typeof useCmsPortfolio>['portfolio']['profile']['visibleSections']> = {
  '#about': 'about',
  '#skills': 'skills',
  '#experience': 'experience',
  '#projects': 'projects',
  '#journey': 'journey',
  '#achievements': 'achievements',
  '#certificates': 'certifications',
  '#education': 'education',
  '#activity': 'activity',
  '#github': 'github',
  '#contact': 'contact',
};

const MOTION_OPTIONS: { value: VisitorMotionOverride; label: string }[] = [
  { value: 'inherit', label: 'Auto' },
  { value: 'full', label: 'Full' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'off', label: 'Off' },
];

const DENSITY_OPTIONS: { value: VisitorDensityOverride; label: string }[] = [
  { value: 'inherit', label: 'Default' },
  { value: 'compact', label: 'Compact' },
  { value: 'normal', label: 'Normal' },
  { value: 'spacious', label: 'Spacious' },
];

const ENVIRONMENT_PRESET_OPTIONS = [
  {
    id: 'inherit',
    label: 'Auto (CMS Default)',
    description: 'Use the background environment configured in the Owner CMS.',
    backgroundMode: 'inherit' as const,
  },
  ...APEX_ENVIRONMENT_PRESETS,
];

export const Navbar: React.FC<NavbarProps> = ({
  onOpenResume,
  onOpenCommandCenter,
  onOpenRecruiterView,
  onOpenAIAssistant,
  onNavigate,
}) => {
  const {
    portfolio,
    visitorPreferences,
    updateVisitorPreferences,
    resetVisitorPreferences,
    effectiveAnimationIntensity,
    effectiveDesignSettings,
  } = useCmsPortfolio();
  const profile = portfolio.profile;
  const vis = profile.visibleSections;

  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [companionEnabled, setCompanionEnabledState] = useState<boolean>(() => getInitialCompanionEnabled());
  const [renderCaps, setRenderCaps] = useState<RenderingCapabilities | null>(null);
  const { setTheme, isDark, themeVariant, setThemeVariant } = useTheme();
  const { savedIds } = useSavedProjects();
  const appearanceRef = useRef<HTMLDivElement>(null);

  const handleOpenShortlist = () => {
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/p/') && onNavigate) {
      onNavigate('/#projects');
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
      }, 160);
      return;
    }
    window.dispatchEvent(new CustomEvent('nexus:open-shortlist'));
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const syncSound = () => setSoundEnabledState(isSoundEnabled());
    const syncCompanion = () => setCompanionEnabledState(getInitialCompanionEnabled());
    window.addEventListener(AUDIO_PREF_CHANGED_EVENT, syncSound);
    window.addEventListener(COMPANION_PREF_CHANGED_EVENT, syncCompanion);
    return () => {
      window.removeEventListener(AUDIO_PREF_CHANGED_EVENT, syncSound);
      window.removeEventListener(COMPANION_PREF_CHANGED_EVENT, syncCompanion);
    };
  }, []);

  useEffect(() => {
    if (appearanceOpen && !renderCaps) {
      setRenderCaps(detectRenderingCapabilities());
    }
  }, [appearanceOpen, renderCaps]);

  const hasVisitorOverride =
    visitorPreferences.motionOverride !== 'inherit' ||
    visitorPreferences.densityOverride !== 'inherit' ||
    visitorPreferences.backgroundOverride !== 'inherit' ||
    Boolean(visitorPreferences.environmentPresetId) ||
    visitorPreferences.highContrastMode;

  useEffect(() => {
    const sections = ['home', 'about', 'skills', 'experience', 'projects', 'journey', 'achievements', 'certificates', 'education', 'activity', 'contact'];
    let cachedBounds: { id: string; top: number; bottom: number }[] = [];
    let rafId = 0;
    let resizeTimer: number | null = null;

    const measureSections = () => {
      cachedBounds = sections
        .map((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          return { id, top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight };
        })
        .filter((b): b is { id: string; top: number; bottom: number } => b !== null);
    };

    const updateActiveState = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled((prev) => {
        const next = y > 30;
        return prev === next ? prev : next;
      });
      if (cachedBounds.length === 0) {
        measureSections();
      }
      const scrollPosition = y + 120;
      for (const bound of cachedBounds) {
        if (scrollPosition >= bound.top && scrollPosition < bound.bottom) {
          setActiveSection((prev) => (prev === bound.id ? prev : bound.id));
          break;
        }
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateActiveState);
      }
    };

    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        measureSections();
      }, 150);
    };

    measureSections();
    const lateMeasure = window.setTimeout(measureSections, 900);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.clearTimeout(lateMeasure);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileMenuOpen) setMobileMenuOpen(false);
        if (appearanceOpen) setAppearanceOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        appearanceOpen &&
        appearanceRef.current &&
        !appearanceRef.current.contains(e.target as Node)
      ) {
        setAppearanceOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileMenuOpen, appearanceOpen]);

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isCustomPage = currentPath.startsWith('/p/');

  const navLinks = [...portfolio.navigation.headerLinks]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter((item) => {
      if (!item.visible) return false;
      if (item.linkType === 'anchor') {
        const visKey = ANCHOR_VISIBILITY_MAP[item.href];
        if (visKey && !vis[visKey]) return false;
      }
      return true;
    });

  const publishedCustomPages = portfolio.pages.filter(
    (p) => p.status === 'published' && !p.isHome
  );

  const allSections = [
    { label: 'Home', href: '#home', id: 'home', linkType: 'anchor' as const, visible: true },
    { label: 'About', href: '#about', id: 'about', linkType: 'anchor' as const, visible: vis.about },
    { label: 'Skills', href: '#skills', id: 'skills', linkType: 'anchor' as const, visible: vis.skills },
    { label: 'Experience', href: '#experience', id: 'experience', linkType: 'anchor' as const, visible: vis.experience },
    { label: 'Projects', href: '#projects', id: 'projects', linkType: 'anchor' as const, visible: vis.projects },
    { label: 'Journey', href: '#journey', id: 'journey', linkType: 'anchor' as const, visible: vis.journey },
    { label: 'Achievements', href: '#achievements', id: 'achievements', linkType: 'anchor' as const, visible: vis.achievements },
    { label: 'Certificates', href: '#certificates', id: 'certificates', linkType: 'anchor' as const, visible: vis.certifications },
    { label: 'Education', href: '#education', id: 'education', linkType: 'anchor' as const, visible: vis.education },
    { label: 'Activity', href: '#activity', id: 'activity', linkType: 'anchor' as const, visible: vis.activity },
    { label: 'GitHub', href: '#github', id: 'github', linkType: 'anchor' as const, visible: vis.github },
    { label: 'Contact', href: '#contact', id: 'contact', linkType: 'anchor' as const, visible: vis.contact },
    ...publishedCustomPages.map((p) => ({
      label: p.title,
      href: `/p/${p.slug}`,
      id: `page_${p.slug}`,
      linkType: 'internal_page' as const,
      visible: true,
    })),
  ].filter((item) => item.visible);

  const handleLinkAction = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    linkType: 'anchor' | 'internal_page' | 'external'
  ) => {
    setMobileMenuOpen(false);
    if (linkType === 'internal_page' && onNavigate) {
      e.preventDefault();
      onNavigate(href);
      return;
    }
    if (linkType === 'anchor' && isCustomPage && onNavigate) {
      e.preventDefault();
      onNavigate(`/${href.startsWith('#') ? href : `#${href}`}`);
    }
  };

  return (
    <header
      className={`no-print fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'theme-nav-shell backdrop-blur-md shadow-lg shadow-black/5 dark:shadow-black/25'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single text element wordmark */}
        <a
          href={isCustomPage ? '/' : '#home'}
          onClick={(e) => {
            if (isCustomPage && onNavigate) {
              e.preventDefault();
              onNavigate('/');
            }
          }}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-white transition-colors whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 rounded"
        >
          <span className="w-8 h-8 rounded-lg theme-brand-mark font-mono font-bold text-sm flex items-center justify-center shadow-md">
            SB
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-100">{profile.name}</span>
        </a>

        {/* Zone 2: Concise single-line text links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700 dark:text-slate-300">
          {navLinks.map((link) => {
            const anchorId = link.href.startsWith('#') ? link.href.slice(1) : '';
            const isActive =
              link.linkType === 'internal_page'
                ? currentPath === link.href
                : !isCustomPage && activeSection === anchorId;
            return (
              <a
                key={link.id}
                href={link.href}
                target={link.linkType === 'external' ? '_blank' : undefined}
                rel={link.linkType === 'external' ? 'noreferrer' : undefined}
                onClick={(e) => handleLinkAction(e, link.href, link.linkType)}
                aria-current={isActive ? 'page' : undefined}
                className={`whitespace-nowrap shrink-0 transition-colors py-1 relative focus-visible:outline-none focus-visible:ring-2 rounded ${
                  isActive
                    ? 'theme-text-accent font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 theme-accent-underline rounded-full" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Actions Cluster */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Independent Dual Theme Controls: Light Mode (Sun) & Dark Mode (Moon) */}
          <div
            role="group"
            aria-label="Theme Mode"
            className="inline-flex items-center gap-0.5 p-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-sm shadow-xs"
          >
            <button
              type="button"
              data-testid="theme-light-btn"
              onClick={() => setTheme('light')}
              title="Light Mode"
              aria-label="Light Mode"
              aria-pressed={!isDark}
              className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${
                !isDark
                  ? 'bg-amber-500/15 text-amber-600 border border-amber-500/40 shadow-xs'
                  : 'border border-transparent text-slate-400 hover:text-amber-300 hover:bg-slate-800/70'
              }`}
            >
              <Sun className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="theme-dark-btn"
              onClick={() => setTheme('dark')}
              title="Dark Mode"
              aria-label="Dark Mode"
              aria-pressed={isDark}
              className={`inline-flex items-center justify-center p-1.5 rounded-lg transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] ${
                isDark
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40 shadow-xs'
                  : 'border border-transparent text-slate-500 hover:text-indigo-700 hover:bg-slate-200/70'
              }`}
            >
              <Moon className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Visitor Appearance & Motion Popover */}
          <div className="relative" ref={appearanceRef}>
            <button
              type="button"
              data-testid="visitor-appearance-toggle"
              onClick={() => setAppearanceOpen((prev) => !prev)}
              aria-expanded={appearanceOpen}
              aria-label="Appearance & Motion Controls"
              title="Appearance & Motion Controls"
              className={`theme-btn-secondary p-2 rounded-xl cursor-pointer relative ${
                hasVisitorOverride ? 'theme-text-accent border-[var(--border-accent)]' : ''
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            {appearanceOpen && (
              <div
                role="dialog"
                aria-label="Appearance & Motion Preferences"
                data-testid="visitor-appearance-popover"
                className="absolute right-0 mt-2 w-[328px] sm:w-[412px] max-h-[82vh] overflow-y-auto rounded-2xl bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] shadow-2xl p-4 space-y-4 z-50 text-xs"
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">
                      Appearance &amp; Motion
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      Motion: {effectiveAnimationIntensity} · Backdrop: {effectiveDesignSettings.effectiveBackgroundMode}
                    </div>
                    {renderCaps && (
                      <div
                        data-testid="render-capability-summary"
                        className="text-[10px] font-mono theme-text-secondary-accent mt-0.5"
                      >
                        Profile: {renderCaps.profile} · {renderCaps.summary}
                      </div>
                    )}
                  </div>
                  {hasVisitorOverride && (
                    <button
                      type="button"
                      onClick={() => resetVisitorPreferences()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold theme-text-accent hover:underline cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Experience Mode
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {EXPERIENCE_MODE_PRESETS.map((preset) => {
                      const active = matchesExperiencePreset(preset, visitorPreferences);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`experience-opt-${preset.id}`}
                          aria-pressed={active}
                          title={preset.description}
                          onClick={() => {
                            if (preset.themeVariant) {
                              setThemeVariant(preset.themeVariant);
                            }
                            updateVisitorPreferences(preset.preferences);
                          }}
                          className={`py-1.5 px-1 rounded-lg border text-[10px] font-mono cursor-pointer transition-colors truncate ${
                            active
                              ? 'theme-accent-active font-semibold shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          {preset.label === 'Professional' ? 'Pro' : preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Color Theme (6)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {THEME_VARIANTS.map((opt) => {
                      const active = themeVariant === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`theme-opt-${opt.id}`}
                          aria-pressed={active}
                          title={`${opt.label} — ${opt.description}`}
                          onClick={() => setThemeVariant(opt.id)}
                          className={`py-1.5 px-1.5 rounded-lg border text-[10px] sm:text-[11px] font-medium flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                            active
                              ? 'theme-accent-active font-semibold shadow-sm'
                              : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          <span className="flex items-center gap-0.5" aria-hidden="true">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/30"
                              style={{ backgroundColor: opt.canvasHex }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: opt.accentHex }}
                            />
                          </span>
                          <span className="truncate w-full text-center">{opt.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Environment Preset (12)
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {ENVIRONMENT_PRESET_OPTIONS.map((opt) => {
                      const active =
                        opt.id === 'inherit'
                          ? !visitorPreferences.environmentPresetId &&
                            visitorPreferences.backgroundOverride === 'inherit'
                          : visitorPreferences.environmentPresetId === opt.id ||
                            (!visitorPreferences.environmentPresetId &&
                              opt.backgroundMode === visitorPreferences.backgroundOverride &&
                              opt.id !== 'nebula-dream' &&
                              opt.id !== 'liquid-quantum');
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`bg-opt-${opt.id}`}
                          aria-pressed={active}
                          title={opt.description}
                          onClick={() =>
                            updateVisitorPreferences({
                              backgroundOverride: opt.backgroundMode,
                              environmentPresetId: opt.id === 'inherit' ? undefined : opt.id,
                            })
                          }
                          className={`py-1.5 px-2 rounded-lg border font-mono text-[10px] cursor-pointer transition-colors truncate text-left ${
                            opt.id === 'inherit' ? 'col-span-2 text-center' : ''
                          } ${
                            active
                              ? 'theme-accent-active font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    3D &amp; Motion Intensity
                  </span>
                  <div className="grid grid-cols-5 gap-1">
                    {MOTION_OPTIONS.map((opt) => {
                      const active = visitorPreferences.motionOverride === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          data-testid={`motion-opt-${opt.value}`}
                          onClick={() => updateVisitorPreferences({ motionOverride: opt.value })}
                          className={`py-1.5 px-1 rounded-lg border font-mono text-[11px] cursor-pointer transition-colors ${
                            active
                              ? 'theme-accent-active font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Reading Density
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {DENSITY_OPTIONS.map((opt) => {
                      const active = visitorPreferences.densityOverride === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          data-testid={`density-opt-${opt.value}`}
                          onClick={() => updateVisitorPreferences({ densityOverride: opt.value })}
                          className={`py-1.5 px-1 rounded-lg border font-mono text-[11px] cursor-pointer transition-colors ${
                            active
                              ? 'theme-accent-active font-semibold'
                              : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="accessibility-view-toggle"
                  aria-pressed={visitorPreferences.highContrastMode}
                  onClick={() =>
                    updateVisitorPreferences({
                      highContrastMode: !visitorPreferences.highContrastMode,
                    })
                  }
                  className={`w-full py-2 px-3 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                    visitorPreferences.highContrastMode
                      ? 'theme-accent-active font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Accessibility View</span>
                  </span>
                  <span className="font-mono text-[11px]">
                    {visitorPreferences.highContrastMode ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="visitor-sound-toggle"
                  aria-pressed={soundEnabled}
                  onClick={() => {
                    const next = !soundEnabled;
                    setSoundEnabledState(next);
                    setSoundEnabled(next);
                    if (next) {
                      playProjectCardClickSound();
                    }
                  }}
                  className={`w-full py-2 px-3 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                    soundEnabled
                      ? 'theme-accent-active font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>Tactile Card Sound</span>
                  </span>
                  <span className="font-mono text-[11px]">
                    {soundEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="visitor-companion-toggle"
                  aria-pressed={companionEnabled}
                  onClick={() => {
                    const next = !companionEnabled;
                    setCompanionEnabledState(next);
                    saveCompanionEnabled(next);
                  }}
                  className={`w-full py-2 px-3 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                    companionEnabled
                      ? 'theme-accent-active font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Axiom Guide Companion</span>
                  </span>
                  <span className="font-mono text-[11px]">
                    {companionEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Saved Shortlist Badge (visible when items are saved) */}
          {savedIds.length > 0 && (
            <button
              type="button"
              data-testid="navbar-shortlist-btn"
              onClick={handleOpenShortlist}
              title={`Open Saved Shortlist (${savedIds.length})`}
              aria-label={`Open Saved Shortlist, ${savedIds.length} saved`}
              className="relative inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl border border-amber-300/80 dark:border-amber-500/45 bg-amber-50/90 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 transition-colors cursor-pointer shrink-0"
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="text-[11px] font-mono font-bold leading-none">
                {savedIds.length}
              </span>
            </button>
          )}

          {/* Command Center Launcher */}
          <button
            type="button"
            onClick={onOpenCommandCenter}
            className="hidden sm:inline-flex theme-btn-secondary items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            title="Open Command Center (Cmd+K)"
          >
            <Search className="w-3.5 h-3.5 text-slate-700 dark:text-slate-300" />
            <span className="hidden md:inline">Search</span>
            <kbd className="text-[10px] font-mono px-1 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-body)] font-semibold">
              ⌘K
            </kbd>
          </button>

          {/* Recruiter Quick View */}
          <button
            type="button"
            onClick={onOpenRecruiterView}
            className="hidden xl:inline-flex theme-btn-secondary items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 theme-text-secondary-accent" />
            <span>Recruiter View</span>
          </button>

          {/* AI Assistant Button */}
          <button
            type="button"
            onClick={() => {
              AnalyticsEvents.trackAskAIAssistantClicked();
              onOpenAIAssistant();
            }}
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold theme-accent-soft border rounded-lg transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask AI</span>
          </button>

          {/* Primary Action: Download Resume */}
          <button
            type="button"
            onClick={onOpenResume}
            className="hidden sm:inline-flex theme-btn-primary items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Resume</span>
          </button>

          {/* Mobile menu toggle button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)]"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[var(--bg-card-elevated)] border-b border-[var(--border-subtle)] px-6 py-6 space-y-4 animate-in fade-in slide-in-from-top-4 duration-200 shadow-2xl">
          <div className="grid grid-cols-2 gap-2">
            {allSections.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={activeSection === item.id ? 'page' : undefined}
                onClick={(e) => handleLinkAction(e, item.href, item.linkType)}
                className={`px-3 py-2 text-sm rounded-md transition-colors border ${
                  activeSection === item.id
                    ? 'theme-accent-soft font-semibold'
                    : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Motion Intensity
              </span>
              {hasVisitorOverride && (
                <button
                  type="button"
                  onClick={() => resetVisitorPreferences()}
                  className="theme-text-accent font-semibold hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {MOTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateVisitorPreferences({ motionOverride: opt.value })}
                  className={`py-1.5 rounded-lg border font-mono text-[11px] cursor-pointer ${
                    visitorPreferences.motionOverride === opt.value
                      ? 'theme-accent-active font-semibold'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-2">
            {savedIds.length > 0 && (
              <button
                type="button"
                onClick={handleOpenShortlist}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-amber-300/80 dark:border-amber-500/45 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 cursor-pointer"
              >
                <BookmarkCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Saved Shortlist ({savedIds.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCommandCenter();
              }}
              className="w-full theme-btn-secondary gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Search className="w-4 h-4 theme-text-accent" />
              <span>Command Center (Search)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRecruiterView();
              }}
              className="w-full theme-btn-cyan gap-2 px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer"
            >
              <UserCheck className="w-4 h-4 theme-text-secondary-accent" />
              <span>Recruiter Quick View</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                AnalyticsEvents.trackAskAIAssistantClicked();
                onOpenAIAssistant();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold theme-accent-soft border rounded-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Ask AI Portfolio Assistant</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <a
                href="/Shubham_Bansal_Resume.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="View CV PDF in a new tab"
                className="theme-btn-secondary justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View CV</span>
              </a>
              <a
                href="/Shubham_Bansal_Resume.pdf"
                download="Shubham_Bansal_Resume.pdf"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Download CV as PDF"
                className="theme-btn-primary justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg"
              >
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download CV</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
