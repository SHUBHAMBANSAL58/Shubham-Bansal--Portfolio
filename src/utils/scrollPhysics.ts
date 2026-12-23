export type AnimationIntensityMode = 'off' | 'minimal' | 'balanced' | 'full';

export interface MotionGateOptions {
  reducedMotion: boolean;
  isTouchDevice: boolean;
  animationIntensity: AnimationIntensityMode;
  highContrastMode: boolean;
  scrollEffectsEnabled?: boolean;
}

export interface CursorGateOptions {
  reducedMotion: boolean;
  hasFinePointer: boolean;
  animationIntensity: AnimationIntensityMode;
  highContrastMode: boolean;
  cursorLightingEnabled?: boolean;
}

/**
 * Clamp raw Lenis/wheel scroll velocity (px/s or normalized delta) safely so
 * shaders and CSS transforms never spike or distort content on fast trackpads.
 */
export function clampScrollVelocity(rawVelocity: number, maxAbs = 2400): number {
  if (!Number.isFinite(rawVelocity) || maxAbs <= 0) return 0;
  return Math.max(-maxAbs, Math.min(maxAbs, rawVelocity));
}

/**
 * Normalize scroll velocity into [-1, 1] with a small dead-zone to eliminate
 * idle micro-jitter on fractional scroll positions.
 */
export function computeNormalizedVelocity(
  rawVelocity: number,
  maxAbs = 2400,
  deadZone = 0.015
): number {
  if (!Number.isFinite(rawVelocity) || maxAbs <= 0) return 0;
  const clamped = clampScrollVelocity(rawVelocity, maxAbs) / maxAbs;
  if (Math.abs(clamped) < deadZone) return 0;
  return Number(clamped.toFixed(4));
}

/**
 * Compute subtle optical skew (degrees) for velocity-linked project cards.
 * Intentionally restrained (default max ±1.8deg) for editorial clarity.
 */
export function computeVelocitySkewDeg(rawVelocity: number, maxDeg = 1.8): number {
  const normalized = computeNormalizedVelocity(rawVelocity);
  if (normalized === 0 || !Number.isFinite(maxDeg) || maxDeg <= 0) return 0;
  // Soft cubic curve keeps slow scrolling almost flat while fast flicks bend gently.
  const curved = Math.sign(normalized) * Math.pow(Math.abs(normalized), 0.78);
  return Number((curved * maxDeg).toFixed(3));
}

/**
 * Compute subtle chromatic RGB edge offset (px) driven by scroll velocity.
 */
export function computeVelocityChromaticPx(rawVelocity: number, maxPx = 1.8): number {
  const normalized = Math.abs(computeNormalizedVelocity(rawVelocity));
  if (normalized === 0 || !Number.isFinite(maxPx) || maxPx <= 0) return 0;
  return Number((normalized * maxPx).toFixed(3));
}

/**
 * Determine whether Lenis smooth scrolling should activate.
 * Strictly respects reduced-motion, touch devices (native momentum is better),
 * high-contrast accessibility view, and CMS animation intensity settings.
 */
export function shouldEnableSmoothScroll(options: MotionGateOptions): boolean {
  if (options.reducedMotion) return false;
  if (options.isTouchDevice) return false;
  if (options.highContrastMode) return false;
  if (options.scrollEffectsEnabled === false) return false;
  if (options.animationIntensity === 'off' || options.animationIntensity === 'minimal') {
    return false;
  }
  return true;
}

/**
 * Determine whether the desktop precision custom cursor should mount.
 * Never activates on coarse/touch pointers, reduced-motion, or high-contrast mode.
 */
export function shouldEnableCustomCursor(options: CursorGateOptions): boolean {
  if (options.reducedMotion) return false;
  if (!options.hasFinePointer) return false;
  if (options.highContrastMode) return false;
  if (options.cursorLightingEnabled === false) return false;
  if (options.animationIntensity === 'off' || options.animationIntensity === 'minimal') {
    return false;
  }
  return true;
}

/**
 * Map a scroll velocity value to a smooth energy multiplier for GLSL shaders.
 */
export function computeShaderScrollBoost(rawVelocity: number): number {
  const normalized = Math.abs(computeNormalizedVelocity(rawVelocity));
  return Number((normalized * 1.4).toFixed(3));
}

/**
 * Shared global property key used by Three.js render loops to read live scroll
 * velocity without triggering React re-renders.
 */
export const SCROLL_VELOCITY_GLOBAL_KEY = '__nexusScrollVelocity' as const;

export function readLiveScrollVelocity(): number {
  if (typeof window === 'undefined') return 0;
  const val = (window as unknown as Record<string, unknown>)[SCROLL_VELOCITY_GLOBAL_KEY];
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}

export function writeLiveScrollVelocity(velocity: number): void {
  if (typeof window === 'undefined') return;
  (window as unknown as Record<string, number>)[SCROLL_VELOCITY_GLOBAL_KEY] = velocity;
}

export interface CursorTargetMeta {
  explicitLabel?: string | null;
  ariaLabel?: string | null;
  textContent?: string | null;
  isExternalLink?: boolean;
  href?: string | null;
}

/**
 * Resolve a crisp, uppercase micro-label for the desktop reticle cursor.
 * Returns null for routine controls so the cursor stays calm and restrained.
 */
export function resolveCursorLabel(meta: CursorTargetMeta): string | null {
  const explicit = meta.explicitLabel?.trim();
  if (explicit) {
    return explicit.slice(0, 10).toUpperCase();
  }

  const combined = `${meta.ariaLabel || ''} ${meta.textContent || ''}`.toLowerCase();
  const href = (meta.href || '').toLowerCase();

  if (/\bcopy\b/.test(combined)) return 'COPY';
  if (/live\s*preview|interactive\s*demo|preview\s*app/.test(combined)) return 'DEMO';
  let githubHost = false;
  if (href) {
    try {
      const hostname = new URL(href, 'https://portfolio.invalid').hostname.toLowerCase();
      githubHost = hostname === 'github.com' || hostname.endsWith('.github.com');
    } catch {
      githubHost = false;
    }
  }
  if (/github\.com|view\s*repository|\brepo\b/.test(combined) || githubHost) {
    return 'REPO';
  }
  if (/case\s*study|inspect\s*project|architecture\s*explorer|open\s*project/.test(combined)) {
    return 'VIEW';
  }
  if (/resume|recruiter\s*(quick\s*)?view|presentation|deck|knowledge\s*map/.test(combined)) {
    return 'OPEN';
  }
  if (meta.isExternalLink && href && !href.startsWith('mailto:')) {
    return 'OPEN';
  }

  return null;
}
