/**
 * Theme Management Utilities for Shubham Bansal Portfolio
 * Supports 8 persistent visual themes ("signal" default dark, "paper" light counterpart,
 * plus 6 legacy themes) with backward-compatible dark/light mode sync.
 */

export type ThemeMode = 'dark' | 'light';

export type ThemeVariant =
  | 'signal'
  | 'paper'
  | 'omega-dark'
  | 'neural-light'
  | 'midnight'
  | 'aurora'
  | 'cosmic-blue'
  | 'monochrome';

export interface ThemeVariantMeta {
  id: ThemeVariant;
  label: string;
  shortLabel: string;
  description: string;
  mode: ThemeMode;
  canvasHex: string;
  accentHex: string;
  secondaryAccentHex: string;
}

export const THEME_STORAGE_KEY = 'sb_portfolio_theme';
export const THEME_VARIANT_STORAGE_KEY = 'sb_portfolio_theme_variant';
export const LAST_DARK_VARIANT_STORAGE_KEY = 'sb_portfolio_last_dark_variant';
export const LAST_LIGHT_VARIANT_STORAGE_KEY = 'sb_portfolio_last_light_variant';

export const THEME_VARIANTS: readonly ThemeVariantMeta[] = [
  {
    id: 'signal',
    label: 'Signal Console',
    shortLabel: 'Signal',
    description: 'High-contrast charcoal build log with signal orange and live mint',
    mode: 'dark',
    canvasHex: '#07080B',
    accentHex: '#FF5B2E',
    secondaryAccentHex: '#7CF4D2',
  },
  {
    id: 'paper',
    label: 'Warm Paper',
    shortLabel: 'Paper',
    description: 'Crisp editorial off-white sheet with deep ink and signal accents',
    mode: 'light',
    canvasHex: '#F5F2EA',
    accentHex: '#FF5B2E',
    secondaryAccentHex: '#0E6B56',
  },
  {
    id: 'omega-dark',
    label: 'Omega Dark',
    shortLabel: 'Omega',
    description: 'Deep-space indigo and cyan engineering aesthetic',
    mode: 'dark',
    canvasHex: '#030712',
    accentHex: '#6366f1',
    secondaryAccentHex: '#22d3ee',
  },
  {
    id: 'neural-light',
    label: 'Neural Light',
    shortLabel: 'Neural',
    description: 'Bright high-contrast technical studio workspace',
    mode: 'light',
    canvasHex: '#f8fafc',
    accentHex: '#4f46e5',
    secondaryAccentHex: '#0e7490',
  },
  {
    id: 'midnight',
    label: 'Quantum Midnight',
    shortLabel: 'Midnight',
    description: 'Executive cobalt and slate-blue engineering theme',
    mode: 'dark',
    canvasHex: '#060c18',
    accentHex: '#3b82f6',
    secondaryAccentHex: '#7dd3fc',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    shortLabel: 'Aurora',
    description: 'Atmospheric teal and emerald spectral depth',
    mode: 'dark',
    canvasHex: '#031012',
    accentHex: '#14b8a6',
    secondaryAccentHex: '#34d399',
  },
  {
    id: 'cosmic-blue',
    label: 'Cosmic Blue',
    shortLabel: 'Cosmic',
    description: 'Celestial sapphire and luminous sky-blue engineering palette',
    mode: 'dark',
    canvasHex: '#030916',
    accentHex: '#0284c7',
    secondaryAccentHex: '#38bdf8',
  },
  {
    id: 'monochrome',
    label: 'Obsidian',
    shortLabel: 'Obsidian',
    description: 'Minimal high-contrast monochrome engineering palette',
    mode: 'dark',
    canvasHex: '#09090b',
    accentHex: '#e4e4e7',
    secondaryAccentHex: '#a1a1aa',
  },
] as const;

const THEME_VARIANT_MAP: Record<ThemeVariant, ThemeVariantMeta> = THEME_VARIANTS.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<ThemeVariant, ThemeVariantMeta>
);

export function isValidThemeVariant(value: unknown): value is ThemeVariant {
  return typeof value === 'string' && value in THEME_VARIANT_MAP;
}

export function getThemeVariantMeta(variant: ThemeVariant): ThemeVariantMeta {
  return THEME_VARIANT_MAP[variant] ?? THEME_VARIANT_MAP['omega-dark'];
}

