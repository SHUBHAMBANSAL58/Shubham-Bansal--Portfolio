import type { AnimationIntensity, ThreeScenePreset } from '../types/cms';
import type { ThemeVariant } from './theme';

export interface OmegaCorePalette {
  corePrimary: string;
  coreSecondary: string;
  coreAccent: string;
  heartColor: string;
  heartEmissive: string;
  ringOuter: string;
  ringMid: string;
  ringInner: string;
  facetColor: string;
  wireframeColor: string;
  tickColor: string;
  ribbonColorA: string;
  ribbonColorB: string;
  satelliteColors: [string, string, string];
  particleColorA: string;
  particleColorB: string;
  keyLightColor: string;
  rimLightColor: string;
  fillLightColor: string;
  keyIntensity: number;
  rimIntensity: number;
  fillIntensity: number;
  coreOpacity: number;
  ringRoughnessOuter: number;
  ringMetalnessOuter: number;
  ringRoughnessMid: number;
  ringMetalnessMid: number;
  ambientBoost: number;
}

export interface OmegaCoreMotionParams {
  timeScale: number;
  enableDrift: boolean;
  enablePointerParallax: boolean;
  enableDisplacement: boolean;
  particleCount: number;
  satelliteCount: number;
  ringSpeeds: [number, number, number];
}

export interface ResolveOmegaCoreOptions {
  isDark: boolean;
  themeVariant?: ThemeVariant;
  scenePreset: ThreeScenePreset;
  animationIntensity: AnimationIntensity;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  particleScale?: number;
}

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(input: string | undefined, fallback: string): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  return HEX_PATTERN.test(trimmed) ? trimmed : fallback;
}

/**
 * Resolves a cohesive, theme-calibrated color and PBR lighting palette for
 * THE OMEGA CORE sculpture across all 5 visual themes.
 */
