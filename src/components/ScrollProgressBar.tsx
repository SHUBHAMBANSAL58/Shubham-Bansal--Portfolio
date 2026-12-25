import React, { useState, useEffect, useRef } from 'react';
import { calculateScrollProgress, getScrollGradient } from '../utils/scrollProgress';

interface ScrollProgressBarProps {
  className?: string;
}

export const ScrollProgressBar: React.FC<ScrollProgressBarProps> = ({ className = '' }) => {
  const [roundedProgress, setRoundedProgress] = useState<number>(0);
  const [isScrolling, setIsScrolling] = useState<boolean>(false);
  const barRef = useRef<HTMLDivElement>(null);
  const lastRoundedRef = useRef<number>(0);
  const isScrollingRef = useRef<boolean>(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  useEffect(() => {
    const updateProgress = (isInitial = false) => {
      animationFrameIdRef.current = null;
      const scrollY = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight;
      const innerHeight = window.innerHeight;

      const newProgress = calculateScrollProgress(scrollY, scrollHeight, innerHeight);
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0, newProgress / 100))})`;
      }

      const nextRounded = Math.round(newProgress);
      if (nextRounded !== lastRoundedRef.current) {
        lastRoundedRef.current = nextRounded;
        setRoundedProgress(nextRounded);
      }

      if (isInitial || (scrollY <= 40 && newProgress < 99)) {
        if (isScrollingRef.current) {
          isScrollingRef.current = false;
          setIsScrolling(false);
        }
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }
        return;
      }

      if (!isScrollingRef.current) {
        isScrollingRef.current = true;
        setIsScrolling(true);
      }
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        isScrollingRef.current = false;
        setIsScrolling(false);
      }, 1200);
    };

    const handleScroll = () => {
      if (animationFrameIdRef.current === null) {
        animationFrameIdRef.current = requestAnimationFrame(() => updateProgress(false));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    // Initial check without flashing the floating pill at 0%
    updateProgress(true);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (animationFrameIdRef.current !== null) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const gradientConfig = getScrollGradient(roundedProgress);

  return (
    <div
      role="progressbar"
      aria-valuenow={roundedProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Portfolio scroll progress"
      className={`no-print fixed top-0 left-0 right-0 z-[60] h-[3px] bg-slate-200/70 dark:bg-slate-950/40 pointer-events-none select-none ${className}`}
    >
      {/* Active colored progress fill using compositor-only transform: scaleX */}
      <div
        ref={barRef}
        className="relative h-full w-full origin-left"
        style={{
          transform: 'scaleX(0)',
          background: gradientConfig.gradient,
          boxShadow: `0 0 10px ${gradientConfig.glowColor}, 0 0 4px ${gradientConfig.glowColor}`
        }}
      />

      {/* Floating micro-pill indicator (appears while scrolling or at completion) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[72px] sm:top-[84px] right-3 sm:right-4 transition-all duration-300 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium border shadow-lg bg-[var(--bg-card-elevated)]/95 text-[var(--text-primary)] ${
          isScrolling || roundedProgress >= 99
            ? 'opacity-95 translate-y-0'
            : 'opacity-0 -translate-y-1'
        }`}
        style={{
          borderColor: 'var(--border-accent)',
          boxShadow: `0 6px 16px rgba(0, 0, 0, 0.28), 0 0 10px ${gradientConfig.glowColor}`
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: gradientConfig.particleColor }}
        />
        <span className="tabular-nums theme-text-accent font-semibold">{roundedProgress}%</span>
        <span className="text-[var(--text-muted)]">·</span>
        <span className="text-[var(--text-primary)] hidden sm:inline">{gradientConfig.stageName}</span>
      </div>
    </div>
  );
};
