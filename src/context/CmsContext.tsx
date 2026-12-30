import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { User } from 'firebase/auth';
import { isOwnerAdminEmail } from '../lib/adminConfig';
import {
  getBaselinePortfolioData,
  invalidatePublicCmsCache,
} from '../services/baselinePortfolio';
import { applyDesignSettingsToDocument } from '../utils/designTokens';
import {
  DEFAULT_VISITOR_PREFERENCES,
  VisitorAppearancePreferences,
  getInitialVisitorPreferences,
  resolveVisitorEffectiveSettings,
  saveVisitorPreferences,
  sanitizeVisitorPreferences,
  type ResolvedDesignRuntime,
} from '../utils/visitorPreferences';
import { useTheme } from './ThemeContext';
import type { AnimationIntensity, PortfolioLiveData } from '../types/cms';

interface CmsContextValue {
  portfolio: PortfolioLiveData;
  refreshPublicPortfolio: (force?: boolean) => Promise<void>;
  authReady: boolean;
  currentUser: User | null;
  isOwnerAdmin: boolean;
  visitorPreferences: VisitorAppearancePreferences;
  updateVisitorPreferences: (patch: Partial<VisitorAppearancePreferences>) => void;
  resetVisitorPreferences: () => void;
  effectiveDesignSettings: ResolvedDesignRuntime;
  effectiveAnimationIntensity: AnimationIntensity;
}

const initialBaseline = getBaselinePortfolioData();
const initialResolved = resolveVisitorEffectiveSettings(
  initialBaseline.designSettings,
  DEFAULT_VISITOR_PREFERENCES,
  false
);

const CmsContext = createContext<CmsContextValue>({
  portfolio: initialBaseline,
  refreshPublicPortfolio: async () => {},
  authReady: false,
  currentUser: null,
  isOwnerAdmin: false,
  visitorPreferences: DEFAULT_VISITOR_PREFERENCES,
  updateVisitorPreferences: () => {},
  resetVisitorPreferences: () => {},
  effectiveDesignSettings: initialResolved,
  effectiveAnimationIntensity: initialResolved.effectiveAnimationIntensity,
});

export const CmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDark, themeVariant, syncDefaultTheme } = useTheme();
  const [portfolio, setPortfolio] = useState<PortfolioLiveData>(() => getBaselinePortfolioData());
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [visitorPreferences, setVisitorPreferences] = useState<VisitorAppearancePreferences>(() =>
    getInitialVisitorPreferences()
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const refreshPublicPortfolio = useCallback(async (force = false) => {
    if (force) invalidatePublicCmsCache();
    let cmsModule: typeof import('../services/portfolioCms');
    try {
      cmsModule = await import('../services/portfolioCms');
    } catch {
      if (typeof window !== 'undefined') {
        await new Promise((resolve) => window.setTimeout(resolve, 600));
      }
      try {
        cmsModule = await import('../services/portfolioCms');
      } catch (retryErr) {
        setPortfolio((prev) => ({
          ...prev,
          cmsLoaded: true,
          cmsError:
            retryErr instanceof Error
              ? retryErr.message
              : 'Unable to load CMS module; showing verified archive.',
        }));
        return;
      }
    }
    try {
      const data = await cmsModule.fetchPublishedPortfolioCms(force);
      setPortfolio(data);
    } catch (fetchErr) {
      setPortfolio((prev) => ({
        ...prev,
        cmsLoaded: true,
        cmsError:
          fetchErr instanceof Error
            ? fetchErr.message
            : 'Unable to reach Firestore CMS; showing verified archive.',
      }));
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const scheduleHydration = () => {
      if (cancelled) return;
      void refreshPublicPortfolio(false);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(scheduleHydration, { timeout: 1200 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(scheduleHydration, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [refreshPublicPortfolio]);

  useEffect(() => {
    if (portfolio.cmsLoaded && portfolio.designSettings.defaultTheme) {
      syncDefaultTheme(portfolio.designSettings.defaultTheme);
    }
  }, [portfolio.cmsLoaded, portfolio.designSettings.defaultTheme, syncDefaultTheme]);

  const effectiveDesignSettings = useMemo(
    () =>
      resolveVisitorEffectiveSettings(
        portfolio.designSettings,
        visitorPreferences,
        prefersReducedMotion
      ),
    [portfolio.designSettings, visitorPreferences, prefersReducedMotion]
  );

  useEffect(() => {
    applyDesignSettingsToDocument(
      effectiveDesignSettings,
      isDark,
      effectiveDesignSettings.effectiveAnimationIntensity,
      effectiveDesignSettings.highContrastMode,
      themeVariant
    );
  }, [effectiveDesignSettings, isDark, themeVariant]);

  const updateVisitorPreferences = useCallback(
    (patch: Partial<VisitorAppearancePreferences>) => {
      setVisitorPreferences((prev) => {
        const next = sanitizeVisitorPreferences({ ...prev, ...patch });
        saveVisitorPreferences(next);
        return next;
      });
    },
    []
  );

  const resetVisitorPreferences = useCallback(() => {
    const next = { ...DEFAULT_VISITOR_PREFERENCES };
    saveVisitorPreferences(next);
    setVisitorPreferences(next);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const loadAuth = () => {
      if (cancelled) return;
      void Promise.all([import('firebase/auth'), import('../lib/firebase')])
        .then(([authMod, firebaseMod]) => {
          if (cancelled) return;
          unsubscribe = authMod.onAuthStateChanged(firebaseMod.auth, (user) => {
            setCurrentUser(user);
            setAuthReady(true);
          });
        })
        .catch(() => {
          if (!cancelled) setAuthReady(true);
        });
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(loadAuth, { timeout: 1500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
        unsubscribe?.();
      };
    }
    const timer = window.setTimeout(loadAuth, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      unsubscribe?.();
    };
  }, []);

  const isOwnerAdmin = Boolean(
    currentUser && isOwnerAdminEmail(currentUser.email, currentUser.emailVerified)
  );

  const contextValue = useMemo<CmsContextValue>(
    () => ({
      portfolio,
      refreshPublicPortfolio,
      authReady,
      currentUser,
      isOwnerAdmin,
      visitorPreferences,
      updateVisitorPreferences,
      resetVisitorPreferences,
      effectiveDesignSettings,
      effectiveAnimationIntensity: effectiveDesignSettings.effectiveAnimationIntensity,
    }),
    [
      portfolio,
      refreshPublicPortfolio,
      authReady,
      currentUser,
      isOwnerAdmin,
      visitorPreferences,
      updateVisitorPreferences,
      resetVisitorPreferences,
      effectiveDesignSettings,
    ]
  );

  return (
    <CmsContext.Provider value={contextValue}>
      {children}
    </CmsContext.Provider>
  );
};

export function useCmsPortfolio() {
  return useContext(CmsContext);
}
