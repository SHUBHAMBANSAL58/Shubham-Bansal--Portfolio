import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ThemeMode,
  ThemeVariant,
  THEME_STORAGE_KEY,
  THEME_VARIANT_STORAGE_KEY,
  applyThemeVariantToDocument,
  getInitialThemeVariant,
  getSavedLastDarkVariant,
  getSavedLastLightVariant,
  getThemeModeForVariant,
  isDarkThemeVariant,
  isValidThemeVariant,
  saveThemeVariantPreference,
} from '../utils/theme';
import { trackEvent } from '../utils/firebaseAnalytics';

interface ThemeContextType {
  theme: ThemeMode;
  themeVariant: ThemeVariant;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  setThemeVariant: (variant: ThemeVariant) => void;
  syncDefaultTheme: (defaultTheme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeVariant, setThemeVariantState] = useState<ThemeVariant>(() =>
    getInitialThemeVariant()
  );

  useEffect(() => {
    applyThemeVariantToDocument(themeVariant);
  }, [themeVariant]);

  const setThemeVariant = useCallback((nextVariant: ThemeVariant) => {
    setThemeVariantState(nextVariant);
    saveThemeVariantPreference(nextVariant);
    trackEvent('theme_set', {
      theme: getThemeModeForVariant(nextVariant),
      variant: nextVariant,
    });
  }, []);

  const toggleTheme = useCallback(() => {
    const nextVariant: ThemeVariant = isDarkThemeVariant(themeVariant)
      ? themeVariant === 'signal'
        ? 'paper'
        : getSavedLastLightVariant()
      : themeVariant === 'paper'
        ? 'signal'
        : getSavedLastDarkVariant();
    setThemeVariantState(nextVariant);
    saveThemeVariantPreference(nextVariant);
    trackEvent('theme_toggle_clicked', {
      theme: getThemeModeForVariant(nextVariant),
      variant: nextVariant,
    });
  }, [themeVariant]);

  const setTheme = useCallback((newTheme: ThemeMode) => {
    const nextVariant: ThemeVariant =
      newTheme === 'light' ? 'neural-light' : 'omega-dark';
    setThemeVariantState(nextVariant);
    saveThemeVariantPreference(nextVariant);
    trackEvent('theme_set', { theme: newTheme, variant: nextVariant });
  }, []);

  const syncDefaultTheme = useCallback((defaultTheme: ThemeMode) => {
    try {
      const savedVariant = localStorage.getItem(THEME_VARIANT_STORAGE_KEY);
      if (isValidThemeVariant(savedVariant)) {
        return;
      }
      const savedLegacy = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedLegacy === 'light' || savedLegacy === 'dark') {
        return;
      }
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        if (
          window.matchMedia('(prefers-color-scheme: light)').matches ||
          window.matchMedia('(prefers-color-scheme: dark)').matches
        ) {
          return;
        }
      }
    } catch {
      // Ignore storage failures
    }
    const nextVariant: ThemeVariant = defaultTheme === 'light' ? 'neural-light' : 'omega-dark';
    setThemeVariantState(nextVariant);
    applyThemeVariantToDocument(nextVariant);
  }, []);

  const theme = getThemeModeForVariant(themeVariant);
  const isDark = theme === 'dark';

  const contextValue = useMemo<ThemeContextType>(
    () => ({
      theme,
      themeVariant,
      isDark,
      toggleTheme,
      setTheme,
      setThemeVariant,
      syncDefaultTheme,
    }),
    [theme, themeVariant, isDark, toggleTheme, setTheme, setThemeVariant, syncDefaultTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
};
