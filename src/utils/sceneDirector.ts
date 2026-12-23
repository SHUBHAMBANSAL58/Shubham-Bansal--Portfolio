import type { BackgroundMode } from '../types/cms';

export type SceneEnvironmentState =
  | 'hero'
  | 'projects'
  | 'technology'
  | 'architecture'
  | 'atmospheric'
  | 'minimal';

export interface SceneDirectorTarget {
  state: SceneEnvironmentState;
  cameraXOffset: number;
  cameraYOffset: number;
  morphWeight: number;
  rotationSpeedScale: number;
  shaderPulseBoost: number;
  rimHexDark: string;
  rimHexLight: string;
  helixOpacityScale: number;
}

const STATE_TARGETS: Record<SceneEnvironmentState, SceneDirectorTarget> = {
  hero: {
    state: 'hero',
    cameraXOffset: 0,
    cameraYOffset: 0,
    morphWeight: 0.2,
    rotationSpeedScale: 1.0,
    shaderPulseBoost: 0.15,
    rimHexDark: '#22d3ee',
    rimHexLight: '#0e7490',
    helixOpacityScale: 1.0,
  },
  projects: {
    state: 'projects',
    cameraXOffset: 3.5,
    cameraYOffset: -1.8,
    morphWeight: 0.65,
    rotationSpeedScale: 1.15,
    shaderPulseBoost: 0.35,
    rimHexDark: '#38bdf8',
    rimHexLight: '#0284c7',
    helixOpacityScale: 1.12,
  },
  technology: {
    state: 'technology',
    cameraXOffset: -2.8,
    cameraYOffset: 1.2,
    morphWeight: 0.85,
    rotationSpeedScale: 1.25,
    shaderPulseBoost: 0.45,
    rimHexDark: '#2dd4bf',
    rimHexLight: '#0f766e',
    helixOpacityScale: 1.18,
  },
  architecture: {
    state: 'architecture',
    cameraXOffset: 1.6,
    cameraYOffset: -2.4,
    morphWeight: 1.0,
    rotationSpeedScale: 0.9,
    shaderPulseBoost: 0.3,
    rimHexDark: '#c084fc',
    rimHexLight: '#6d28d9',
    helixOpacityScale: 1.25,
  },
  atmospheric: {
    state: 'atmospheric',
    cameraXOffset: -1.2,
    cameraYOffset: 0.8,
    morphWeight: 0.4,
    rotationSpeedScale: 0.72,
    shaderPulseBoost: 0.2,
    rimHexDark: '#818cf8',
    rimHexLight: '#4338ca',
    helixOpacityScale: 0.88,
  },
  minimal: {
    state: 'minimal',
    cameraXOffset: 0,
    cameraYOffset: 0,
    morphWeight: 0.0,
    rotationSpeedScale: 0.2,
    shaderPulseBoost: 0.0,
    rimHexDark: '#94a3b8',
    rimHexLight: '#475569',
    helixOpacityScale: 0.35,
  },
};

export function resolveSceneStateForSection(
  sectionId: string,
  backgroundMode: BackgroundMode
): SceneEnvironmentState {
  if (backgroundMode === 'minimal' || backgroundMode === 'obsidian') {
    return 'minimal';
  }
  if (backgroundMode === 'holographic' || backgroundMode === 'crystal') {
    if (sectionId === 'projects' || sectionId === 'github') return 'architecture';
  }
  switch (sectionId) {
    case 'home':
      return 'hero';
    case 'projects':
    case 'github':
    case 'activity':
      return 'projects';
    case 'skills':
    case 'certificates':
      return 'technology';
    case 'experience':
    case 'journey':
    case 'education':
      return 'architecture';
    case 'about':
    case 'achievements':
    case 'contact':
      return 'atmospheric';
    default:
      return 'hero';
  }
}

export function getSceneDirectorTarget(
  sectionId: string,
  backgroundMode: BackgroundMode
): SceneDirectorTarget {
  const state = resolveSceneStateForSection(sectionId, backgroundMode);
  return STATE_TARGETS[state];
}

export function lerpSceneScalar(current: number, target: number, alpha = 0.05): number {
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  return current + (target - current) * safeAlpha;
}

export interface ApexEnvironmentPreset {
  id: string;
  label: string;
  backgroundMode: BackgroundMode;
  description: string;
  fluidStrength: number;
  warpScale: number;
  driftSpeed: number;
}

