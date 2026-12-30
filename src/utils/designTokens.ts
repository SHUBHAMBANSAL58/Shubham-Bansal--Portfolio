import type {
  AnimationIntensity,
  BackgroundMode,
  CmsDesignSettings,
  DesignFontFamily,
  DesignHeadingFont,
  ThreeScenePreset,
} from '../types/cms';

export const BACKGROUND_MODE_OPTIONS: ReadonlyArray<{
  id: BackgroundMode;
  label: string;
  description: string;
}> = [
  { id: 'cosmic', label: 'Nexus Cosmos', description: 'Deep ambient nebula glow paired with the 3D shader core.' },
  { id: 'aurora', label: 'Aurora Flow', description: 'Fluid low-saturation northern light bands in GPU motion.' },
  { id: 'neural', label: 'Neural Space', description: 'Subtle constellation mesh nodes linked behind content.' },
  { id: 'geometry', label: 'Digital Architecture', description: 'Precision architectural orbital wireframe centerpiece.' },
  { id: 'grid', label: 'Coordinate Grid', description: 'Clean perspective horizon grid with crisp engineering lines.' },
  { id: 'holographic', label: 'Holographic Dimension', description: 'Obsidian prism refraction beams paired with iridescent depth layers.' },
  { id: 'crystal', label: 'Crystal Atmosphere', description: 'Faceted crystalline geometry with gentle prismatic caustic light.' },
  { id: 'obsidian', label: 'Obsidian Minimal', description: 'Ultra-deep matte obsidian depth with micro horizon highlights.' },
  { id: 'particle_universe', label: 'Particle Universe', description: 'Multi-layer depth starfield with subtle energy pulse clusters.' },
  { id: 'minimal', label: 'Pure Professional', description: 'Pure distraction-free matte canvas with zero background motion.' },
];

export const THREE_SCENE_PRESET_OPTIONS: ReadonlyArray<{
  id: ThreeScenePreset;
  label: string;
  description: string;
}> = [
  { id: 'orbital_core', label: 'Orbital Core', description: 'Sculpted harmonic Fresnel sphere with dual machined gimbals and energy ribbon.' },
  { id: 'neural_lattice', label: 'Neural Lattice', description: 'Layered crystalline geodesic matrix with orbiting satellites.' },
  { id: 'prism_monolith', label: 'Prism Monolith', description: 'Architectural faceted crystal monolith & radial diffraction halo.' },
  { id: 'nexus_helix', label: 'Nexus Helix', description: 'Parametric double-helical torus sculpture with iridescent Fresnel core.' },
];

export const DEFAULT_DESIGN_SETTINGS: CmsDesignSettings = {
  primaryColor: '#4f46e5',
  secondaryColor: '#06b6d4',
  accentColor: '#818cf8',
  defaultTheme: 'dark',
  cardRadius: 'rounded',
  cardStyle: 'glass',
  fontFamily: 'Plus Jakarta Sans',
  headingFont: 'Space Grotesk',
  fontScale: 'standard',
  spacingDensity: 'normal',
  buttonStyle: 'rounded',
  disableHeavyAnimations: false,
  enableThreeBackground: true,
  animationIntensity: 'full',
  backgroundMode: 'cosmic',
  threeScenePreset: 'orbital_core',
  auroraIntensity: 75,
  particleIntensity: 75,
  showBackgroundGrid: true,
  enableCursorLighting: true,
  enableCardTilt: true,
  enableScrollEffects: true,
  presetId: 'nebula-indigo',
};

export interface DesignPresetDefinition {
  id: string;
  name: string;
  subtitle: string;
  badgeLabel: string;
  patch: Partial<CmsDesignSettings>;
}

