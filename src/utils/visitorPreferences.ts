import type { AnimationIntensity, BackgroundMode, CmsDesignSettings, ThreeScenePreset } from '../types/cms';
import { clampDesignPercentage, resolveDesignBackgroundMode, resolveThreeScenePreset } from './designTokens';
import { APEX_ENVIRONMENT_PRESETS } from './sceneDirector';

export const VISITOR_APPEARANCE_STORAGE_KEY = 'sb_visitor_appearance_v1';

export type VisitorMotionOverride = 'inherit' | AnimationIntensity;
export type VisitorDensityOverride = 'inherit' | CmsDesignSettings['spacingDensity'];
export type VisitorBackgroundOverride = 'inherit' | BackgroundMode;

export interface VisitorAppearancePreferences {
  motionOverride: VisitorMotionOverride;
  densityOverride: VisitorDensityOverride;
  backgroundOverride: VisitorBackgroundOverride;
  environmentPresetId?: string;
  highContrastMode: boolean;
}

export const DEFAULT_VISITOR_PREFERENCES: VisitorAppearancePreferences = {
  motionOverride: 'inherit',
  densityOverride: 'inherit',
  backgroundOverride: 'inherit',
  environmentPresetId: undefined,
  highContrastMode: false,
};

const VALID_MOTION_OVERRIDES: readonly VisitorMotionOverride[] = [
  'inherit',
  'full',
  'balanced',
  'minimal',
  'off',
];

const VALID_DENSITY_OVERRIDES: readonly VisitorDensityOverride[] = [
  'inherit',
  'compact',
  'normal',
  'spacious',
];

const VALID_BACKGROUND_OVERRIDES: readonly VisitorBackgroundOverride[] = [
  'inherit',
  'cosmic',
  'aurora',
  'holographic',
  'crystal',
  'neural',
  'geometry',
  'grid',
  'obsidian',
  'particle_universe',
  'minimal',
];

export function sanitizeVisitorPreferences(
  input: Partial<VisitorAppearancePreferences> | null | undefined
): VisitorAppearancePreferences {
  const motionOverride =
    input?.motionOverride && VALID_MOTION_OVERRIDES.includes(input.motionOverride)
      ? input.motionOverride
      : 'inherit';
  const densityOverride =
    input?.densityOverride && VALID_DENSITY_OVERRIDES.includes(input.densityOverride)
      ? input.densityOverride
      : 'inherit';
  const backgroundOverride =
    input?.backgroundOverride && VALID_BACKGROUND_OVERRIDES.includes(input.backgroundOverride)
      ? input.backgroundOverride
      : 'inherit';
  const environmentPresetId =
    input?.environmentPresetId &&
    APEX_ENVIRONMENT_PRESETS.some((p) => p.id === input.environmentPresetId)
      ? input.environmentPresetId
      : undefined;
  const highContrastMode = Boolean(input?.highContrastMode);
  return {
    motionOverride,
    densityOverride,
    backgroundOverride,
    environmentPresetId,
    highContrastMode,
  };
}

export function getInitialVisitorPreferences(): VisitorAppearancePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_VISITOR_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(VISITOR_APPEARANCE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VISITOR_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<VisitorAppearancePreferences>;
    return sanitizeVisitorPreferences(parsed);
  } catch {
    return { ...DEFAULT_VISITOR_PREFERENCES };
  }
}

