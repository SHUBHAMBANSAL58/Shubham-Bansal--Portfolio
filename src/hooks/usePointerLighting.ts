import { useEffect } from 'react';
import { detectLowPowerDevice } from '../utils/lowPower';

/**
 * Unified rAF-throttled pointer lighting controller.
 * Writes normalized pointer coordinates (--pointer-nx, --pointer-ny) and a subtle
 * light intensity factor (--nexus-light-intensity) directly onto :root without
 * triggering React re-renders at 60Hz. Respects reduced-motion, low-power, & touch devices.
 */
export function usePointerLighting(enabled: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || detectLowPowerDevice()) return;

    const root = document.documentElement;
    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let active = false;

    const flush = () => {
      rafId = 0;
      if (document.hidden) return;
      const lerp = 0.14;
      currentX += (targetX - currentX) * lerp;
      currentY += (targetY - currentY) * lerp;
      const dist = Math.min(1, Math.hypot(currentX, currentY));
      root.style.setProperty('--pointer-nx', currentX.toFixed(4));
      root.style.setProperty('--pointer-ny', currentY.toFixed(4));
      root.style.setProperty('--nexus-light-intensity', (0.75 + (1 - dist) * 0.25).toFixed(3));

      if (active && (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002)) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const schedule = () => {
      if (!rafId && !document.hidden) rafId = window.requestAnimationFrame(flush);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || document.hidden) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      targetX = (e.clientX / w) * 2 - 1;
      targetY = (e.clientY / h) * 2 - 1;
      active = true;
      schedule();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    const onVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled]);
}