export const DESIGN_PRESETS: DesignPresetDefinition[] = [
  {
    id: 'nebula-indigo',
    name: 'Cosmic Premium',
    subtitle: 'Signature futuristic dark glass with indigo & cyan energy.',
    badgeLabel: 'Flagship',
    patch: {
      presetId: 'nebula-indigo',
      primaryColor: '#4f46e5',
      secondaryColor: '#06b6d4',
      accentColor: '#818cf8',
      defaultTheme: 'dark',
      cardRadius: 'rounded',
      cardStyle: 'glass',
      fontFamily: 'Plus Jakarta Sans',
      headingFont: 'Space Grotesk',
      buttonStyle: 'rounded',
      spacingDensity: 'normal',
      animationIntensity: 'full',
      backgroundMode: 'cosmic',
      threeScenePreset: 'orbital_core',
      auroraIntensity: 75,
      particleIntensity: 75,
      showBackgroundGrid: true,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'aurora-studio',
    name: 'Aurora Studio',
    subtitle: 'Drifting emerald-cyan atmospheric curtains over deep obsidian.',
    badgeLabel: 'Fluid Motion',
    patch: {
      presetId: 'aurora-studio',
      primaryColor: '#0d9488',
      secondaryColor: '#38bdf8',
      accentColor: '#2dd4bf',
      defaultTheme: 'dark',
      cardRadius: 'rounded',
      cardStyle: 'glass',
      fontFamily: 'Plus Jakarta Sans',
      headingFont: 'Space Grotesk',
      buttonStyle: 'rounded',
      spacingDensity: 'normal',
      animationIntensity: 'full',
      backgroundMode: 'aurora',
      threeScenePreset: 'orbital_core',
      auroraIntensity: 90,
      particleIntensity: 65,
      showBackgroundGrid: false,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'holographic-space',
    name: 'Holographic Space',
    subtitle: 'Obsidian aurora refraction with crisp cyan-violet prism geometry.',
    badgeLabel: 'Holographic',
    patch: {
      presetId: 'holographic-space',
      primaryColor: '#6366f1',
      secondaryColor: '#06b6d4',
      accentColor: '#c084fc',
      defaultTheme: 'dark',
      cardRadius: 'rounded',
      cardStyle: 'glass',
      fontFamily: 'Plus Jakarta Sans',
      headingFont: 'Space Grotesk',
      buttonStyle: 'rounded',
      spacingDensity: 'normal',
      animationIntensity: 'full',
      backgroundMode: 'holographic',
      threeScenePreset: 'prism_monolith',
      auroraIntensity: 85,
      particleIntensity: 80,
      showBackgroundGrid: true,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'neural-tech',
    name: 'Neural Tech',
    subtitle: 'Connected constellation mesh with electric violet & cyan vectors.',
    badgeLabel: 'AI / Systems',
    patch: {
      presetId: 'neural-tech',
      primaryColor: '#6366f1',
      secondaryColor: '#22d3ee',
      accentColor: '#a5b4fc',
      defaultTheme: 'dark',
      cardRadius: 'medium',
      cardStyle: 'bordered',
      fontFamily: 'Inter',
      headingFont: 'Space Grotesk',
      buttonStyle: 'rounded',
      spacingDensity: 'normal',
      animationIntensity: 'balanced',
      backgroundMode: 'neural',
      threeScenePreset: 'neural_lattice',
      auroraIntensity: 55,
      particleIntensity: 95,
      showBackgroundGrid: false,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'midnight-glass',
    name: 'Midnight Glass',
    subtitle: 'Frosted translucent panes paired with architectural 3D geometry.',
    badgeLabel: 'Spatial',
    patch: {
      presetId: 'midnight-glass',
      primaryColor: '#3b82f6',
      secondaryColor: '#06b6d4',
      accentColor: '#93c5fd',
      defaultTheme: 'dark',
      cardRadius: 'rounded',
      cardStyle: 'glass',
      fontFamily: 'DM Sans',
      headingFont: 'Space Grotesk',
      buttonStyle: 'pill',
      spacingDensity: 'spacious',
      animationIntensity: 'balanced',
      backgroundMode: 'geometry',
      threeScenePreset: 'prism_monolith',
      auroraIntensity: 60,
      particleIntensity: 55,
      showBackgroundGrid: true,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'future-architecture',
    name: 'Future Architecture',
    subtitle: 'Precision coordinate horizon grid with crisp technical telemetry.',
    badgeLabel: 'Systems Grid',
    patch: {
      presetId: 'future-architecture',
      primaryColor: '#0284c7',
      secondaryColor: '#14b8a6',
      accentColor: '#38bdf8',
      defaultTheme: 'dark',
      cardRadius: 'sharp',
      cardStyle: 'bordered',
      fontFamily: 'Inter',
      headingFont: 'Space Grotesk',
      buttonStyle: 'square',
      spacingDensity: 'compact',
      animationIntensity: 'balanced',
      backgroundMode: 'grid',
      threeScenePreset: 'prism_monolith',
      auroraIntensity: 45,
      particleIntensity: 50,
      showBackgroundGrid: true,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'editorial-minimal',
    name: 'Editorial Minimal',
    subtitle: 'Distraction-free matte dark reading surface focused on typography.',
    badgeLabel: 'Zero Noise',
    patch: {
      presetId: 'editorial-minimal',
      primaryColor: '#4f46e5',
      secondaryColor: '#38bdf8',
      accentColor: '#c7d2fe',
      defaultTheme: 'dark',
      cardRadius: 'medium',
      cardStyle: 'solid',
      fontFamily: 'DM Sans',
      headingFont: 'Plus Jakarta Sans',
      buttonStyle: 'rounded',
      spacingDensity: 'spacious',
      animationIntensity: 'minimal',
      backgroundMode: 'minimal',
      threeScenePreset: 'neural_lattice',
      auroraIntensity: 0,
      particleIntensity: 0,
      showBackgroundGrid: false,
      disableHeavyAnimations: true,
      enableThreeBackground: false,
    },
  },
  {
    id: 'daylight-studio',
    name: 'Clean Professional',
    subtitle: 'Crisp daylight light canvas engineered for rapid recruiter scanning.',
    badgeLabel: 'Light Editorial',
    patch: {
      presetId: 'daylight-studio',
      primaryColor: '#4338ca',
      secondaryColor: '#0e7490',
      accentColor: '#6366f1',
      defaultTheme: 'light',
      cardRadius: 'sharp',
      cardStyle: 'bordered',
      fontFamily: 'Inter',
      headingFont: 'Plus Jakarta Sans',
      buttonStyle: 'square',
      spacingDensity: 'normal',
      animationIntensity: 'minimal',
      backgroundMode: 'minimal',
      threeScenePreset: 'neural_lattice',
      auroraIntensity: 20,
      particleIntensity: 20,
      showBackgroundGrid: false,
      disableHeavyAnimations: true,
      enableThreeBackground: true,
    },
  },
  {
    id: 'cyber-telemetry',
    name: 'Cyber Telemetry',
    subtitle: 'High-contrast cyan terminal borders and compact engineering density.',
    badgeLabel: 'Telemetry',
    patch: {
      presetId: 'cyber-telemetry',
      primaryColor: '#0891b2',
      secondaryColor: '#38bdf8',
      accentColor: '#22d3ee',
      defaultTheme: 'dark',
      cardRadius: 'medium',
      cardStyle: 'bordered',
      fontFamily: 'Inter',
      headingFont: 'Space Grotesk',
      buttonStyle: 'square',
      spacingDensity: 'compact',
      animationIntensity: 'balanced',
      backgroundMode: 'grid',
      threeScenePreset: 'neural_lattice',
      auroraIntensity: 55,
      particleIntensity: 75,
      showBackgroundGrid: true,
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
  {
    id: 'obsidian-architect',
    name: 'Obsidian Architect',
    subtitle: 'Solid slate surfaces with restrained steel-blue structural accents.',
    badgeLabel: 'Monolith',
    patch: {
      presetId: 'obsidian-architect',
      primaryColor: '#334155',
      secondaryColor: '#0284c7',
      accentColor: '#94a3b8',
      defaultTheme: 'dark',
      cardRadius: 'medium',
      cardStyle: 'solid',
      fontFamily: 'DM Sans',
      headingFont: 'Space Grotesk',
      buttonStyle: 'rounded',
      spacingDensity: 'spacious',
      animationIntensity: 'balanced',
      backgroundMode: 'obsidian',
      threeScenePreset: 'prism_monolith',
      disableHeavyAnimations: false,
      enableThreeBackground: true,
    },
  },
];

export const DESIGN_FONT_OPTIONS: DesignFontFamily[] = [
  'Plus Jakarta Sans',
  'Inter',
  'Poppins',
  'DM Sans',
  'Space Grotesk',
];

export const DESIGN_HEADING_OPTIONS: DesignHeadingFont[] = [
  'Space Grotesk',
  'Plus Jakarta Sans',
  'Inter',
  'Poppins',
];

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return fallback;
  if (trimmed.length === 4) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return trimmed.toLowerCase();
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const safe = sanitizeHexColor(hex, '#4f46e5');
  const num = parseInt(safe.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function getCardRadiusPx(radius: CmsDesignSettings['cardRadius']): string {
  if (radius === 'sharp') return '0.25rem';
  if (radius === 'medium') return '0.625rem';
  return '1rem';
}

export function getButtonRadiusPx(style: CmsDesignSettings['buttonStyle']): string {
  if (style === 'square') return '0.25rem';
  if (style === 'pill') return '9999px';
  return '0.5rem';
}

export function getFontScaleMultiplier(scale: CmsDesignSettings['fontScale']): number {
  if (scale === 'compact') return 0.94;
  if (scale === 'comfortable') return 1.07;
  return 1;
}

export function getSectionPaddingY(density: CmsDesignSettings['spacingDensity']): string {
  if (density === 'compact') return '3.75rem';
  if (density === 'spacious') return '7.25rem';
  return '5.75rem';
}

export function resolveDesignAnimationIntensity(
  settings: Pick<CmsDesignSettings, 'animationIntensity' | 'disableHeavyAnimations'>
): AnimationIntensity {
  if (
    settings.animationIntensity === 'full' ||
    settings.animationIntensity === 'balanced' ||
    settings.animationIntensity === 'minimal' ||
    settings.animationIntensity === 'off'
  ) {
    return settings.animationIntensity;
  }
  return settings.disableHeavyAnimations ? 'minimal' : 'full';
}

export function resolveDesignBackgroundMode(
  settings: Pick<CmsDesignSettings, 'backgroundMode'>
): BackgroundMode {
  if (
    settings.backgroundMode === 'cosmic' ||
    settings.backgroundMode === 'aurora' ||
    settings.backgroundMode === 'neural' ||
    settings.backgroundMode === 'geometry' ||
    settings.backgroundMode === 'grid' ||
    settings.backgroundMode === 'holographic' ||
    settings.backgroundMode === 'crystal' ||
    settings.backgroundMode === 'obsidian' ||
    settings.backgroundMode === 'particle_universe' ||
    settings.backgroundMode === 'minimal'
  ) {
    return settings.backgroundMode;
  }
  return 'cosmic';
}

export function resolveThreeScenePreset(
  settings: Pick<CmsDesignSettings, 'threeScenePreset'>
): ThreeScenePreset {
  if (
    settings.threeScenePreset === 'orbital_core' ||
    settings.threeScenePreset === 'neural_lattice' ||
    settings.threeScenePreset === 'prism_monolith' ||
    settings.threeScenePreset === 'nexus_helix'
  ) {
    return settings.threeScenePreset;
  }
  return 'orbital_core';
}

export function clampDesignPercentage(val: number | undefined, fallback = 75): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function computeDesignCssVariables(
  settings: CmsDesignSettings,
  isDark: boolean
): Record<string, string> {
  const primary = sanitizeHexColor(settings.primaryColor, DEFAULT_DESIGN_SETTINGS.primaryColor);
  const secondary = sanitizeHexColor(settings.secondaryColor, DEFAULT_DESIGN_SETTINGS.secondaryColor);
  const accent = sanitizeHexColor(settings.accentColor, DEFAULT_DESIGN_SETTINGS.accentColor);
  const primaryHover = adjustHexBrightness(primary, 0.86);

  const bodyFont = DESIGN_FONT_OPTIONS.includes(settings.fontFamily)
    ? settings.fontFamily
    : DEFAULT_DESIGN_SETTINGS.fontFamily;
  const headingFont = DESIGN_HEADING_OPTIONS.includes(settings.headingFont)
    ? settings.headingFont
    : DEFAULT_DESIGN_SETTINGS.headingFont;

  const auroraOpacity = clampDesignPercentage(settings.auroraIntensity, 75) / 100;
  const particleScale = clampDesignPercentage(settings.particleIntensity, 75) / 100;

  const vars: Record<string, string> = {
    '--btn-primary-bg': primary,
    '--btn-primary-hover-bg': primaryHover,
    '--btn-primary-border': primaryHover,
    '--text-accent': isDark ? accent : adjustHexBrightness(primary, 0.78),
    '--text-cyan-accent': isDark ? secondary : adjustHexBrightness(secondary, 0.7),
    '--font-sans': `'${bodyFont}', system-ui, -apple-system, sans-serif`,
    '--font-heading': `'${headingFont}', system-ui, -apple-system, sans-serif`,
    '--cms-card-radius': getCardRadiusPx(settings.cardRadius),
    '--cms-btn-radius': getButtonRadiusPx(settings.buttonStyle),
    '--cms-section-py': getSectionPaddingY(settings.spacingDensity),
    '--cms-font-scale': String(getFontScaleMultiplier(settings.fontScale)),
    '--cms-primary-color': primary,
    '--cms-secondary-color': secondary,
    '--cms-accent-color': accent,
    '--cms-aurora-opacity': String(auroraOpacity),
    '--cms-particle-scale': String(particleScale),
  };

  if (settings.cardStyle === 'solid') {
    vars['--card-bg'] = isDark ? '#0b1224' : '#ffffff';
  } else if (settings.cardStyle === 'bordered') {
    vars['--card-bg'] = isDark ? 'rgba(9, 13, 28, 0.92)' : '#f8fafc';
    vars['--card-border'] = isDark ? accent : primary;
  }

  return vars;
}

const OPTIONAL_GOOGLE_FONT_URLS: Record<string, string> = {
  Inter: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'DM Sans': 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
  Poppins: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap',
};

function ensureOptionalGoogleFontLoaded(fontName?: string): void {
  if (typeof document === 'undefined' || !fontName) return;
  const href = OPTIONAL_GOOGLE_FONT_URLS[fontName];
  if (!href) return;
  const linkId = `lazy-gfont-${fontName.toLowerCase().replace(/\s+/g, '-')}`;
  if (document.getElementById(linkId)) return;
  const link = document.createElement('link');
  link.id = linkId;
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

export function applyDesignSettingsToDocument(
  settings: CmsDesignSettings,
  isDark: boolean,
  effectiveIntensity?: AnimationIntensity,
  highContrastMode = false,
  themeVariant?: string
): void {
  if (typeof document === 'undefined') return;
  ensureOptionalGoogleFontLoaded(settings.fontFamily);
  ensureOptionalGoogleFontLoaded(settings.headingFont);
  const root = document.documentElement;
  const isPresetTheme =
    themeVariant === 'aurora' ||
    themeVariant === 'cosmic-blue' ||
    themeVariant === 'midnight' ||
    themeVariant === 'monochrome';
  const themeOverrideKeys = [
    '--btn-primary-bg',
    '--btn-primary-hover-bg',
    '--btn-primary-border',
    '--text-accent',
    '--text-cyan-accent',
    '--card-bg',
    '--card-border',
  ];
  const vars = computeDesignCssVariables(settings, isDark);
  for (const [k, v] of Object.entries(vars)) {
    if (isPresetTheme && themeOverrideKeys.includes(k)) {
      root.style.removeProperty(k);
    } else {
      root.style.setProperty(k, v);
    }
  }
  if (isPresetTheme) {
    for (const k of themeOverrideKeys) {
      root.style.removeProperty(k);
    }
  }
  root.style.fontSize = `${16 * getFontScaleMultiplier(settings.fontScale)}px`;

  const resolvedMotion = effectiveIntensity ?? resolveDesignAnimationIntensity(settings);
  const resolvedBackground = resolveDesignBackgroundMode(settings);
  root.dataset.motionIntensity = resolvedMotion;
  root.dataset.density = settings.spacingDensity;
  root.dataset.backgroundMode = resolvedBackground;

  if (highContrastMode) {
    root.dataset.accessibilityView = 'true';
  } else {
    delete root.dataset.accessibilityView;
  }

  if (resolvedMotion === 'off' || settings.disableHeavyAnimations) {
    if (resolvedMotion === 'off') {
      root.classList.add('cms-reduce-motion');
    } else {
      root.classList.remove('cms-reduce-motion');
    }
    root.dataset.reduceMotion = 'true';
  } else {
    root.classList.remove('cms-reduce-motion');
    delete root.dataset.reduceMotion;
  }
}

export function resetIndividualDesignField<K extends keyof CmsDesignSettings>(
  current: CmsDesignSettings,
  field: K
): CmsDesignSettings {
  return {
    ...current,
    [field]: DEFAULT_DESIGN_SETTINGS[field],
  };
}