export const APEX_ENVIRONMENT_PRESETS: readonly ApexEnvironmentPreset[] = [
  {
    id: 'cosmic-origin',
    label: 'Cosmic Origin',
    backgroundMode: 'cosmic',
    description: 'Deep orbital starfield with soft procedural horizon atmosphere.',
    fluidStrength: 0.38,
    warpScale: 1.6,
    driftSpeed: 0.65,
  },
  {
    id: 'neural-infinity',
    label: 'Neural Infinity',
    backgroundMode: 'neural',
    description: 'Connected node topology with animated signal packets along edges.',
    fluidStrength: 0.32,
    warpScale: 1.45,
    driftSpeed: 0.55,
  },
  {
    id: 'quantum-geometry',
    label: 'Quantum Geometry',
    backgroundMode: 'geometry',
    description: 'Precision drafting arcs, parametric curves, and architectural contours.',
    fluidStrength: 0.24,
    warpScale: 1.35,
    driftSpeed: 0.4,
  },
  {
    id: 'aurora-flow',
    label: 'Aurora Flow',
    backgroundMode: 'aurora',
    description: 'Layered domain-warped ribbons synchronized to the active theme palette.',
    fluidStrength: 0.78,
    warpScale: 2.1,
    driftSpeed: 0.9,
  },
  {
    id: 'crystal-dimension',
    label: 'Crystal Dimension',
    backgroundMode: 'crystal',
    description: 'Faceted atmospheric caustics paired with crystalline orbital geometry.',
    fluidStrength: 0.62,
    warpScale: 1.9,
    driftSpeed: 0.72,
  },
  {
    id: 'obsidian-architecture',
    label: 'Obsidian Architecture',
    backgroundMode: 'obsidian',
    description: 'Quiet high-contrast reading surface with precision hairline depth.',
    fluidStrength: 0.0,
    warpScale: 1.0,
    driftSpeed: 0.0,
  },
  {
    id: 'infinite-orbit',
    label: 'Infinite Orbit',
    backgroundMode: 'particle_universe',
    description: 'Expansive multi-layer orbital universe with balanced depth parallax.',
    fluidStrength: 0.52,
    warpScale: 1.75,
    driftSpeed: 0.8,
  },
  {
    id: 'digital-phenomena',
    label: 'Digital Phenomena',
    backgroundMode: 'holographic',
    description: 'Iridescent refraction planes with elevated spatial fluid turbulence.',
    fluidStrength: 0.72,
    warpScale: 2.45,
    driftSpeed: 1.05,
  },
  {
    id: 'topographic-space',
    label: 'Topographic Space',
    backgroundMode: 'grid',
    description: 'Vanishing-point horizon matrix with low-turbulence ambient depth.',
    fluidStrength: 0.2,
    warpScale: 1.25,
    driftSpeed: 0.35,
  },
  {
    id: 'nebula-dream',
    label: 'Nebula Dream',
    backgroundMode: 'cosmic',
    description: 'Soft atmospheric clouds with slow harmonic gradient transitions.',
    fluidStrength: 0.68,
    warpScale: 1.95,
    driftSpeed: 0.5,
  },
  {
    id: 'liquid-quantum',
    label: 'Liquid Quantum',
    backgroundMode: 'aurora',
    description: 'High-turbulence procedural domain-warped shader field.',
    fluidStrength: 0.88,
    warpScale: 2.6,
    driftSpeed: 1.1,
  },
  {
    id: 'silent-dimension',
    label: 'Silent Dimension',
    backgroundMode: 'minimal',
    description: 'Ultra-minimal calm surface with zero continuous ambient motion.',
    fluidStrength: 0.0,
    warpScale: 1.0,
    driftSpeed: 0.0,
  },
] as const;

export interface ShaderBackdropWeights {
  fluidStrength: number;
  warpScale: number;
  driftSpeed: number;
}

export function getShaderBackdropWeights(backgroundMode: BackgroundMode): ShaderBackdropWeights {
  if (backgroundMode === 'minimal' || backgroundMode === 'obsidian') {
    return { fluidStrength: 0, warpScale: 1, driftSpeed: 0 };
  }
  const match = APEX_ENVIRONMENT_PRESETS.find((p) => p.backgroundMode === backgroundMode);
  if (match) {
    return {
      fluidStrength: match.fluidStrength,
      warpScale: match.warpScale,
      driftSpeed: match.driftSpeed,
    };
  }
  return { fluidStrength: 0.34, warpScale: 1.6, driftSpeed: 0.6 };
}

export function getShaderBackdropWeightsForPreset(
  presetId: string | null | undefined,
  fallbackBackgroundMode: BackgroundMode
): ShaderBackdropWeights {
  if (presetId) {
    const exact = APEX_ENVIRONMENT_PRESETS.find((p) => p.id === presetId);
    if (exact) {
      return {
        fluidStrength: exact.fluidStrength,
        warpScale: exact.warpScale,
        driftSpeed: exact.driftSpeed,
      };
    }
  }
  return getShaderBackdropWeights(fallbackBackgroundMode);
}

