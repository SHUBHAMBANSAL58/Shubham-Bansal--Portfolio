import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Menu, X, Sun, Moon, Search, FileDown, Sparkles, UserCheck, SlidersHorizontal } from 'lucide-react';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';
import { AnalyticsEvents } from '../utils/firebaseAnalytics';

interface NavbarProps {
  onOpenResume: () => void;
  onOpenCommandCenter: () => void;
  onOpenRecruiterView: () => void;
  onOpenAIAssistant: () => void;
  onNavigate?: (path: string) => void;
}

const PRIMARY_NAV_LINKS = [
  { id: 'about', label: 'About', href: '#about' },
  { id: 'skills', label: 'Skills', href: '#skills' },
  { id: 'experience', label: 'Experience', href: '#experience' },
  { id: 'projects', label: 'Projects', href: '#projects' },
  { id: 'activity', label: 'Activity', href: '#activity' },
  { id: 'contact', label: 'Contact', href: '#contact' },
] as const;

export const Navbar: React.FC<NavbarProps> = ({
  onOpenResume,
  onOpenCommandCenter,
  onOpenRecruiterView,
  onOpenAIAssistant,
  onNavigate,
}) => {
  const { portfolio } = useCmsPortfolio();
  const profile = portfolio.profile;
  const { setTheme, isDark } = useTheme();

  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const isSubPage =
    currentPath.startsWith('/p/') ||
    currentPath.startsWith('/work/') ||
    currentPath === '/privacy-policy';

  useEffect(() => {
    let rafId = 0;
    let docHeight = 0;
    let sectionBounds: Array<{ id: string; top: number; bottom: number }> = [];
    let lastScrolled = false;
    let lastSection = 'home';

    const sections = ['about', 'skills', 'experience', 'projects', 'activity', 'contact'];

    const measureLayout = () => {
      docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const nextBounds: Array<{ id: string; top: number; bottom: number }> = [];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          nextBounds.push({ id, top, bottom: top + el.offsetHeight });
        }
      }
      sectionBounds = nextBounds;
    };

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const nextScrolled = y > 20;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }

      const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      const probe = y + 160;
      let found = 'home';
      for (const bound of sectionBounds) {
        if (probe >= bound.top && probe < bound.bottom) {
          found = bound.id;
          break;
        }
      }
      if (found !== lastSection) {
        lastSection = found;
        setActiveSection(found);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    const onResize = () => {
      measureLayout();
      onScroll();
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        measureLayout();
        onScroll();
      });
      resizeObserver.observe(document.documentElement);
    }

    measureLayout();
    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const handleAnchorClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
      setMobileMenuOpen(false);
      if (isSubPage && onNavigate) {
        e.preventDefault();
        onNavigate(`/${href}`);
      }
    },
    [isSubPage, onNavigate]
  );

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-indigo-600 focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to content
      </a>

      <header
        className={`no-print fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          scrolled
            ? 'theme-nav-shell backdrop-blur-md shadow-sm'
            : 'bg-[var(--nav-bg)]/85 border-b border-[var(--border-subtle)]/60 backdrop-blur-md'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <a
            href={isSubPage ? '/' : '#home'}
            onClick={(e) => {
              setMobileMenuOpen(false);
              if (isSubPage && onNavigate) {
                e.preventDefault();
                onNavigate('/');
              }
            }}
            aria-label={`${profile.name} — Home`}
            className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap group"
          >
            <span className="theme-brand-mark w-8 h-8 rounded-lg font-bold text-xs tracking-wide inline-flex items-center justify-center shrink-0 shadow-sm">
              SB
            </span>
            <span
              className="font-bold text-sm sm:text-[15px] tracking-tight text-[var(--text-primary)] group-hover:text-[var(--text-accent)] transition-colors"
              style={{ fontFamily: 'var(--font-heading)' }}
            >
              {profile.name}
            </span>
          </a>

          {/* Primary Nav — original 6 links */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-5"
          >
            {PRIMARY_NAV_LINKS.map((link) => {
              const isActive = !isSubPage && activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className={`text-sm font-medium whitespace-nowrap py-1 transition-colors relative ${
                    isActive
                      ? 'text-[var(--text-accent)] font-semibold'
                      : 'text-[var(--nav-text)] hover:text-[var(--nav-text-hover)]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="theme-accent-underline absolute -bottom-1 left-0 right-0 h-[2px] rounded-full"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Actions — Independent Sun (Light) & Moon (Dark) theme icons + utilities */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Independent Dual-Theme Control */}
            <div
              role="group"
              aria-label="Theme mode"
              data-testid="navbar-theme-group"
              className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-xs"
            >
              <button
                type="button"
                data-testid="navbar-theme-light"
                onClick={() => setTheme('light')}
                aria-label="Light mode"
                aria-pressed={!isDark}
                title="Switch to Light Mode"
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-all cursor-pointer ${
                  !isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Sun className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="navbar-theme-dark"
                onClick={() => setTheme('dark')}
                aria-label="Dark mode"
                aria-pressed={isDark}
                title="Switch to Dark Mode"
                className={`w-8 h-8 rounded-md inline-flex items-center justify-center transition-all cursor-pointer ${
                  isDark
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                }`}
              >
                <Moon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenCommandCenter}
              aria-label="Open theme and command settings"
              title="Appearance & Commands (Cmd+K)"
              className="hidden sm:inline-flex w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-accent)] hover:border-[var(--border-accent)] items-center justify-center transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="navbar-command-menu"
              onClick={onOpenCommandCenter}
              aria-label="Search commands (Cmd+K)"
              title="Open Command Center (Cmd+K)"
              className="hidden lg:inline-flex h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-accent)] items-center gap-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              <span>Search</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenRecruiterView}
              className="hidden md:inline-flex theme-btn-cyan h-9 px-3 rounded-lg text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recruiter View</span>
            </button>

            <button
              type="button"
              onClick={() => {
                AnalyticsEvents.trackAskAIAssistantClicked();
                onOpenAIAssistant();
              }}
              className="hidden sm:inline-flex h-9 px-3 rounded-lg border border-[var(--border-accent)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] hover:brightness-110 text-xs font-semibold items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ask AI</span>
            </button>

            {profile.resumeVisible !== false && (
              <button
                type="button"
                onClick={onOpenResume}
                className="hidden sm:inline-flex theme-btn-primary h-9 px-3.5 rounded-lg text-xs font-semibold items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Resume</span>
              </button>
            )}

            <button
              type="button"
              data-testid="navbar-mobile-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="xl:hidden w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--border-accent)] inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Subtle indigo-to-cyan scroll progress bar */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-transparent overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="theme-accent-underline h-full w-full origin-left will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </header>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          data-testid="mobile-fullscreen-menu"
          className="no-print xl:hidden fixed inset-0 z-40 bg-[var(--bg-canvas)]/98 backdrop-blur-lg pt-20 pb-8 px-6 flex flex-col justify-between overflow-y-auto"
        >
          <nav className="space-y-1 border-t border-[var(--border-subtle)] pt-4">
            {PRIMARY_NAV_LINKS.map((link) => {
              const isActive = !isSubPage && activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  className={`flex items-center justify-between py-3.5 px-3 rounded-xl border-b border-[var(--border-subtle)]/60 transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] font-semibold'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <span
                    className="font-bold text-xl tracking-tight"
                    style={{ fontFamily: 'var(--font-heading)' }}
                  >
                    {link.label}
                  </span>
                  {isActive && (
                    <span className="w-2 h-2 rounded-full bg-indigo-500" aria-hidden="true" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="space-y-3 pt-6">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCommandCenter();
              }}
              className="w-full min-h-[44px] theme-btn-secondary rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[var(--text-muted)]" />
              <span>Search Commands (⌘K)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenResume();
              }}
              className="w-full min-h-[46px] theme-btn-primary rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Download Resume</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenRecruiterView();
                }}
                className="min-h-[44px] theme-btn-cyan rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Recruiter View</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  AnalyticsEvents.trackAskAIAssistantClicked();
                  onOpenAIAssistant();
                }}
                className="min-h-[44px] rounded-xl border border-[var(--border-accent)] bg-[var(--accent-soft-bg)] text-[var(--accent-soft-text)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ask AI</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
