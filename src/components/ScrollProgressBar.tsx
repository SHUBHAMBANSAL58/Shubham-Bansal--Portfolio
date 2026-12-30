import React, { useState, useEffect, useRef } from 'react';
import { calculateScrollProgress, getScrollGradient } from '../utils/scrollProgress';

interface ScrollProgressBarProps {
  className?: string;
}

export const ScrollProgressBar: React.FC<ScrollProgressBarProps> = ({ className = '' }) => {
  const [progress, setProgress] = useState<number>(0);
  const [isScrolling, setIsScrolling] = useState<boolean>(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const lastRoundedRef = useRef<number>(0);
  const isScrollingRef = useRef<boolean>(false);

  useEffect(() => {
    let cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let resizeTimeout: number | null = null;

    const refreshMetrics = () => {
      cachedMaxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    const setScrollingState = (next: boolean) => {
      if (isScrollingRef.current !== next) {
        isScrollingRef.current = next;
        setIsScrolling(next);
      }
    };

    const updateProgress = (isInitial = false) => {
      animationFrameIdRef.current = null;
      const scrollY = window.scrollY;
      const innerHeight = window.innerHeight;
      const scrollHeight = cachedMaxScroll + innerHeight;

      const newProgress = calculateScrollProgress(scrollY, scrollHeight, innerHeight);
      if (fillRef.current) {
        fillRef.current.style.width = `${newProgress}%`;
      }

      const rounded = Math.round(newProgress);
      if (rounded !== lastRoundedRef.current) {
        lastRoundedRef.current = rounded;
        setProgress(newProgress);
      }

      if (isInitial || (scrollY <= 40 && newProgress < 99)) {
        setScrollingState(false);
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = null;
        }
        return;
      }

      setScrollingState(true);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        setScrollingState(false);
      }, 1200);
    };

    const handleScroll = () => {
      if (animationFrameIdRef.current === null) {
        animationFrameIdRef.current = requestAnimationFrame(() => updateProgress(false));
      }
    };

    const handleResize = () => {
      if (resizeTimeout !== null) {
        window.clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        resizeTimeout = null;
        refreshMetrics();
        handleScroll();
      }, 150);
    };

    const lateMeasureTimer = window.setTimeout(() => {
      refreshMetrics();
      updateProgress(true);
    }, 900);

    let resizeObserver: ResizeObserver | null = null;
    let resizeObsTimer: number | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        if (resizeObsTimer !== null) {
          window.clearTimeout(resizeObsTimer);
        }
        resizeObsTimer = window.setTimeout(() => {
          resizeObsTimer = null;
          refreshMetrics();
        }, 200);
      });
      resizeObserver.observe(document.documentElement);
    }

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    // Initial check without flashing the floating pill at 0%
    updateProgress(true);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(lateMeasureTimer);
      if (resizeTimeout !== null) {
        window.clearTimeout(resizeTimeout);
      }
      if (resizeObsTimer !== null) {
        window.clearTimeout(resizeObsTimer);
      }
      resizeObserver?.disconnect();
      if (animationFrameIdRef.current !== null) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const gradientConfig = getScrollGradient(progress);

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Portfolio scroll progress"
      className={`no-print fixed top-0 left-0 right-0 z-[60] h-[3px] bg-slate-200/70 dark:bg-slate-950/40 pointer-events-none select-none ${className}`}
    >
      {/* Active colored progress fill with dynamic gradient and ambient glow */}
      <div
        ref={fillRef}
        className="relative h-full transition-[width] duration-75 ease-out"
        style={{
          width: `${progress}%`,
          background: gradientConfig.gradient,
          boxShadow: `0 0 10px ${gradientConfig.glowColor}, 0 0 4px ${gradientConfig.glowColor}`
        }}
      >
        {/* Leading particle / glowing head */}
        {progress > 0 && (
          <div
            aria-hidden="true"
            className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 w-2 h-2 rounded-full bg-white transition-colors duration-300 pointer-events-none"
            style={{
              boxShadow: `0 0 8px #ffffff, 0 0 14px ${gradientConfig.particleColor}`
            }}
          />
        )}
      </div>

      {/* Floating micro-pill indicator (appears while scrolling or at completion) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-[72px] sm:top-[84px] right-3 sm:right-4 transition-all duration-300 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium border shadow-lg bg-[var(--bg-card-elevated)] text-[var(--text-primary)] ${
          isScrolling || progress >= 99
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
        <span className="tabular-nums theme-text-accent font-semibold">{Math.round(progress)}%</span>
        <span className="text-[var(--text-muted)]">·</span>
        <span className="text-[var(--text-primary)] hidden sm:inline">{gradientConfig.stageName}</span>
      </div>
    </div>
  );
};
