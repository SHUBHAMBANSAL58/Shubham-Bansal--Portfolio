import type {
  VisitorAppearancePreferences,
} from './visitorPreferences';
import type { ThemeVariant } from './theme';

export type AdaptiveRenderProfile = 'ULTRA' | 'BALANCED' | 'ECO' | 'MOBILE';

export interface RenderingCapabilityInput {
  hasWebGPU: boolean;
  webglVersion: 0 | 1 | 2;
  isSoftwareRenderer: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  viewportWidth?: number;
  prefersReducedMotion?: boolean;
}

export interface RenderingCapabilities extends RenderingCapabilityInput {
  profile: AdaptiveRenderProfile;
  summary: string;
  recommendedMotion: 'full' | 'balanced' | 'minimal' | 'off';
}

export type ExperienceModeId =
  | 'cinematic'
  | 'professional'
  | 'interactive'
  | 'low-power'
  | 'accessible';

export interface ExperienceModePreset {
  id: ExperienceModeId;
  label: string;
  description: string;
  themeVariant?: ThemeVariant;
  preferences: Partial<VisitorAppearancePreferences>;
}

export const EXPERIENCE_MODE_PRESETS: readonly ExperienceModePreset[] = [
  {
    id: 'cinematic',
    label: 'Cinematic',
    description: 'Full motion with atmospheric cosmic depth',
    preferences: {
      motionOverride: 'full',
      backgroundOverride: 'cosmic',
      densityOverride: 'normal',
      highContrastMode: false,
    },
  },
  {
    id: 'professional',
    label: 'Professional',
    description: 'Calm motion, clean obsidian surface for hiring review',
    themeVariant: 'midnight',
    preferences: {
      motionOverride: 'minimal',
      backgroundOverride: 'obsidian',
      densityOverride: 'normal',
      highContrastMode: false,
    },
  },
  {
    id: 'interactive',
    label: 'Interactive',
    description: 'Balanced motion with neural constellation backdrop',
    preferences: {
      motionOverride: 'balanced',
      backgroundOverride: 'neural',
      densityOverride: 'normal',
      highContrastMode: false,
    },
  },
  {
    id: 'low-power',
    label: 'Low-Power',
    description: 'Minimal canvas surface tuned for battery & older GPUs',
    preferences: {
      motionOverride: 'minimal',
      backgroundOverride: 'minimal',
      densityOverride: 'compact',
      highContrastMode: false,
    },
  },
  {
    id: 'accessible',
    label: 'Accessible',
    description: 'High-contrast solid surfaces with motion disabled',
    preferences: {
      motionOverride: 'off',
      backgroundOverride: 'minimal',
      densityOverride: 'spacious',
      highContrastMode: true,
    },
  },
] as const;

export function classifyRenderProfile(input: RenderingCapabilityInput): RenderingCapabilities {
  const {
    hasWebGPU,
    webglVersion,
    isSoftwareRenderer,
    deviceMemoryGb,
    hardwareConcurrency,
    viewportWidth,
    prefersReducedMotion,
  } = input;

  if (prefersReducedMotion || isSoftwareRenderer || webglVersion === 0) {
    const reason = prefersReducedMotion
      ? 'Reduced motion active'
      : webglVersion === 0
        ? 'No WebGL context'
        : 'Software renderer';
    return {
      ...input,
      profile: 'ECO',
      recommendedMotion: prefersReducedMotion ? 'minimal' : 'balanced',
      summary: `${reason} · ${hasWebGPU ? 'WebGPU detected' : webglVersion === 2 ? 'WebGL2' : webglVersion === 1 ? 'WebGL1' : 'SVG fallback'}`,
    };
  }

  if (viewportWidth !== undefined && viewportWidth < 768) {
    return {
      ...input,
      profile: 'MOBILE',
      recommendedMotion: 'balanced',
      summary: `Mobile viewport · ${webglVersion === 2 ? 'WebGL2' : 'WebGL1'}${hasWebGPU ? ' + WebGPU' : ''}`,
    };
  }

  const lowMem = deviceMemoryGb !== undefined && deviceMemoryGb <= 4;
  const lowCores = hardwareConcurrency !== undefined && hardwareConcurrency <= 4;

  if (lowMem || lowCores || webglVersion === 1) {
    return {
      ...input,
      profile: 'BALANCED',
      recommendedMotion: 'balanced',
      summary: `Adaptive balanced · ${webglVersion === 2 ? 'WebGL2' : 'WebGL1'}${hasWebGPU ? ' + WebGPU' : ''}`,
    };
  }

  return {
    ...input,
    profile: 'ULTRA',
    recommendedMotion: 'full',
    summary: `Hardware GPU · ${webglVersion === 2 ? 'WebGL2' : 'WebGL1'}${hasWebGPU ? ' + WebGPU' : ''}`,
  };
}

export function detectRenderingCapabilities(): RenderingCapabilities {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return classifyRenderProfile({
      hasWebGPU: false,
      webglVersion: 0,
      isSoftwareRenderer: false,
    });
  }

  const nav = navigator as Navigator & {
    gpu?: unknown;
    deviceMemory?: number;
  };
  const hasWebGPU = Boolean(nav.gpu);
  const prefersReducedMotion = Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );

  let webglVersion: 0 | 1 | 2 = 0;
  let isSoftwareRenderer = false;

  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2', { powerPreference: 'low-power' });
    const gl = gl2 || canvas.getContext('webgl', { powerPreference: 'low-power' });
    if (gl2) {
      webglVersion = 2;
    } else if (gl) {
      webglVersion = 1;
    }
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareRenderer = /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererName);
      }
      const loseExt = gl.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    }
  } catch {
    webglVersion = 0;
  }

  return classifyRenderProfile({
    hasWebGPU,
    webglVersion,
    isSoftwareRenderer,
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined,
    hardwareConcurrency:
      typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : undefined,
    viewportWidth: window.innerWidth,
    prefersReducedMotion,
  });
}

export function matchesExperiencePreset(
  preset: ExperienceModePreset,
  prefs: VisitorAppearancePreferences
): boolean {
  if (preset.preferences.highContrastMode) {
    return prefs.highContrastMode;
  }
  if (prefs.highContrastMode) return false;
  return (
    (preset.preferences.motionOverride === undefined ||
      prefs.motionOverride === preset.preferences.motionOverride) &&
    (preset.preferences.backgroundOverride === undefined ||
      prefs.backgroundOverride === preset.preferences.backgroundOverride) &&
    (preset.preferences.densityOverride === undefined ||
      prefs.densityOverride === preset.preferences.densityOverride)
  );
}
