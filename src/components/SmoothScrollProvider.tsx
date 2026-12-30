import React, { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  computeNormalizedVelocity,
  computeVelocitySkewDeg,
  shouldEnableSmoothScroll,
  writeLiveScrollVelocity,
} from '../utils/scrollPhysics';

gsap.registerPlugin(ScrollTrigger);

interface SmoothScrollProviderProps {
  children: React.ReactNode;
}

/**
 * Synchronizes Lenis smooth scrolling with GSAP ScrollTrigger via gsap.ticker,
 * publishes smoothed velocity directly to CSS custom properties and global ref
 * (zero React re-renders), and automatically pauses when modals lock body scroll.
 */
export const SmoothScrollProvider: React.FC<SmoothScrollProviderProps> = ({ children }) => {
  const { effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    let cachedSkewNodes: HTMLElement[] = [];
    let lastNodeScanAt = 0;
    let lastSkewDeg = 0;
    const applySkewToCards = (skewDeg: number, forceReset = false) => {
      const now = performance.now();
      if (forceReset || cachedSkewNodes.length === 0 || now - lastNodeScanAt > 1500) {
        cachedSkewNodes = Array.from(document.querySelectorAll<HTMLElement>('.nexus-velocity-card'));
        lastNodeScanAt = now;
      }
      if (!forceReset && Math.abs(skewDeg - lastSkewDeg) < 0.05 && skewDeg !== 0) {
        return;
      }
      lastSkewDeg = skewDeg;
      const val = `${skewDeg}deg`;
      for (let i = 0; i < cachedSkewNodes.length; i++) {
        cachedSkewNodes[i].style.setProperty('--scroll-skew-deg', val);
      }
    };

    const resetVelocityVars = () => {
      writeLiveScrollVelocity(0);
      applySkewToCards(0, true);
    };

    const mqlReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mqlCoarse = window.matchMedia?.('(pointer: coarse)');
    const hasTouch =
      Boolean(mqlCoarse?.matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && !window.matchMedia?.('(pointer: fine)').matches);

    const enabled = shouldEnableSmoothScroll({
      reducedMotion: Boolean(mqlReduced?.matches),
      isTouchDevice: hasTouch,
      animationIntensity: effectiveAnimationIntensity,
      highContrastMode: Boolean(effectiveDesignSettings.highContrastMode),
      scrollEffectsEnabled: effectiveDesignSettings.effectiveEnableScrollEffects,
    });

    if (!enabled) {
      resetVelocityVars();
      // Keep ScrollTrigger functional with native scroll even when Lenis is off
      ScrollTrigger.refresh();
      return () => {
        resetVelocityVars();
      };
    }

    const root = document.documentElement;
    const hadScrollSmooth = root.classList.contains('scroll-smooth');
    if (hadScrollSmooth) {
      root.classList.remove('scroll-smooth');
    }

    const lenis = new Lenis({
      duration: effectiveAnimationIntensity === 'balanced' ? 0.95 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.0,
      autoRaf: false,
      prevent: (node) => {
        if (!(node instanceof HTMLElement)) return false;
        // Let scrollable dialogs, code viewers, terminals, and drawers scroll natively
        if (node.closest('[role="dialog"], [data-lenis-prevent], pre, textarea, .overflow-y-auto, .overflow-auto')) {
          return true;
        }
        return false;
      },
    });
    lenisRef.current = lenis;

    let smoothedVelocity = 0;
    let lastNormalized = 0;
    let latestRawVelocity = 0;
    let idleTimer: number | null = null;

    const scheduleIdleDecay = () => {
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
      }
      idleTimer = window.setTimeout(() => {
        latestRawVelocity = 0;
        smoothedVelocity = 0;
        if (lastNormalized !== 0) {
          lastNormalized = 0;
          resetVelocityVars();
        }
      }, 130);
    };

    lenis.on('scroll', (e) => {
      ScrollTrigger.update();
      // Ignore extreme single-frame jumps (e.g. instant anchor jumps) so cards never tilt wildly
      const raw = Number.isFinite(e.velocity) ? e.velocity * 45 : 0;
      latestRawVelocity = Math.max(-1800, Math.min(1800, raw));
      scheduleIdleDecay();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);

      // Decay toward live velocity cleanly with zero React state updates
      smoothedVelocity += (latestRawVelocity - smoothedVelocity) * 0.16;
      latestRawVelocity *= 0.8;
      if (Math.abs(smoothedVelocity) < 10) {
        smoothedVelocity = 0;
      }

      const norm = computeNormalizedVelocity(smoothedVelocity);
      if (Math.abs(norm - lastNormalized) > 0.01 || (norm === 0 && lastNormalized !== 0)) {
        lastNormalized = norm;
        const skewDeg = norm === 0 ? 0 : computeVelocitySkewDeg(smoothedVelocity, 0.95);
        writeLiveScrollVelocity(norm);
        applySkewToCards(skewDeg);
      }
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(500, 33);

    // Pause Lenis automatically whenever any modal locks document.body.style.overflow
    const syncBodyScrollLock = () => {
      const overflowLocked =
        document.body.style.overflow === 'hidden' ||
        document.documentElement.style.overflow === 'hidden';
      if (overflowLocked) {
        lenis.stop();
        resetVelocityVars();
      } else {
        lenis.start();
      }
    };

    const bodyObserver = new MutationObserver(syncBodyScrollLock);
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] });
    bodyObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    syncBodyScrollLock();

    // Smoothly route same-page anchor links through Lenis
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const destEl = document.getElementById(href.slice(1));
      if (!destEl) return;
      event.preventDefault();
      lenis.scrollTo(destEl, { offset: -72, duration: 1.05 });
    };
    document.addEventListener('click', handleAnchorClick);

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        lenis.resize();
        ScrollTrigger.refresh();
      }, 150);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    // Trigger initial ScrollTrigger alignment once fonts/layout settle
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 300);

    return () => {
      window.clearTimeout(refreshTimer);
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      if (idleTimer !== null) {
        window.clearTimeout(idleTimer);
      }
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('click', handleAnchorClick);
      bodyObserver.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      if (hadScrollSmooth) {
        root.classList.add('scroll-smooth');
      }
      resetVelocityVars();
    };
  }, [
    effectiveAnimationIntensity,
    effectiveDesignSettings.highContrastMode,
    effectiveDesignSettings.effectiveEnableScrollEffects,
  ]);

  return <>{children}</>;
};
