import React, { useEffect, useRef, useState } from 'react';
import { useCmsPortfolio } from '../context/CmsContext';
import { useTheme } from '../context/ThemeContext';

const SECTION_TINTS_DARK: Record<string, string> = {
  home: 'rgba(79, 70, 229, 0.14)',
  about: 'rgba(59, 130, 246, 0.12)',
  skills: 'rgba(6, 182, 212, 0.14)',
  experience: 'rgba(99, 102, 241, 0.12)',
  projects: 'rgba(14, 165, 233, 0.14)',
  journey: 'rgba(45, 212, 191, 0.11)',
  achievements: 'rgba(129, 140, 248, 0.12)',
  certificates: 'rgba(20, 184, 166, 0.12)',
  education: 'rgba(79, 70, 229, 0.11)',
  activity: 'rgba(6, 182, 212, 0.12)',
  github: 'rgba(34, 211, 238, 0.13)',
  contact: 'rgba(99, 102, 241, 0.14)',
};

const SECTION_TINTS_LIGHT: Record<string, string> = {
  home: 'rgba(79, 70, 229, 0.08)',
  about: 'rgba(59, 130, 246, 0.07)',
  skills: 'rgba(14, 116, 144, 0.08)',
  experience: 'rgba(99, 102, 241, 0.07)',
  projects: 'rgba(2, 132, 199, 0.08)',
  journey: 'rgba(13, 148, 136, 0.07)',
  achievements: 'rgba(79, 70, 229, 0.07)',
  certificates: 'rgba(14, 116, 144, 0.07)',
  education: 'rgba(67, 56, 202, 0.06)',
  activity: 'rgba(8, 145, 178, 0.07)',
  github: 'rgba(14, 116, 144, 0.08)',
  contact: 'rgba(79, 70, 229, 0.08)',
};

interface AtmosphericParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  depth: number;
  phase: number;
}

