import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { BackgroundGlow } from './components/BackgroundGlow';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DynamicSectionRenderer } from './components/DynamicSectionRenderer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ThemeProvider } from './context/ThemeContext';
import { CmsProvider, useCmsPortfolio } from './context/CmsContext';
import { buildDefaultHomeSections } from './utils/cmsOwnerHelpers';
import { AnalyticsEvents } from './utils/firebaseAnalytics';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { usePointerLighting } from './hooks/usePointerLighting';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { CustomCursor } from './components/CustomCursor';
import { runViewTransition } from './utils/viewTransition';
import { detectLowPowerDevice } from './utils/lowPower';
import {
  COMPANION_PREF_CHANGED_EVENT,
  getInitialCompanionEnabled,
  saveCompanionEnabled,
} from './utils/nexusCompanionEngine';
import {
  parseRecruiterLensParam,
  type RecruiterRoleLens,
} from './utils/portfolioIntelligence';
import { Sparkles, ArrowLeft, Compass } from 'lucide-react';

const NexusCompanion = lazyWithRetry(
  () => import('./components/NexusCompanion').then((m) => ({ default: m.NexusCompanion })),
  'NexusCompanion'
);

const ResumeModal = lazyWithRetry(
  () => import('./components/ResumeModal').then((m) => ({ default: m.ResumeModal })),
  'ResumeModal'
);
const CommandCenter = lazyWithRetry(
  () => import('./components/CommandCenter').then((m) => ({ default: m.CommandCenter })),
  'CommandCenter'
);
const RecruiterModal = lazyWithRetry(
  () => import('./components/RecruiterModal').then((m) => ({ default: m.RecruiterModal })),
  'RecruiterModal'
);
const AIAssistantModal = lazyWithRetry(
  () => import('./components/AIAssistantModal').then((m) => ({ default: m.AIAssistantModal })),
  'AIAssistantModal'
);
const ReadmeGeneratorModal = lazyWithRetry(
  () => import('./components/ReadmeGeneratorModal').then((m) => ({ default: m.ReadmeGeneratorModal })),
  'ReadmeGeneratorModal'
);
const AdminDashboard = lazyWithRetry(
  () => import('./components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
  'AdminDashboard'
);
const CaseStudyPage = lazyWithRetry(
  () => import('./components/CaseStudyPage').then((m) => ({ default: m.CaseStudyPage })),
  'CaseStudyPage'
);
const DeveloperTerminalModal = lazyWithRetry(
  () => import('./components/DeveloperTerminalModal').then((m) => ({ default: m.DeveloperTerminalModal })),
  'DeveloperTerminalModal'
);
const GuidedTourOverlay = lazyWithRetry(
  () => import('./components/GuidedTourOverlay').then((m) => ({ default: m.GuidedTourOverlay })),
  'GuidedTourOverlay'
);
const PresentationModeModal = lazyWithRetry(
  () => import('./components/PresentationModeModal').then((m) => ({ default: m.PresentationModeModal })),
  'PresentationModeModal'
);
const PortfolioMapModal = lazyWithRetry(
  () => import('./components/PortfolioMapModal').then((m) => ({ default: m.PortfolioMapModal })),
  'PortfolioMapModal'
);
const PrivacyPolicyPage = lazyWithRetry(
  () => import('./components/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage })),
  'PrivacyPolicyPage'
);
import type { TourId } from './components/GuidedTourOverlay';

function setOrCreateMetaTag(name: string, content: string, attr: 'name' | 'property' = 'name') {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

interface PortfolioContentProps {
  customSlug?: string | null;
  onNavigate: (path: string) => void;
  onOpenAdmin: () => void;
}

export function PortfolioContent({
  customSlug,
  onNavigate,
  onOpenAdmin,
}: PortfolioContentProps) {
  const { portfolio } = useCmsPortfolio();
  const vis = portfolio.profile.visibleSections;

  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isCommandCenterOpen, setIsCommandCenterOpen] = useState(false);
  const [recruiterLens, setRecruiterLens] = useState<RecruiterRoleLens>(() => {
    if (typeof window === 'undefined') return 'fullstack';
    const param = new URLSearchParams(window.location.search).get('recruiter');
    return parseRecruiterLensParam(param) || 'fullstack';
  });
  const [isRecruiterViewOpen, setIsRecruiterViewOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const param = new URLSearchParams(window.location.search).get('recruiter');
    return parseRecruiterLensParam(param) !== null;
  });
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);
  const [isArchitectureOpen, setIsArchitectureOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isPresentationOpen, setIsPresentationOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [activeTourId, setActiveTourId] = useState<TourId | null>(null);
  const [isReadmeOpen, setIsReadmeOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [readmeProjectId, setReadmeProjectId] = useState<string | null>(null);
  const [companionEnabled, setCompanionEnabled] = useState<boolean>(() =>
    getInitialCompanionEnabled()
  );

  usePointerLighting(true);

  useEffect(() => {
    const onAskAiProject = (ev: Event) => {
      const detail = (ev as CustomEvent<{ title?: string; prompt?: string }>).detail;
      const prompt =
        detail?.prompt?.trim() ||
        (detail?.title
          ? `Walk me through ${detail.title}: what problem does it solve, how is it architected, and which technologies power it?`
          : null);
      if (!prompt) return;
      AnalyticsEvents.trackAskAIAssistantClicked();
      setAiInitialPrompt(prompt);
      setIsAIAssistantOpen(true);
    };
    window.addEventListener('nexus:ask-ai-project', onAskAiProject);
    return () => window.removeEventListener('nexus:ask-ai-project', onAskAiProject);
  }, []);

  useEffect(() => {
    const syncCompanion = () => setCompanionEnabled(getInitialCompanionEnabled());
    window.addEventListener(COMPANION_PREF_CHANGED_EVENT, syncCompanion);
    return () => window.removeEventListener(COMPANION_PREF_CHANGED_EVENT, syncCompanion);
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K for Command Center, typing "build" opens Terminal
  useEffect(() => {
    let keyBuffer = '';
    let resetTimer: number | null = null;

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandCenterOpen((prev) => !prev);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      keyBuffer = (keyBuffer + e.key.toLowerCase()).slice(-5);
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        keyBuffer = '';
      }, 1500);

      if (keyBuffer === 'build') {
        keyBuffer = '';
        setIsTerminalOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      if (resetTimer) window.clearTimeout(resetTimer);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.lowPower = detectLowPowerDevice() ? 'true' : 'false';
  }, []);

  const handleSelectProjectFromCommand = (projectId: string) => {
    setSelectedProjectId(projectId);
    if (customSlug) {
      onNavigate('/');
      setTimeout(() => {
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenReadme = (projectId?: string) => {
    setReadmeProjectId(projectId || null);
    setIsReadmeOpen(true);
  };

  const matchedCustomPage = customSlug
    ? portfolio.pages.find(
        (p) => p.slug === customSlug && p.status === 'published' && !p.isHome
      )
    : null;

  const homeSectionsRaw = portfolio.sections.filter((s) => s.pageSlug === 'home');
  const activeSections = customSlug
    ? portfolio.sections.filter((s) => s.pageSlug === customSlug && s.status === 'published')
    : homeSectionsRaw.length > 0
      ? homeSectionsRaw
      : buildDefaultHomeSections(vis);

  const hasHeroBlock = activeSections.some(
    (s) => s.blockType === 'hero' && s.status === 'published'
  );

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative selection:bg-[var(--accent-soft-bg)] selection:text-[var(--accent-soft-text)] transition-colors duration-200 flex flex-col">
        {/* Desktop precision reticle cursor (auto-disabled on touch / reduced motion) */}
        <CustomCursor />

        {/* Ambient background gradients and technical mesh */}
        <BackgroundGlow />

      {/* Sticky top navigation bar with dark/light mode toggle & signal scroll progress line */}
      <Navbar
        onOpenResume={() => setIsResumeOpen(true)}
        onOpenCommandCenter={() => setIsCommandCenterOpen(true)}
        onOpenRecruiterView={() => setIsRecruiterViewOpen(true)}
        onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
        onNavigate={onNavigate}
      />

      {/* Main content flow with scroll-reveal & dynamic CMS ordering */}
      <main id="main-content" className="relative z-10 flex-1">
        {customSlug ? (
          matchedCustomPage ? (
            <>
              {!hasHeroBlock && (
                <section className="pt-32 pb-12 border-b border-slate-200 dark:border-slate-800/60">
                  <div className="max-w-7xl mx-auto px-6 space-y-4">
                    <button
                      type="button"
                      onClick={() => onNavigate('/')}
                      className="inline-flex items-center gap-1.5 text-xs font-mono theme-text-accent hover:underline cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Portfolio Home</span>
                    </button>
                    <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
                      {matchedCustomPage.title}
                    </h1>
                    {matchedCustomPage.description && (
                      <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                        {matchedCustomPage.description}
                      </p>
                    )}
                  </div>
                </section>
              )}

              {activeSections.length > 0 ? (
                <DynamicSectionRenderer
                  sections={activeSections}
                  visibleSections={vis}
                  selectedProjectId={selectedProjectId}
                  onClearExternalSelectedProject={() => setSelectedProjectId(null)}
                  isArchitectureOpen={isArchitectureOpen}
                  onClearExternalOpenArchitecture={() => setIsArchitectureOpen(false)}
                  isCompareOpen={isCompareOpen}
                  onClearExternalOpenCompare={() => setIsCompareOpen(false)}
                  onOpenResume={() => setIsResumeOpen(true)}
                  onOpenCommandCenter={() => setIsCommandCenterOpen(true)}
                  onOpenRecruiterView={() => setIsRecruiterViewOpen(true)}
                  onOpenReadmeGenerator={handleOpenReadme}
                  onOpenPresentation={() => setIsPresentationOpen(true)}
                  onOpenPortfolioMap={() => setIsMapOpen(true)}
                  onNavigate={onNavigate}
                />
              ) : (
                <section className="py-20">
                  <div className="max-w-3xl mx-auto px-6 text-center">
                    <div className="theme-card-surface p-10 space-y-3">
                      <Compass className="w-8 h-8 theme-text-accent mx-auto" />
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        No Published Sections Yet
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        This page has been published, and sections can be added from the Owner CMS Page Builder.
                      </p>
                    </div>
                  </div>
                </section>
              )}
            </>
          ) : !portfolio.cmsLoaded ? (
            <section className="pt-36 pb-24">
              <div className="max-w-xl mx-auto px-6 text-center text-sm font-mono text-slate-600 dark:text-slate-400">
                Loading page content...
              </div>
            </section>
          ) : (
            <section className="pt-36 pb-24">
              <div className="max-w-xl mx-auto px-6">
                <div className="theme-card-surface p-8 sm:p-10 text-center space-y-4">
                  <span className="text-xs font-mono uppercase tracking-widest text-rose-600 dark:text-rose-400 font-semibold">
                    404 · Page Not Found
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    This portfolio page is unavailable
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    The requested route (<code className="font-mono">/p/{customSlug}</code>) either does not exist or is currently unpublished by the site owner.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="theme-btn-primary px-5 py-2.5 text-xs font-semibold gap-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Return to Portfolio Home</span>
                  </button>
                </div>
              </div>
            </section>
          )
        ) : (
          <DynamicSectionRenderer
            sections={activeSections}
            visibleSections={vis}
            selectedProjectId={selectedProjectId}
            onClearExternalSelectedProject={() => setSelectedProjectId(null)}
            isArchitectureOpen={isArchitectureOpen}
            onClearExternalOpenArchitecture={() => setIsArchitectureOpen(false)}
            isCompareOpen={isCompareOpen}
            onClearExternalOpenCompare={() => setIsCompareOpen(false)}
            onOpenResume={() => setIsResumeOpen(true)}
            onOpenCommandCenter={() => setIsCommandCenterOpen(true)}
            onOpenRecruiterView={() => setIsRecruiterViewOpen(true)}
            onOpenReadmeGenerator={handleOpenReadme}
            onOpenPresentation={() => setIsPresentationOpen(true)}
            onOpenPortfolioMap={() => setIsMapOpen(true)}
            onNavigate={onNavigate}
          />
        )}
      </main>

      {/* Professional footer */}
      <Footer
        onOpenAdmin={onOpenAdmin}
        onOpenTerminal={() => setIsTerminalOpen(true)}
        onNavigate={onNavigate}
      />

      {/* Floating Action Button for AI Assistant (mobile access lives in Navbar menu to avoid overlapping cards and forms) */}
      <div className="no-print hidden sm:block fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={() => {
            AnalyticsEvents.trackAskAIAssistantClicked();
            setIsAIAssistantOpen(true);
          }}
          className="theme-btn-primary gap-2 px-5 py-3 rounded-full font-semibold text-sm shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transition-all cursor-pointer"
          aria-label="Open AI Portfolio Assistant"
        >
          <Sparkles className="w-4 h-4" />
          <span>Ask AI Assistant</span>
        </button>
      </div>

      <Suspense fallback={null}>
        {companionEnabled && (
          <NexusCompanion
            enabled={companionEnabled}
            onDisable={() => {
              setCompanionEnabled(false);
              saveCompanionEnabled(false);
            }}
          />
        )}
        {isResumeOpen && (
          <ResumeModal
            isOpen={isResumeOpen}
            initialLens={recruiterLens}
            onClose={() => setIsResumeOpen(false)}
          />
        )}

        {isCommandCenterOpen && (
          <CommandCenter
            isOpen={isCommandCenterOpen}
            onClose={() => setIsCommandCenterOpen(false)}
            onOpenResume={() => setIsResumeOpen(true)}
            onOpenRecruiterView={() => setIsRecruiterViewOpen(true)}
            onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
            onOpenArchitectureExplorer={() => setIsArchitectureOpen(true)}
            onOpenReadmeGenerator={handleOpenReadme}
            onOpenTerminal={() => setIsTerminalOpen(true)}
            onStartTour={(tourId) => setActiveTourId((tourId as TourId) || 'recruiter')}
            onOpenProjectCompare={() => {
              if (customSlug) {
                onNavigate('/');
                setTimeout(() => {
                  document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                  setIsCompareOpen(true);
                }, 140);
              } else {
                document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                setIsCompareOpen(true);
              }
            }}
            onOpenPresentation={() => setIsPresentationOpen(true)}
            onOpenPortfolioMap={() => setIsMapOpen(true)}
            onNavigate={onNavigate}
            onSelectProject={handleSelectProjectFromCommand}
          />
        )}

        {isReadmeOpen && (
          <ReadmeGeneratorModal
            isOpen={isReadmeOpen}
            onClose={() => {
              setIsReadmeOpen(false);
              setReadmeProjectId(null);
            }}
            initialProjectId={readmeProjectId}
          />
        )}

        {isRecruiterViewOpen && (
          <RecruiterModal
            isOpen={isRecruiterViewOpen}
            initialLens={recruiterLens}
            onClose={() => {
              setIsRecruiterViewOpen(false);
              if (typeof window !== 'undefined' && window.location.search.includes('recruiter=')) {
                const url = new URL(window.location.href);
                url.searchParams.delete('recruiter');
                window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
              }
            }}
            onOpenResume={(lens) => {
              if (lens) setRecruiterLens(lens);
              setIsResumeOpen(true);
            }}
            onSelectProject={(projectId) => {
              setIsRecruiterViewOpen(false);
              handleSelectProjectFromCommand(projectId);
            }}
          />
        )}

        {isAIAssistantOpen && (
          <AIAssistantModal
            isOpen={isAIAssistantOpen}
            onClose={() => {
              setIsAIAssistantOpen(false);
              setAiInitialPrompt(null);
            }}
            onSelectProject={handleSelectProjectFromCommand}
            initialPrompt={aiInitialPrompt}
            onClearInitialPrompt={() => setAiInitialPrompt(null)}
          />
        )}

        {isTerminalOpen && (
          <DeveloperTerminalModal
            isOpen={isTerminalOpen}
            onClose={() => setIsTerminalOpen(false)}
            onOpenResume={() => setIsResumeOpen(true)}
            onSelectProject={handleSelectProjectFromCommand}
            onStartTour={(tourId) => setActiveTourId((tourId as TourId) || 'recruiter')}
            onOpenPresentation={() => setIsPresentationOpen(true)}
            onOpenPortfolioMap={() => setIsMapOpen(true)}
            onOpenCompare={() => {
              if (customSlug) {
                onNavigate('/');
                setTimeout(() => {
                  document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                  setIsCompareOpen(true);
                }, 140);
              } else {
                document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
                setIsCompareOpen(true);
              }
            }}
          />
        )}

        {isPresentationOpen && (
          <PresentationModeModal
            isOpen={isPresentationOpen}
            onClose={() => setIsPresentationOpen(false)}
            onSelectProject={handleSelectProjectFromCommand}
          />
        )}

        {isMapOpen && (
          <PortfolioMapModal
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            onSelectProject={handleSelectProjectFromCommand}
          />
        )}

        {activeTourId && (
          <GuidedTourOverlay
            activeTourId={activeTourId}
            onChangeTour={(tid) => setActiveTourId(tid)}
            onClose={() => setActiveTourId(null)}
            onOpenRecruiterView={() => setIsRecruiterViewOpen(true)}
            onOpenArchitectureExplorer={() => setIsArchitectureOpen(true)}
          />
        )}
      </Suspense>
    </div>
    </SmoothScrollProvider>
  );
}

function AppShell() {
  const { portfolio } = useCmsPortfolio();
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isPrivacyRoute = pathname === '/privacy-policy' || pathname === '/privacy-policy/';
  const workPageMatch = pathname.match(/^\/work\/([a-z0-9-]+)\/?$/i);
  const workSlug = workPageMatch ? workPageMatch[1].toLowerCase() : null;
  const customPageMatch = pathname.match(/^\/p\/([a-z0-9-]+)\/?$/i);
  const customSlug = customPageMatch ? customPageMatch[1].toLowerCase() : null;

  const navigateTo = useCallback((nextPath: string) => {
    if (typeof window === 'undefined') return;
    const [rawPath, hash] = nextPath.split('#');
    const cleanPath = rawPath || '/';
    if (window.location.pathname !== cleanPath) {
      runViewTransition(() => {
        window.history.pushState({}, '', nextPath);
        setPathname(cleanPath);
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
    }
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, []);

  useEffect(() => {
    if (isAdminRoute) {
      document.title = `Owner CMS | ${portfolio.profile.name}`;
      setOrCreateMetaTag('robots', 'noindex, nofollow');
      setOrCreateMetaTag('googlebot', 'noindex, nofollow');
      return;
    }

    if (isPrivacyRoute) {
      const seoTitle = `Privacy Policy | ${portfolio.profile.name}`;
      const seoDesc = `Privacy policy explaining data collection, contact form handling, browser storage, analytics status, and owner-only LinkedIn OAuth on ${portfolio.profile.name}'s developer portfolio.`;
      document.title = seoTitle;
      setOrCreateMetaTag('description', seoDesc);
      setOrCreateMetaTag('og:title', seoTitle, 'property');
      setOrCreateMetaTag('og:description', seoDesc, 'property');
      setOrCreateMetaTag('robots', 'index, follow');
      setOrCreateMetaTag('googlebot', 'index, follow');
      return;
    }

    if (workSlug) {
      const matchedProject = portfolio.projects.find((p) => p.id.toLowerCase() === workSlug);
      if (matchedProject) {
        const seoTitle = `${matchedProject.title} — Case Study | ${portfolio.profile.name}`;
        const seoDesc = `${matchedProject.tagline}. ${matchedProject.description}`.slice(0, 160);
        document.title = seoTitle;
        setOrCreateMetaTag('description', seoDesc);
        setOrCreateMetaTag('og:title', seoTitle, 'property');
        setOrCreateMetaTag('og:description', seoDesc, 'property');
        setOrCreateMetaTag('robots', 'index, follow');
        setOrCreateMetaTag('googlebot', 'index, follow');
      } else {
        document.title = `Case Study Not Found | ${portfolio.profile.name}`;
        setOrCreateMetaTag('robots', 'noindex, nofollow');
        setOrCreateMetaTag('googlebot', 'noindex, nofollow');
      }
      return;
    }

    if (customSlug) {
      const matchedPage = portfolio.pages.find(
        (p) => p.slug === customSlug && p.status === 'published' && !p.isHome
      );
      if (matchedPage) {
        const seoTitle =
          matchedPage.seoTitle || `${matchedPage.title} | ${portfolio.profile.name}`;
        const seoDesc =
          matchedPage.seoDescription || matchedPage.description || portfolio.profile.bio;
        document.title = seoTitle;
        setOrCreateMetaTag('description', seoDesc);
        setOrCreateMetaTag('og:title', seoTitle, 'property');
        setOrCreateMetaTag('og:description', seoDesc, 'property');
        setOrCreateMetaTag('robots', 'index, follow');
        setOrCreateMetaTag('googlebot', 'index, follow');
      } else if (portfolio.cmsLoaded) {
        document.title = `Page Not Found | ${portfolio.profile.name}`;
        setOrCreateMetaTag('robots', 'noindex, nofollow');
        setOrCreateMetaTag('googlebot', 'noindex, nofollow');
      }
      return;
    }

    const seoTitle =
      portfolio.profile.seoTitle || `${portfolio.profile.name} | Full Stack Developer Portfolio`;
    const seoDesc = portfolio.profile.seoDescription || portfolio.profile.bio;
    document.title = seoTitle;
    setOrCreateMetaTag('description', seoDesc);
    setOrCreateMetaTag('og:title', seoTitle, 'property');
    setOrCreateMetaTag('og:description', seoDesc, 'property');
    setOrCreateMetaTag('robots', 'index, follow');
    setOrCreateMetaTag('googlebot', 'index, follow');
  }, [isAdminRoute, isPrivacyRoute, workSlug, customSlug, portfolio.profile, portfolio.pages, portfolio.projects, portfolio.cmsLoaded]);

  if (isAdminRoute) {
    const isIntegrationsRoute = pathname === '/admin/integrations' || pathname === '/admin/integrations/';
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)] font-mono text-sm">
            Loading Owner CMS...
          </div>
        }
      >
        <AdminDashboard
          initialTab={isIntegrationsRoute ? 'integrations' : 'overview'}
          onNavigatePublic={() => navigateTo('/')}
        />
      </Suspense>
    );
  }

  if (isPrivacyRoute) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)] font-mono text-sm">
            Loading Privacy Policy...
          </div>
        }
      >
        <PrivacyPolicyPage
          onNavigate={navigateTo}
          onOpenAdmin={() => navigateTo('/admin')}
        />
      </Suspense>
    );
  }

  if (workSlug) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)] font-mono text-sm">
            Loading Case Study...
          </div>
        }
      >
        <CaseStudyPage
          slug={workSlug}
          onNavigate={navigateTo}
          onOpenAdmin={() => navigateTo('/admin')}
        />
      </Suspense>
    );
  }

  return (
    <PortfolioContent
      customSlug={customSlug}
      onNavigate={navigateTo}
      onOpenAdmin={() => navigateTo('/admin')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <CmsProvider>
          <AppShell />
        </CmsProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