export function resolveOmegaCorePalette(options: ResolveOmegaCoreOptions): OmegaCorePalette {
  const { isDark, themeVariant, primaryColor, secondaryColor, accentColor } = options;

  if (themeVariant === 'aurora') {
    return {
      corePrimary: '#0f766e',
      coreSecondary: '#14b8a6',
      coreAccent: '#34d399',
      heartColor: '#ccfbf1',
      heartEmissive: '#14b8a6',
      ringOuter: '#2dd4bf',
      ringMid: '#34d399',
      ringInner: '#5eead4',
      facetColor: '#99f6e4',
      wireframeColor: '#2dd4bf',
      tickColor: '#6ee7b7',
      ribbonColorA: '#14b8a6',
      ribbonColorB: '#34d399',
      satelliteColors: ['#2dd4bf', '#34d399', '#5eead4'],
      particleColorA: '#5eead4',
      particleColorB: '#6ee7b7',
      keyLightColor: '#f0fdfa',
      rimLightColor: '#2dd4bf',
      fillLightColor: '#10b981',
      keyIntensity: 1.55,
      rimIntensity: 1.2,
      fillIntensity: 0.72,
      coreOpacity: 0.62,
      ringRoughnessOuter: 0.24,
      ringMetalnessOuter: 0.86,
      ringRoughnessMid: 0.4,
      ringMetalnessMid: 0.72,
      ambientBoost: 0.36,
    };
  }

  if (themeVariant === 'midnight') {
    return {
      corePrimary: '#1d4ed8',
      coreSecondary: '#3b82f6',
      coreAccent: '#7dd3fc',
      heartColor: '#e2e8f0',
      heartEmissive: '#3b82f6',
      ringOuter: '#60a5fa',
      ringMid: '#7dd3fc',
      ringInner: '#94a3b8',
      facetColor: '#cbd5e1',
      wireframeColor: '#60a5fa',
      tickColor: '#93c5fd',
      ribbonColorA: '#3b82f6',
      ribbonColorB: '#7dd3fc',
      satelliteColors: ['#60a5fa', '#7dd3fc', '#cbd5e1'],
      particleColorA: '#93c5fd',
      particleColorB: '#bae6fd',
      keyLightColor: '#f8fafc',
      rimLightColor: '#7dd3fc',
      fillLightColor: '#2563eb',
      keyIntensity: 1.55,
      rimIntensity: 1.1,
      fillIntensity: 0.68,
      coreOpacity: 0.62,
      ringRoughnessOuter: 0.24,
      ringMetalnessOuter: 0.88,
      ringRoughnessMid: 0.42,
      ringMetalnessMid: 0.72,
      ambientBoost: 0.36,
    };
  }

  if (themeVariant === 'cosmic-blue') {
    return {
      corePrimary: '#0369a1',
      coreSecondary: '#0ea5e9',
      coreAccent: '#7dd3fc',
      heartColor: '#e0f2fe',
      heartEmissive: '#0ea5e9',
      ringOuter: '#38bdf8',
      ringMid: '#60a5fa',
      ringInner: '#7dd3fc',
      facetColor: '#bae6fd',
      wireframeColor: '#38bdf8',
      tickColor: '#7dd3fc',
      ribbonColorA: '#0ea5e9',
      ribbonColorB: '#7dd3fc',
      satelliteColors: ['#38bdf8', '#7dd3fc', '#60a5fa'],
      particleColorA: '#7dd3fc',
      particleColorB: '#bae6fd',
      keyLightColor: '#f0f9ff',
      rimLightColor: '#38bdf8',
      fillLightColor: '#0284c7',
      keyIntensity: 1.58,
      rimIntensity: 1.24,
      fillIntensity: 0.74,
      coreOpacity: 0.64,
      ringRoughnessOuter: 0.22,
      ringMetalnessOuter: 0.88,
      ringRoughnessMid: 0.38,
      ringMetalnessMid: 0.76,
      ambientBoost: 0.38,
    };
  }

  if (themeVariant === 'signal') {
    return {
      corePrimary: '#181C24',
      coreSecondary: '#FF5B2E',
      coreAccent: '#F3F1EA',
      heartColor: '#FF5B2E',
      heartEmissive: '#CC3E18',
      ringOuter: '#F3F1EA',
      ringMid: '#FF5B2E',
      ringInner: '#7CF4D2',
      facetColor: '#E2DFD6',
      wireframeColor: '#8B8F99',
      tickColor: '#FF5B2E',
      ribbonColorA: '#FF5B2E',
      ribbonColorB: '#F3F1EA',
      satelliteColors: ['#FF5B2E', '#F3F1EA', '#7CF4D2'],
      particleColorA: '#F3F1EA',
      particleColorB: '#FF5B2E',
      keyLightColor: '#FFF7F2',
      rimLightColor: '#FF5B2E',
      fillLightColor: '#7CF4D2',
      keyIntensity: 1.55,
      rimIntensity: 1.15,
      fillIntensity: 0.55,
      coreOpacity: 0.72,
      ringRoughnessOuter: 0.24,
      ringMetalnessOuter: 0.88,
      ringRoughnessMid: 0.36,
      ringMetalnessMid: 0.78,
      ambientBoost: 0.35,
    };
  }

  if (themeVariant === 'paper') {
    return {
      corePrimary: '#2E323A',
      coreSecondary: '#FF5B2E',
      coreAccent: '#0B0C0F',
      heartColor: '#FF5B2E',
      heartEmissive: '#B93814',
      ringOuter: '#0B0C0F',
      ringMid: '#FF5B2E',
      ringInner: '#0E6B56',
      facetColor: '#1B1E24',
      wireframeColor: '#595D66',
      tickColor: '#B93814',
      ribbonColorA: '#FF5B2E',
      ribbonColorB: '#0B0C0F',
      satelliteColors: ['#FF5B2E', '#0B0C0F', '#0E6B56'],
      particleColorA: '#0B0C0F',
      particleColorB: '#B93814',
      keyLightColor: '#FFFDF8',
      rimLightColor: '#FF5B2E',
      fillLightColor: '#0E6B56',
      keyIntensity: 1.45,
      rimIntensity: 0.9,
      fillIntensity: 0.55,
      coreOpacity: 0.76,
      ringRoughnessOuter: 0.28,
      ringMetalnessOuter: 0.78,
      ringRoughnessMid: 0.4,
      ringMetalnessMid: 0.72,
      ambientBoost: 0.42,
    };
  }

  if (themeVariant === 'monochrome') {
    return {
      corePrimary: '#27272a',
      coreSecondary: '#71717a',
      coreAccent: '#f4f4f5',
      heartColor: '#fafafa',
      heartEmissive: '#a1a1aa',
      ringOuter: '#d4d4d8',
      ringMid: '#a1a1aa',
      ringInner: '#f4f4f5',
      facetColor: '#e4e4e7',
      wireframeColor: '#a1a1aa',
      tickColor: '#d4d4d8',
      ribbonColorA: '#a1a1aa',
      ribbonColorB: '#fafafa',
      satelliteColors: ['#f4f4f5', '#a1a1aa', '#71717a'],
      particleColorA: '#e4e4e7',
      particleColorB: '#a1a1aa',
      keyLightColor: '#ffffff',
      rimLightColor: '#d4d4d8',
      fillLightColor: '#71717a',
      keyIntensity: 1.6,
      rimIntensity: 1.0,
      fillIntensity: 0.6,
      coreOpacity: 0.66,
      ringRoughnessOuter: 0.2,
      ringMetalnessOuter: 0.92,
      ringRoughnessMid: 0.38,
      ringMetalnessMid: 0.82,
      ambientBoost: 0.38,
    };
  }

  const customPrimary = sanitizeHexColor(primaryColor, isDark ? '#4f46e5' : '#3730a3');
  const customSecondary = sanitizeHexColor(secondaryColor, isDark ? '#06b6d4' : '#0e7490');
  const customAccent = sanitizeHexColor(accentColor, isDark ? '#8b5cf6' : '#4338ca');

  if (isDark) {
    return {
      corePrimary: customPrimary,
      coreSecondary: customSecondary,
      coreAccent: customAccent,
      heartColor: '#e0e7ff',
      heartEmissive: customSecondary,
      ringOuter: '#6366f1',
      ringMid: '#38bdf8',
      ringInner: '#c084fc',
      facetColor: '#a5b4fc',
      wireframeColor: '#818cf8',
      tickColor: '#67e8f9',
      ribbonColorA: customSecondary,
      ribbonColorB: customAccent,
      satelliteColors: ['#818cf8', '#22d3ee', '#c084fc'],
      particleColorA: '#a5b4fc',
      particleColorB: '#67e8f9',
      keyLightColor: '#f8fafc',
      rimLightColor: '#22d3ee',
      fillLightColor: '#8b5cf6',
      keyIntensity: 1.55,
      rimIntensity: 1.15,
      fillIntensity: 0.72,
      coreOpacity: 0.62,
      ringRoughnessOuter: 0.24,
      ringMetalnessOuter: 0.86,
      ringRoughnessMid: 0.42,
      ringMetalnessMid: 0.68,
      ambientBoost: 0.36,
    };
  }

  return {
    corePrimary: customPrimary,
    coreSecondary: customSecondary,
    coreAccent: customAccent,
    heartColor: '#1e1b4b',
    heartEmissive: '#3730a3',
    ringOuter: '#334155',
    ringMid: '#0e7490',
    ringInner: '#4338ca',
    facetColor: '#cbd5e1',
    wireframeColor: '#4338ca',
    tickColor: '#0e7490',
    ribbonColorA: '#0e7490',
    ribbonColorB: '#4338ca',
    satelliteColors: ['#3730a3', '#0e7490', '#6d28d9'],
    particleColorA: '#4338ca',
    particleColorB: '#0891b2',
    keyLightColor: '#ffffff',
    rimLightColor: '#0891b2',
    fillLightColor: '#6366f1',
    keyIntensity: 1.65,
    rimIntensity: 0.9,
    fillIntensity: 0.55,
    coreOpacity: 0.52,
    ringRoughnessOuter: 0.22,
    ringMetalnessOuter: 0.82,
    ringRoughnessMid: 0.48,
    ringMetalnessMid: 0.52,
    ambientBoost: 0.52,
  };
}