export const BackgroundGlow: React.FC = () => {
  const { isDark, themeVariant } = useTheme();
  const { effectiveDesignSettings, effectiveAnimationIntensity } = useCmsPortfolio();
  const mode = effectiveDesignSettings.effectiveBackgroundMode;
  const highContrast = effectiveDesignSettings.highContrastMode;
  const auroraStrength = effectiveDesignSettings.effectiveAuroraIntensity / 100;
  const particleStrength = effectiveDesignSettings.effectiveParticleIntensity / 100;
  const showGrid = effectiveDesignSettings.effectiveShowBackgroundGrid;
  const cursorLighting = effectiveDesignSettings.effectiveEnableCursorLighting;

  const [activeSection, setActiveSection] = useState<string>('home');
  const spotlightRef = useRef<HTMLDivElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    const sectionIds = Object.keys(SECTION_TINTS_DARK);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestId = '';
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            bestId = entry.target.id;
          }
        }
        if (bestId) {
          setActiveSection((prev) => {
            if (prev !== bestId && typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('nexus:section-change', { detail: { sectionId: bestId } })
              );
            }
            return bestId;
          });
        }
      },
      { threshold: [0.15, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Zero-re-render pointer-following ambient illumination field
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !cursorLighting ||
      effectiveAnimationIntensity === 'off' ||
      effectiveAnimationIntensity === 'minimal' ||
      mode === 'minimal' ||
      highContrast
    ) {
      return;
    }

    const supportsFinePointer =
      window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (!supportsFinePointer) return;

    let rafPending = false;
    let lastX = window.innerWidth * 0.5;
    let lastY = window.innerHeight * 0.35;

    const updateTransform = () => {
      rafPending = false;
      if (!spotlightRef.current) return;
      spotlightRef.current.style.transform = `translate3d(${lastX - 280}px, ${lastY - 280}px, 0)`;
    };

    const onMove = (e: MouseEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateTransform);
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [cursorLighting, effectiveAnimationIntensity, mode, highContrast]);

  // Lightweight 2D Canvas atmospheric constellation/starfield layer
  const shouldRenderCanvasParticles =
    !highContrast &&
    mode !== 'minimal' &&
    mode !== 'obsidian' &&
    effectiveAnimationIntensity !== 'off' &&
    particleStrength > 0.02 &&
    (mode === 'cosmic' ||
      mode === 'neural' ||
      mode === 'aurora' ||
      mode === 'holographic' ||
      mode === 'crystal' ||
      mode === 'particle_universe');

  useEffect(() => {
    const canvas = particleCanvasRef.current;
    if (!canvas || !shouldRenderCanvasParticles) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isLowPowerDevice =
      typeof navigator !== 'undefined' &&
      ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        window.innerWidth < 768);
    const dpr = isLowPowerDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    let resizeRaf = 0;

    const resizeNow = () => {
      resizeRaf = 0;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const resize = () => {
      if (!resizeRaf) {
        resizeRaf = requestAnimationFrame(resizeNow);
      }
    };
    resizeNow();

    const baseCount =
      width < 768
        ? mode === 'particle_universe'
          ? 28
          : 16
        : mode === 'particle_universe'
          ? 58
          : mode === 'neural'
            ? 36
            : mode === 'crystal'
              ? 24
              : 26;
    const count = Math.max(8, Math.round(baseCount * particleStrength));
    const speedScale =
      effectiveAnimationIntensity === 'minimal'
        ? 0
        : effectiveAnimationIntensity === 'balanced'
          ? 0.45
          : 0.85;

    const particles: AtmosphericParticle[] = [];
    for (let i = 0; i < count; i++) {
      const seedA = (i * 0.61803398875) % 1;
      const seedB = ((i * 0.38196601125) + 0.17) % 1;
      const depth = 0.5 + (i % 4) * 0.25;
      particles.push({
        x: seedA * width,
        y: seedB * height,
        vx: (Math.cos(i * 1.9) * 0.2 + 0.03) * (speedScale || 0.2) * depth,
        vy: (Math.sin(i * 2.3) * 0.16 - 0.02) * (speedScale || 0.2) * depth,
        radius: (mode === 'neural' ? 1.55 : 1.05 + (i % 3) * 0.35) * (0.75 + depth * 0.25),
        alpha: 0.24 + (i % 4) * 0.12,
        depth,
        phase: (i * 1.37) % (Math.PI * 2),
      });
    }

    let pointerX = -9999;
    let pointerY = -9999;
    let tickTime = 0;
    const handlePointerMove = (e: MouseEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };
    const handlePointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };
    const allowPointerLinks =
      cursorLighting &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;
    if (allowPointerLinks) {
      window.addEventListener('mousemove', handlePointerMove, { passive: true });
      document.addEventListener('mouseleave', handlePointerLeave, { passive: true });
    }

    const dotColor =
      themeVariant === 'aurora'
        ? '45, 212, 191'
        : themeVariant === 'cosmic-blue'
          ? '125, 211, 252'
          : themeVariant === 'midnight'
            ? '125, 211, 252'
            : themeVariant === 'monochrome'
              ? '212, 212, 216'
              : isDark
                ? mode === 'aurora'
                  ? '45, 212, 191'
                  : mode === 'holographic'
                    ? '192, 132, 252'
                    : mode === 'crystal'
                      ? '165, 243, 252'
                      : mode === 'particle_universe'
                        ? '199, 210, 254'
                        : '129, 140, 248'
                : mode === 'crystal'
                  ? '14, 116, 144'
                  : '67, 56, 202';
    const linkColor =
      themeVariant === 'aurora'
        ? '52, 211, 153'
        : themeVariant === 'cosmic-blue'
          ? '56, 189, 248'
          : themeVariant === 'midnight'
            ? '96, 165, 250'
            : themeVariant === 'monochrome'
              ? '161, 161, 170'
              : isDark
                ? mode === 'crystal'
                  ? '103, 232, 249'
                  : '56, 189, 248'
                : '79, 70, 229';
    const highlightColor =
      themeVariant === 'aurora'
        ? '110, 231, 183'
        : themeVariant === 'cosmic-blue'
          ? '186, 230, 253'
          : themeVariant === 'midnight'
            ? '147, 197, 253'
            : themeVariant === 'monochrome'
              ? '244, 244, 245'
              : isDark
                ? '125, 211, 252'
                : '79, 70, 229';

    const drawFrame = () => {
      tickTime += 0.025 * (speedScale || 0);
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (speedScale > 0) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
          if (p.y < -12) p.y = height + 12;
          if (p.y > height + 12) p.y = -12;
        }

        const twinkle = speedScale > 0 ? 0.78 + 0.22 * Math.sin(tickTime * 1.8 + p.phase) : 1;
        const pDistSq =
          allowPointerLinks && pointerX > -900
            ? (p.x - pointerX) * (p.x - pointerX) + (p.y - pointerY) * (p.y - pointerY)
            : Infinity;
        const nearPointer = pDistSq < 36000;
        const pointerBoost = nearPointer ? (1 - pDistSq / 36000) * 0.42 : 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + (nearPointer ? 0.7 : 0), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${nearPointer ? highlightColor : dotColor}, ${Math.min(0.92, (p.alpha * twinkle + pointerBoost) * particleStrength).toFixed(3)})`;
        ctx.fill();

        if (nearPointer) {
          const ptrAlpha = (1 - pDistSq / 36000) * 0.24 * particleStrength;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointerX, pointerY);
          ctx.strokeStyle = `rgba(${highlightColor}, ${ptrAlpha.toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }

        if (mode === 'particle_universe' && p.depth >= 1.1 && twinkle > 0.94) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 3.4, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${highlightColor}, ${(0.08 * particleStrength).toFixed(3)})`;
          ctx.fill();
        }

        if (mode === 'neural' || mode === 'holographic' || mode === 'cosmic' || mode === 'crystal') {
          const maxDistSq = mode === 'cosmic' ? 16000 : mode === 'crystal' ? 24000 : 21000;
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < maxDistSq) {
              const baseFactor = mode === 'cosmic' ? 0.09 : 0.16;
              const linkAlpha =
                (1 - distSq / maxDistSq) *
                (baseFactor + (nearPointer ? 0.1 : 0)) *
                particleStrength;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(${nearPointer ? highlightColor : linkColor}, ${linkAlpha.toFixed(3)})`;
              ctx.lineWidth = nearPointer ? 0.9 : 0.7;
              ctx.stroke();

              // Animated neural data-pulse packets traveling along close edges
              if (mode === 'neural' && speedScale > 0 && ((i * 7 + j * 13) % 5 === 0)) {
                const progress = (tickTime * 0.65 + (i * 0.37 + j * 0.19)) % 1;
                const px = p.x + (q.x - p.x) * progress;
                const py = p.y + (q.y - p.y) * progress;
                ctx.beginPath();
                ctx.arc(px, py, nearPointer ? 2.1 : 1.65, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${highlightColor}, ${(Math.min(0.95, 0.55 + linkAlpha) * particleStrength).toFixed(3)})`;
                ctx.fill();
              }
            }
          }
        }
      }
    };

    drawFrame();

    if (speedScale <= 0) {
      window.addEventListener('resize', resize, { passive: true });
      return () => {
        disposed = true;
        window.removeEventListener('resize', resize);
      };
    }

    let lastTick = 0;
    let isScrolling = false;
    let scrollIdleTimer: number | null = null;
    const minIntervalMs = isLowPowerDevice
      ? 50
      : effectiveAnimationIntensity === 'balanced'
        ? 45
        : 34;
    const tick = (ts: number) => {
      if (disposed || document.hidden || isScrolling) {
        rafId = 0;
        return;
      }
      if (ts - lastTick >= minIntervalMs) {
        lastTick = ts;
        drawFrame();
      }
      rafId = requestAnimationFrame(tick);
    };
    const handleScrollPause = () => {
      isScrolling = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (scrollIdleTimer !== null) {
        window.clearTimeout(scrollIdleTimer);
      }
      scrollIdleTimer = window.setTimeout(() => {
        scrollIdleTimer = null;
        isScrolling = false;
        if (!disposed && !document.hidden && !rafId) {
          lastTick = 0;
          rafId = requestAnimationFrame(tick);
        }
      }, 120);
    };
    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!disposed && !isScrolling && !rafId) {
        lastTick = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    if (!document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('scroll', handleScrollPause, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      if (scrollIdleTimer !== null) window.clearTimeout(scrollIdleTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('scroll', handleScrollPause);
      window.removeEventListener('resize', resize);
      if (allowPointerLinks) {
        window.removeEventListener('mousemove', handlePointerMove);
        document.removeEventListener('mouseleave', handlePointerLeave);
      }
    };
  }, [
    shouldRenderCanvasParticles,
    mode,
    isDark,
    themeVariant,
    effectiveAnimationIntensity,
    particleStrength,
    cursorLighting,
  ]);

  if (mode === 'minimal' || highContrast) {
    return (
      <div
        data-testid="atmospheric-background"
        data-bg-mode={mode}
        className="no-print fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />
    );
  }

  const baseTint =
    (isDark ? SECTION_TINTS_DARK : SECTION_TINTS_LIGHT)[activeSection] ||
    (isDark ? SECTION_TINTS_DARK.home : SECTION_TINTS_LIGHT.home);
  const sectionTint =
    themeVariant === 'aurora'
      ? 'rgba(20, 184, 166, 0.16)'
      : themeVariant === 'cosmic-blue'
        ? 'rgba(14, 165, 233, 0.17)'
        : themeVariant === 'midnight'
          ? 'rgba(59, 130, 246, 0.14)'
          : themeVariant === 'monochrome'
            ? 'rgba(212, 212, 216, 0.08)'
            : baseTint;
  const allowMotion =
    effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced';

  return (
    <div
      data-testid="atmospheric-background"
      data-bg-mode={mode}
      data-active-section={activeSection}
      className="no-print fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Layer 1: Dynamic section-aware atmospheric wash */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(ellipse 75% 48% at 50% 10%, ${sectionTint}, transparent 72%)`,
          opacity: mode === 'obsidian' ? 0.45 : Math.max(0.2, auroraStrength),
        }}
      />

      {/* Layer 2: Mode-specific atmospheric curtains / ribbons (zero-blur radial gradients) */}
      {mode === 'cosmic' && auroraStrength > 0 && (
        <div className="absolute inset-0" style={{ opacity: auroraStrength }}>
          <div
            className="absolute -top-[28%] -left-[18%] w-[860px] h-[860px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-1) 0%, transparent 68%)',
            }}
          />
          <div
            className="absolute top-[22%] -right-[22%] w-[920px] h-[920px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-2) 0%, transparent 68%)',
            }}
          />
          <div
            className="absolute -bottom-[10%] left-[12%] w-[980px] h-[980px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-3) 0%, transparent 68%)',
            }}
          />
        </div>
      )}

      {mode === 'aurora' && auroraStrength > 0 && (
        <div className="absolute inset-0" style={{ opacity: auroraStrength }}>
          <div
            className={`absolute -top-[26%] left-[0%] w-[1040px] h-[640px] rounded-full ${
              allowMotion ? 'aurora-drift-layer' : ''
            }`}
            style={{
              background:
                'radial-gradient(ellipse 65% 58% at 45% 48%, var(--glow-orb-1) 0%, var(--glow-orb-3) 34%, transparent 72%)',
            }}
          />
          <div
            className={`absolute -bottom-[4%] right-[0%] w-[960px] h-[620px] rounded-full ${
              allowMotion ? 'aurora-drift-layer' : ''
            }`}
            style={{
              animationDelay: '-9s',
              background:
                'radial-gradient(ellipse 65% 58% at 55% 52%, var(--glow-orb-3) 0%, var(--glow-orb-2) 38%, transparent 72%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.12] dark:opacity-[0.16]"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <g stroke="var(--signal-stroke)" strokeWidth="0.85" fill="none">
              <ellipse cx="1140" cy="360" rx="340" ry="150" transform="rotate(-14 1140 360)" />
              <ellipse cx="1140" cy="360" rx="480" ry="215" transform="rotate(11 1140 360)" strokeDasharray="6 10" strokeOpacity="0.6" />
            </g>
          </svg>
        </div>
      )}

      {mode === 'obsidian' && (
        <div className="absolute inset-0">
          <div
            className="absolute inset-x-0 top-[28%] h-px opacity-20"
            style={{
              background: isDark
                ? 'linear-gradient(90deg, transparent, rgba(148, 163, 184, 0.45), transparent)'
                : 'linear-gradient(90deg, transparent, rgba(51, 65, 85, 0.22), transparent)',
            }}
          />
          <div
            className="absolute -bottom-[34%] left-1/2 -translate-x-1/2 w-[1120px] h-[620px] rounded-full"
            style={{
              background: isDark
                ? 'radial-gradient(ellipse 68% 62% at 50% 55%, rgba(30, 41, 59, 0.55), transparent 72%)'
                : 'radial-gradient(ellipse 68% 62% at 50% 55%, rgba(203, 213, 225, 0.35), transparent 72%)',
            }}
          />
        </div>
      )}

      {mode === 'holographic' && (
        <div className="absolute inset-0" style={{ opacity: Math.max(0.28, auroraStrength) }}>
          <div
            className={`absolute -top-[24%] left-[4%] w-[1020px] h-[720px] rounded-full ${
              allowMotion ? 'holographic-prism-layer' : ''
            }`}
            style={{
              background:
                'radial-gradient(ellipse 62% 58% at 50% 50%, var(--glow-orb-1) 0%, var(--glow-orb-3) 34%, transparent 72%)',
            }}
          />
          <div
            className={`absolute -bottom-[4%] right-[0%] w-[920px] h-[640px] rounded-full ${
              allowMotion ? 'aurora-drift-layer' : ''
            }`}
            style={{
              animationDelay: '-7s',
              background:
                'radial-gradient(ellipse 62% 58% at 50% 50%, var(--glow-orb-3) 0%, var(--glow-orb-2) 36%, transparent 72%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.16] dark:opacity-[0.22]"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="holoPrismStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--brand-grad-to)" stopOpacity="0.65" />
                <stop offset="50%" stopColor="var(--brand-grad-via)" stopOpacity="0.5" />
                <stop offset="100%" stopColor="var(--brand-grad-from)" stopOpacity="0.6" />
              </linearGradient>
            </defs>
            <g stroke="url(#holoPrismStroke)" strokeWidth="0.9" fill="none">
              <polygon points="1080,140 1320,380 1080,620 840,380" strokeOpacity="0.55" />
              <polygon points="1080,210 1250,380 1080,550 910,380" strokeOpacity="0.35" strokeDasharray="5 7" />
              <line x1="120" y1="680" x2="1360" y2="160" strokeOpacity="0.22" />
              <line x1="220" y1="760" x2="1400" y2="260" strokeOpacity="0.16" />
            </g>
          </svg>
        </div>
      )}

      {mode === 'crystal' && auroraStrength > 0 && (
        <div className="absolute inset-0" style={{ opacity: Math.max(0.3, auroraStrength) }}>
          <div
            className={`absolute -top-[24%] right-[0%] w-[980px] h-[720px] rounded-full ${
              allowMotion ? 'crystal-caustic-layer' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle at 44% 46%, var(--glow-orb-3), var(--glow-orb-1) 42%, transparent 72%)',
            }}
          />
          <div
            className="absolute -bottom-[6%] left-[0%] w-[880px] h-[620px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-2), var(--glow-orb-3) 44%, transparent 70%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.16] dark:opacity-[0.22]"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <linearGradient id="crystalFacetStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--brand-grad-to)" stopOpacity="0.65" />
                <stop offset="50%" stopColor="var(--brand-grad-via)" stopOpacity="0.48" />
                <stop offset="100%" stopColor="var(--brand-grad-from)" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <g stroke="url(#crystalFacetStroke)" strokeWidth="0.9" fill="none">
              <polygon points="1090,120 1245,280 1160,510 960,460 940,240" strokeOpacity="0.55" />
              <line x1="1090" y1="120" x2="1090" y2="320" strokeOpacity="0.35" />
              <line x1="1245" y1="280" x2="1090" y2="320" strokeOpacity="0.35" />
              <line x1="1160" y1="510" x2="1090" y2="320" strokeOpacity="0.35" />
              <line x1="960" y1="460" x2="1090" y2="320" strokeOpacity="0.35" />
              <line x1="940" y1="240" x2="1090" y2="320" strokeOpacity="0.35" />
              <polygon points="220,560 320,650 265,780 155,730" strokeOpacity="0.3" />
              <line x1="220" y1="560" x2="245" y2="690" strokeOpacity="0.24" />
            </g>
          </svg>
        </div>
      )}

      {mode === 'particle_universe' && auroraStrength > 0 && (
        <div className="absolute inset-0" style={{ opacity: Math.max(0.32, auroraStrength) }}>
          <div
            className={`absolute top-[0%] left-[8%] w-[960px] h-[720px] rounded-full ${
              allowMotion ? 'aurora-drift-layer' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-1), var(--glow-orb-3) 44%, transparent 72%)',
            }}
          />
          <div
            className="absolute -bottom-[6%] right-[0%] w-[880px] h-[620px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, var(--glow-orb-2), var(--glow-orb-3) 42%, transparent 72%)',
            }}
          />
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.18]"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
          >
            <g stroke="var(--contour-stroke)" strokeWidth="0.9" fill="none">
              <ellipse cx="1080" cy="400" rx="380" ry="165" transform="rotate(-18 1080 400)" />
              <ellipse cx="1080" cy="400" rx="520" ry="230" transform="rotate(14 1080 400)" strokeDasharray="4 10" strokeOpacity="0.65" />
              <circle cx="1080" cy="400" r="260" strokeOpacity="0.32" />
            </g>
            <g fill="var(--signal-stroke)" opacity="0.65">
              <circle cx="710" cy="458" r="2.5" />
              <circle cx="1442" cy="342" r="2.2" />
              <circle cx="965" cy="182" r="2" />
            </g>
          </svg>
        </div>
      )}

      {/* Layer 3: Precision Coordinate Grid / Vanishing-Point Perspective Horizon Matrix */}
      {showGrid && (mode === 'grid' || mode === 'cosmic' || mode === 'obsidian' || mode === 'geometry') && (
        <div
          className={`absolute inset-0 ${
            mode === 'grid'
              ? 'opacity-[0.11] dark:opacity-[0.14]'
              : mode === 'obsidian'
                ? 'opacity-[0.04] dark:opacity-[0.05]'
                : 'opacity-[0.04] dark:opacity-[0.04]'
          }`}
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--grid-line-color) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line-color) 1px, transparent 1px)',
            backgroundSize: mode === 'grid' ? '48px 48px' : '56px 56px',
            maskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 35%, transparent 95%)',
            WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 35%, black 35%, transparent 95%)',
          }}
        />
      )}

      {showGrid && (mode === 'grid' || mode === 'cosmic') && (
        <div
          className="absolute inset-x-0 bottom-0 h-[44vh] overflow-hidden"
          style={{
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.88) 15%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.88) 15%, transparent 100%)',
          }}
        >
          <div
            className={`absolute -inset-x-[35%] bottom-[-14%] h-[180%] ${
              allowMotion && mode === 'grid' ? 'nexus-perspective-grid-drift' : ''
            }`}
            style={{
              transform: 'perspective(540px) rotateX(68deg)',
              transformOrigin: 'center bottom',
              opacity: mode === 'grid' ? (isDark ? 0.34 : 0.18) : isDark ? 0.14 : 0.08,
              backgroundImage:
                'linear-gradient(to right, var(--grid-line-color) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line-color-alt) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
            }}
          />
          <div
            className="absolute inset-x-0 top-[28%] h-px"
            style={{
              opacity: mode === 'grid' ? 0.42 : 0.18,
              background: 'var(--horizon-beam)',
            }}
          />
        </div>
      )}

      {/* Architectural Geometric Blueprint SVG Overlay */}
      {mode === 'geometry' && (
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.16] dark:opacity-[0.2]"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
        >
          <g stroke="var(--contour-stroke)" strokeWidth="1" fill="none">
            <circle cx="1060" cy="380" r="190" />
            <circle cx="1060" cy="380" r="310" strokeDasharray="6 8" />
            <circle cx="1060" cy="380" r="440" strokeOpacity="0.45" />
            <polygon points="1060,180 1240,490 880,490" strokeOpacity="0.5" />
            <line x1="0" y1="380" x2="1440" y2="380" strokeOpacity="0.2" />
            <line x1="1060" y1="0" x2="1060" y2="900" strokeOpacity="0.2" />
          </g>
        </svg>
      )}

      {/* Layer 3b: Subtle Topographic Contour Waves & Traveling Digital Signal Traces */}
      {(mode === 'cosmic' || mode === 'neural' || mode === 'geometry' || mode === 'grid') && (
        <svg
          data-testid="omega-contour-layer"
          className={`absolute inset-0 w-full h-full pointer-events-none ${
            allowMotion ? 'omega-contour-drift' : ''
          }`}
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          aria-hidden="true"
        >
          <g stroke="var(--contour-stroke)" strokeWidth="1">
            <path d="M-80 180 C 240 120, 480 260, 820 190 C 1120 128, 1280 210, 1520 150" strokeOpacity="0.45" />
            <path d="M-80 240 C 260 180, 520 310, 860 245 C 1160 188, 1310 260, 1520 205" strokeOpacity="0.32" />
            <path d="M-80 680 C 280 600, 540 740, 900 660 C 1180 600, 1340 690, 1520 620" strokeOpacity="0.38" />
            <path d="M-80 735 C 310 660, 560 790, 930 715 C 1210 660, 1360 740, 1520 680" strokeOpacity="0.26" />
          </g>
          {allowMotion && (
            <g stroke="var(--signal-stroke)" strokeWidth="1.25" strokeLinecap="round">
              <path
                className="omega-signal-trace"
                d="M-80 180 C 240 120, 480 260, 820 190 C 1120 128, 1280 210, 1520 150"
              />
              <path
                className="omega-signal-trace-delay"
                d="M-80 680 C 280 600, 540 740, 900 660 C 1180 600, 1340 690, 1520 620"
              />
            </g>
          )}
        </svg>
      )}

      {/* Layer 4: Dynamic Canvas Constellation / Ambient Starfield */}
      {shouldRenderCanvasParticles && (
        <canvas
          ref={particleCanvasRef}
          className="absolute inset-0 w-full h-full opacity-80"
        />
      )}

      {/* Layer 5: Pointer-following illumination orb (GPU translate3d, zero-blur radial gradient) */}
      {cursorLighting && (effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced') && (
        <div
          ref={spotlightRef}
          className="hidden md:block absolute top-0 left-0 w-[560px] h-[560px] rounded-full opacity-[0.07] dark:opacity-[0.11] transition-opacity duration-300"
          style={{
            background:
              themeVariant === 'aurora'
                ? 'radial-gradient(circle, rgba(45, 212, 191, 0.72) 0%, transparent 68%)'
                : themeVariant === 'cosmic-blue'
                  ? 'radial-gradient(circle, rgba(56, 189, 248, 0.78) 0%, transparent 68%)'
                  : themeVariant === 'midnight'
                    ? 'radial-gradient(circle, rgba(96, 165, 250, 0.72) 0%, transparent 68%)'
                    : themeVariant === 'monochrome'
                      ? 'radial-gradient(circle, rgba(228, 228, 231, 0.45) 0%, transparent 68%)'
                      : isDark
                        ? 'radial-gradient(circle, rgba(56, 189, 248, 0.75) 0%, transparent 68%)'
                        : 'radial-gradient(circle, rgba(79, 70, 229, 0.45) 0%, transparent 68%)',
            transform: 'translate3d(40vw, 20vh, 0)',
          }}
        />
      )}

      {/* Layer 6: Subtle Atmospheric Depth Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 85% at 50% 45%, transparent 56%, var(--vignette-color, rgba(2, 6, 23, 0.48)) 100%)',
        }}
      />

      {/* Layer 7: Subtle Procedural Film Grain Texture (cinema tactile depth) */}
      <div
        data-testid="film-grain-overlay"
        className="nexus-film-grain absolute inset-0 pointer-events-none"
      />
    </div>
  );
};