export function isDarkThemeVariant(variant: ThemeVariant): boolean {
  return getThemeVariantMeta(variant).mode === 'dark';
}

export function getThemeModeForVariant(variant: ThemeVariant): ThemeMode {
  return getThemeVariantMeta(variant).mode;
}

export function resolveThemeVariantFromLegacy(
  savedVariant: string | null | undefined,
  savedLegacyMode: string | null | undefined,
  prefersLight = false
): ThemeVariant {
  if (isValidThemeVariant(savedVariant)) {
    return savedVariant;
  }
  if (savedLegacyMode === 'light') {
    return 'neural-light';
  }
  if (savedLegacyMode === 'dark') {
    return 'omega-dark';
  }
  return prefersLight ? 'neural-light' : 'omega-dark';
}

export function resolveThemeVariantFromInput(raw: string): ThemeVariant | null {
  const normalized = raw.trim().toLowerCase().replace(/_/g, '-');
  if (isValidThemeVariant(normalized)) return normalized;
  if (normalized === 'default' || normalized === 'dark' || normalized === 'omega') return 'omega-dark';
  if (normalized === 'light' || normalized === 'neural') return 'neural-light';
  if (normalized === 'console' || normalized === 'signal-dark' || normalized === 'orange') return 'signal';
  if (normalized === 'editorial' || normalized === 'warm-light' || normalized === 'warm') return 'paper';
  if (normalized === 'slate' || normalized === 'navy' || normalized === 'quantum' || normalized === 'quantum-midnight') return 'midnight';
  if (normalized === 'teal' || normalized === 'emerald') return 'aurora';
  if (normalized === 'cosmic' || normalized === 'cosmic-blue' || normalized === 'blue' || normalized === 'celestial' || normalized === 'sapphire') return 'cosmic-blue';
  if (normalized === 'mono' || normalized === 'neutral' || normalized === 'minimal' || normalized === 'obsidian') return 'monochrome';
  return null;
}

export function getInitialThemeVariant(): ThemeVariant {
  if (typeof window === 'undefined') {
    return 'omega-dark';
  }
  let savedVariant: string | null = null;
  let savedLegacy: string | null = null;
  try {
    savedVariant = localStorage.getItem(THEME_VARIANT_STORAGE_KEY);
    savedLegacy = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // LocalStorage unavailable
  }
  let prefersLight = false;
  try {
    prefersLight =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: light)').matches;
  } catch {
    // matchMedia unavailable
  }
  return resolveThemeVariantFromLegacy(savedVariant, savedLegacy, prefersLight);
}

export function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'dark';
  }
  return getThemeModeForVariant(getInitialThemeVariant());
}

export function getSavedLastDarkVariant(): ThemeVariant {
  if (typeof window === 'undefined') {
    return 'omega-dark';
  }
  try {
    const saved = localStorage.getItem(LAST_DARK_VARIANT_STORAGE_KEY);
    if (isValidThemeVariant(saved) && isDarkThemeVariant(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage failures
  }
  return 'omega-dark';
}

export function getSavedLastLightVariant(): ThemeVariant {
  if (typeof window === 'undefined') {
    return 'neural-light';
  }
  try {
    const saved = localStorage.getItem(LAST_LIGHT_VARIANT_STORAGE_KEY);
    if (isValidThemeVariant(saved) && !isDarkThemeVariant(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage failures
  }
  return 'neural-light';
}

export function applyThemeVariantToDocument(variant: ThemeVariant): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const mode = getThemeModeForVariant(variant);
  root.setAttribute('data-theme', variant);
  if (mode === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.add('light');
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  applyThemeVariantToDocument(theme === 'light' ? 'neural-light' : 'omega-dark');
}

export function saveThemeVariantPreference(variant: ThemeVariant): void {
  const mode = getThemeModeForVariant(variant);
  try {
    localStorage.setItem(THEME_VARIANT_STORAGE_KEY, variant);
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    if (mode === 'dark') {
      localStorage.setItem(LAST_DARK_VARIANT_STORAGE_KEY, variant);
    } else {
      localStorage.setItem(LAST_LIGHT_VARIANT_STORAGE_KEY, variant);
    }
  } catch {
    // Ignore storage quota / incognito restrictions
  }
  applyThemeVariantToDocument(variant);
}

export function saveThemePreference(theme: ThemeMode): void {
  saveThemeVariantPreference(theme === 'light' ? getSavedLastLightVariant() : getSavedLastDarkVariant());
}