/**
 * Maps owner/visitor animation intensity and particle settings to smooth,
 * hardware-friendly motion and instance counts for THE OMEGA CORE.
 */
export function resolveOmegaCoreMotion(options: ResolveOmegaCoreOptions): OmegaCoreMotionParams {
  const { animationIntensity, scenePreset } = options;
  const pScale = Math.max(0.25, Math.min(1.5, options.particleScale ?? 0.75));

  const presetSpeedFactor =
    scenePreset === 'nexus_helix'
      ? 1.08
      : scenePreset === 'neural_lattice'
        ? 0.92
        : scenePreset === 'prism_monolith'
          ? 0.78
          : 1.0;

  if (animationIntensity === 'off') {
    return {
      timeScale: 0,
      enableDrift: false,
      enablePointerParallax: false,
      enableDisplacement: false,
      particleCount: Math.round(48 * pScale),
      satelliteCount: 12,
      ringSpeeds: [0, 0, 0],
    };
  }

  if (animationIntensity === 'minimal') {
    return {
      timeScale: 0.28 * presetSpeedFactor,
      enableDrift: true,
      enablePointerParallax: false,
      enableDisplacement: false,
      particleCount: Math.round(64 * pScale),
      satelliteCount: 12,
      ringSpeeds: [0.06, -0.05, 0.04],
    };
  }

  if (animationIntensity === 'balanced') {
    return {
      timeScale: 0.65 * presetSpeedFactor,
      enableDrift: true,
      enablePointerParallax: true,
      enableDisplacement: true,
      particleCount: Math.round(110 * pScale),
      satelliteCount: 16,
      ringSpeeds: [0.18, -0.14, 0.11],
    };
  }

  return {
    timeScale: 1.0 * presetSpeedFactor,
    enableDrift: true,
    enablePointerParallax: true,
    enableDisplacement: true,
    particleCount: Math.round(150 * pScale),
    satelliteCount: 18,
    ringSpeeds: [0.24, -0.19, 0.15],
  };
}

export function clampOmegaPulse(current: number, dt: number): number {
  const decayed = current - dt * 1.45;
  return decayed > 0.001 ? Math.min(1, decayed) : 0;
}

export function getPresetSculptureSpec(scenePreset: ThreeScenePreset): {
  label: string;
  morphMode: number;
  displacementAmplitude: number;
} {
  switch (scenePreset) {
    case 'prism_monolith':
      return { label: 'Prism Monolith', morphMode: 0.5, displacementAmplitude: 0.14 };
    case 'neural_lattice':
      return { label: 'Neural Lattice', morphMode: 1.0, displacementAmplitude: 0.22 };
    case 'nexus_helix':
      return { label: 'Nexus Helix', morphMode: 0.72, displacementAmplitude: 0.16 };
    default:
      return { label: 'Omega Core', morphMode: 0.2, displacementAmplitude: 0.2 };
  }
}
