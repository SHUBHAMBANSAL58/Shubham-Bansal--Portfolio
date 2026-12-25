import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

export interface ScrollRevealOptions {
  /** Distance in pixels to slide up from (default: 24) */
  distance?: number;
  /** Duration in seconds of the reveal animation (default: 0.6) */
  duration?: number;
  /** Delay in seconds before starting the reveal (default: 0) */
  delay?: number;
  /** Portion of element that needs to be visible (0 to 1, default: 0.15) */
  amount?: number | 'some' | 'all';
  /** Whether the animation should trigger only once (default: true) */
  once?: boolean;
}

export function getScrollRevealConfig(
  options: ScrollRevealOptions = {},
  shouldReduceMotion = false
) {
  const {
    distance = 24,
    duration = 0.6,
    delay = 0,
    amount = 0.15,
    once = true
  } = options;

  const initialY = shouldReduceMotion ? 0 : distance;

  return {
    distance,
    duration: shouldReduceMotion ? 0.2 : duration,
    delay,
    amount,
    once,
    initial: {
      opacity: 0,
      y: initialY
    },
    animate: {
      opacity: 1,
      y: 0
    },
    exit: {
      opacity: 0,
      y: initialY
    },
    transition: {
      duration: shouldReduceMotion ? 0.2 : duration,
      delay,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number]
    }
  };
}

export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  options: ScrollRevealOptions = {}
) {
  const ref = useRef<T>(null);
  const osReducedMotion = useReducedMotion();
  const cmsReducedMotion =
    typeof document !== 'undefined' && document.documentElement.dataset.reduceMotion === 'true';
  const shouldReduceMotion = Boolean(osReducedMotion) || cmsReducedMotion;
  const config = getScrollRevealConfig(options, shouldReduceMotion);

  const isInView = useInView(ref, {
    amount: 'some',
    once: true
  });

  // Safety latch: ensure fast-scrolling or tall sections NEVER remain invisible.
  const [forceRevealed, setForceRevealed] = useState<boolean>(shouldReduceMotion);

  useEffect(() => {
    if (shouldReduceMotion || isInView) {
      setForceRevealed(true);
      return;
    }

    const checkPosition = () => {
      const el = ref.current;
      if (!el || typeof window === 'undefined') return;
      const rect = el.getBoundingClientRect();
      // Reveal if element intersects viewport OR has already been scrolled past
      if (rect.top <= window.innerHeight + 80 || rect.bottom < 0) {
        setForceRevealed(true);
      }
    };

    checkPosition();
    window.addEventListener('scroll', checkPosition, { passive: true });
    window.addEventListener('resize', checkPosition, { passive: true });

    // Last-resort timer so no section can ever stay stuck invisible
    const safetyTimer = window.setTimeout(() => {
      checkPosition();
    }, 650);

    return () => {
      window.removeEventListener('scroll', checkPosition);
      window.removeEventListener('resize', checkPosition);
      window.clearTimeout(safetyTimer);
    };
  }, [isInView, shouldReduceMotion]);

  const revealed = isInView || forceRevealed || shouldReduceMotion;

  const motionProps = {
    ref,
    initial: shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0.01, y: config.distance },
    animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0.01, y: config.distance },
    transition: shouldReduceMotion ? { duration: 0.01 } : config.transition
  };

  const variants = {
    hidden: config.initial,
    visible: {
      ...config.animate,
      transition: config.transition
    }
  };

  return {
    ref,
    isInView: revealed,
    motionProps,
    variants,
    shouldReduceMotion: Boolean(shouldReduceMotion)
  };
}
