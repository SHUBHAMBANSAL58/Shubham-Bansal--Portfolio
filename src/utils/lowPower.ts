/**
 * Lightweight low-power / reduced-motion detection helper
 * Used to disable film grain, 3D WebGL loops, custom cursor, and heavy animations.
 */

export interface LowPowerCheckInput {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  prefersReducedMotion?: boolean;
}

export function isLowPowerInput(input: LowPowerCheckInput): boolean {
  if (input.prefersReducedMotion) return true;
  if (typeof input.hardwareConcurrency === 'number' && input.hardwareConcurrency > 0 && input.hardwareConcurrency <= 4) {
    return true;
  }
  if (typeof input.deviceMemory === 'number' && input.deviceMemory > 0 && input.deviceMemory <= 4) {
    return true;
  }
  return false;
}

export function detectLowPowerDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const prefersReducedMotion = Boolean(
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  return isLowPowerInput({
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    prefersReducedMotion,
  });
}

export function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