export function saveVisitorPreferences(prefs: VisitorAppearancePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = sanitizeVisitorPreferences(prefs);
    if (
      safe.motionOverride === 'inherit' &&
      safe.densityOverride === 'inherit' &&
      safe.backgroundOverride === 'inherit' &&
      !safe.environmentPresetId &&
      !safe.highContrastMode
    ) {
      window.localStorage.removeItem(VISITOR_APPEARANCE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(VISITOR_APPEARANCE_STORAGE_KEY, JSON.stringify(safe));
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function resolveEffectiveAnimationIntensity(
  cmsDesign: CmsDesignSettings,
  visitorMotion: VisitorMotionOverride,
  prefersReducedMotion = false
): AnimationIntensity {
  if (visitorMotion !== 'inherit' && VALID_MOTION_OVERRIDES.includes(visitorMotion)) {
    return visitorMotion;
  }

  const cmsIntensity: AnimationIntensity =
    cmsDesign.animationIntensity &&
    (cmsDesign.animationIntensity === 'full' ||
      cmsDesign.animationIntensity === 'balanced' ||
      cmsDesign.animationIntensity === 'minimal' ||
      cmsDesign.animationIntensity === 'off')
      ? cmsDesign.animationIntensity
      : cmsDesign.disableHeavyAnimations
        ? 'minimal'
        : 'full';

  if (prefersReducedMotion) {
    return cmsIntensity === 'off' ? 'off' : 'minimal';
  }

  return cmsIntensity;
}

export interface ResolvedDesignRuntime extends CmsDesignSettings {
  effectiveAnimationIntensity: AnimationIntensity;
  effectiveBackgroundMode: BackgroundMode;
  effectiveThreeScenePreset: ThreeScenePreset;
  effectiveAuroraIntensity: number;
  effectiveParticleIntensity: number;
  effectiveShowBackgroundGrid: boolean;
  effectiveEnableCursorLighting: boolean;
  effectiveEnableCardTilt: boolean;
  effectiveEnableScrollEffects: boolean;
  highContrastMode: boolean;
}

export function resolveVisitorEffectiveSettings(
  cmsDesign: CmsDesignSettings,
  visitorPrefs: Partial<VisitorAppearancePreferences>,
  prefersReducedMotion = false
): ResolvedDesignRuntime {
  const safePrefs = sanitizeVisitorPreferences(visitorPrefs);
  const resolvedThreePreset = resolveThreeScenePreset(cmsDesign);

  if (safePrefs.highContrastMode) {
    return {
      ...cmsDesign,
      spacingDensity:
        safePrefs.densityOverride !== 'inherit'
          ? safePrefs.densityOverride
          : cmsDesign.spacingDensity,
      cardStyle: 'solid',
      animationIntensity: 'off',
      backgroundMode: 'minimal',
      disableHeavyAnimations: true,
      enableThreeBackground: false,
      effectiveAnimationIntensity: 'off',
      effectiveBackgroundMode: 'minimal',
      effectiveThreeScenePreset: resolvedThreePreset,
      effectiveAuroraIntensity: 0,
      effectiveParticleIntensity: 0,
      effectiveShowBackgroundGrid: false,
      effectiveEnableCursorLighting: false,
      effectiveEnableCardTilt: false,
      effectiveEnableScrollEffects: false,
      highContrastMode: true,
    };
  }

  const effectiveAnimationIntensity = resolveEffectiveAnimationIntensity(
    cmsDesign,
    safePrefs.motionOverride,
    prefersReducedMotion
  );

  const spacingDensity =
    safePrefs.densityOverride !== 'inherit'
      ? safePrefs.densityOverride
      : cmsDesign.spacingDensity;

  const effectiveBackgroundMode: BackgroundMode =
    safePrefs.backgroundOverride !== 'inherit'
      ? safePrefs.backgroundOverride
      : resolveDesignBackgroundMode(cmsDesign);

  const isOff = effectiveAnimationIntensity === 'off';
  const isMinimalMotion = isOff || effectiveAnimationIntensity === 'minimal';

  return {
    ...cmsDesign,
    spacingDensity,
    animationIntensity: effectiveAnimationIntensity,
    backgroundMode: effectiveBackgroundMode,
    disableHeavyAnimations: isMinimalMotion,
    enableThreeBackground:
      isOff || effectiveBackgroundMode === 'minimal'
        ? false
        : cmsDesign.enableThreeBackground,
    effectiveAnimationIntensity,
    effectiveBackgroundMode,
    effectiveThreeScenePreset: resolvedThreePreset,
    effectiveAuroraIntensity: isOff ? 0 : clampDesignPercentage(cmsDesign.auroraIntensity, 75),
    effectiveParticleIntensity: isOff ? 0 : clampDesignPercentage(cmsDesign.particleIntensity, 75),
    effectiveShowBackgroundGrid: cmsDesign.showBackgroundGrid !== false,
    effectiveEnableCursorLighting: !isMinimalMotion && cmsDesign.enableCursorLighting !== false,
    effectiveEnableCardTilt: !isMinimalMotion && cmsDesign.enableCardTilt !== false,
    effectiveEnableScrollEffects: !isMinimalMotion && cmsDesign.enableScrollEffects !== false,
    highContrastMode: false,
  };
}
