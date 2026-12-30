import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  buildSpriteCacheKey,
  getCompanionWhisper,
  resolveCompanionPalette,
  stepCompanionKinematics,
  triggerCompanionPulse,
  type CompanionKinematics,
  type CompanionState,
} from '../utils/nexusCompanionEngine';

interface NexusCompanionProps {
  enabled: boolean;
  onDisable: () => void;
}

const SIZE_PX = 58;

type CachedSprite = HTMLCanvasElement | OffscreenCanvas;

function createOffscreenSurface(w: number, h: number): CachedSprite | null {
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
  } catch {
    // Fall back to HTMLCanvasElement
  }
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return null;
}

function getSurfaceContext(
  surface: CachedSprite
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null {
  return surface.getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
}

/**
 * Renders the static ambient glow + chamfered cube shell once into an off-screen sprite
 * cache keyed by themeVariant + size + dpr so per-frame animation only blits & rotates.
 */
function buildCachedHullSprite(
  themeVariant: string,
  sizePx: number,
  dpr: number
): CachedSprite | null {
  const px = Math.round(sizePx * dpr);
  const surface = createOffscreenSurface(px, px);
  if (!surface) return null;
  const ctx = getSurfaceContext(surface);
  if (!ctx) return null;

  const palette = resolveCompanionPalette(themeVariant);
  ctx.save();
  ctx.scale(dpr, dpr);
  const cx = sizePx / 2;
  const cy = sizePx / 2;

  // Soft cached radial halo
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, sizePx * 0.48);
  halo.addColorStop(0, palette.glow);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, sizePx * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Chamfered hexagonal geometric shell ("Axiom" orbital unit)
  const r = sizePx * 0.29;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = palette.shell;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = palette.edge;
  ctx.stroke();

  // Inner technical facet lines
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, 0, Math.PI * 2);
  ctx.strokeStyle = palette.edge;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
  return surface;
}

export const NexusCompanion: React.FC<NexusCompanionProps> = ({ enabled, onDisable }) => {
  const { themeVariant } = useTheme();
  const { effectiveAnimationIntensity, visitorPreferences } = useCmsPortfolio();
  const highContrastMode = visitorPreferences.highContrastMode;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spriteCacheRef = useRef<Map<string, CachedSprite>>(new Map());
  const stateRef = useRef<CompanionState>('idle');
  const kinematicsRef = useRef<CompanionKinematics>({
    lookX: 0,
    lookY: 0,
    tiltRad: 0,
    pulseEnergy: 0,
    bobPhase: 0,
  });
  const targetLookRef = useRef({ x: 0, y: 0 });
  const themeRef = useRef(themeVariant);
  const scheduleFrameRef = useRef<(() => void) | null>(null);

  const [hovered, setHovered] = useState(false);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>('home');
  const [pulseCount, setPulseCount] = useState(0);

  useEffect(() => {
    themeRef.current = themeVariant;
    scheduleFrameRef.current?.();
  }, [themeVariant]);

  const shouldRender =
    enabled && !highContrastMode && effectiveAnimationIntensity !== 'off';

  // Track active section cleanly via IntersectionObserver (low overhead)
  useEffect(() => {
    if (!shouldRender || typeof IntersectionObserver === 'undefined') return;
    const ids = ['home', 'about', 'skills', 'experience', 'projects', 'certificates', 'github', 'contact'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) {
          setActiveSection(visible.target.id);
        }
      },
      { threshold: [0.2, 0.5] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [shouldRender]);

  // Auto-hide contextual whisper after a few seconds
  useEffect(() => {
    if (!whisper) return;
    const t = window.setTimeout(() => setWhisper(null), 4200);
    return () => window.clearTimeout(t);
  }, [whisper]);

  // Canvas animation loop using cached off-screen hull sprites
  useEffect(() => {
    if (!shouldRender) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLowPower =
      typeof navigator !== 'undefined' &&
      (navigator.hardwareConcurrency || 8) <= 4;
    const dpr = isLowPower ? 1 : Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(SIZE_PX * dpr);
    canvas.height = Math.round(SIZE_PX * dpr);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastMs = performance.now();
    let cachedCx = 0;
    let cachedCy = 0;
    let cachedScaleX = Math.max(120, window.innerWidth * 0.35);
    let cachedScaleY = Math.max(120, window.innerHeight * 0.35);
    let resizeTimeout: number | null = null;

    const refreshBounds = () => {
      const rect = canvas.getBoundingClientRect();
      cachedCx = rect.left + rect.width / 2;
      cachedCy = rect.top + rect.height / 2;
      cachedScaleX = Math.max(120, window.innerWidth * 0.35);
      cachedScaleY = Math.max(120, window.innerHeight * 0.35);
    };
    refreshBounds();

    const scheduleFrame = () => {
      if (!rafId && !document.hidden) {
        lastMs = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };
    scheduleFrameRef.current = scheduleFrame;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const dx = (e.clientX - cachedCx) / cachedScaleX;
      const dy = (e.clientY - cachedCy) / cachedScaleY;
      targetLookRef.current = { x: dx, y: dy };
      scheduleFrame();
    };

    const onResize = () => {
      if (resizeTimeout !== null) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        resizeTimeout = null;
        refreshBounds();
      }, 150);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        scheduleFrame();
      }
    };

    const drawFrame = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.1, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;

      if (document.hidden) return;

      const prevK = kinematicsRef.current;
      const nextK = stepCompanionKinematics({
        current: prevK,
        targetLookX: targetLookRef.current.x,
        targetLookY: targetLookRef.current.y,
        dtSeconds: dt,
        state: stateRef.current,
      });
      kinematicsRef.current = nextK;

      const variant = themeRef.current;
      const palette = resolveCompanionPalette(variant);
      const key = buildSpriteCacheKey(variant, SIZE_PX, dpr);
      let sprite = spriteCacheRef.current.get(key);
      if (!sprite) {
        const built = buildCachedHullSprite(variant, SIZE_PX, dpr);
        if (built) {
          if (spriteCacheRef.current.size > 12) spriteCacheRef.current.clear();
          spriteCacheRef.current.set(key, built);
          sprite = built;
        }
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      const cx = SIZE_PX / 2;
      const cy = SIZE_PX / 2;

      // Pulse shockwave ring on click
      if (nextK.pulseEnergy > 0.02) {
        const expand = (1 - nextK.pulseEnergy) * 20;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, SIZE_PX * 0.28 + expand, 0, Math.PI * 2);
        ctx.strokeStyle = palette.core;
        ctx.globalAlpha = nextK.pulseEnergy * 0.85;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // Draw cached hull sprite rotated smoothly
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(nextK.tiltRad);
      if (sprite) {
        ctx.drawImage(sprite as CanvasImageSource, -SIZE_PX / 2, -SIZE_PX / 2, SIZE_PX, SIZE_PX);
      }

      // Dynamic pointer-tracking aperture eye & micro-ring
      const eyeX = nextK.lookX * 4.2;
      const eyeY = nextK.lookY * 4.2;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 5.2 + nextK.pulseEnergy * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = palette.core;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(eyeX - 1.3, eyeY - 1.3, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.fill();
      ctx.restore();

      const unsettled =
        Math.abs(targetLookRef.current.x - nextK.lookX) > 0.004 ||
        Math.abs(targetLookRef.current.y - nextK.lookY) > 0.004 ||
        Math.abs(nextK.tiltRad - prevK.tiltRad) > 0.001 ||
        nextK.pulseEnergy > 0.02;

      if (!reduced && unsettled) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    scheduleFrame();

    return () => {
      scheduleFrameRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeTimeout !== null) window.clearTimeout(resizeTimeout);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  const handleClick = () => {
    kinematicsRef.current = triggerCompanionPulse(kinematicsRef.current);
    stateRef.current = 'pulse';
    setPulseCount((c) => c + 1);
    setWhisper(getCompanionWhisper(activeSection));
    scheduleFrameRef.current?.();
    window.setTimeout(() => {
      stateRef.current = hovered ? 'hover' : 'idle';
    }, 650);
  };

  return (
    <div
      data-testid="nexus-companion"
      data-companion-pulses={pulseCount}
      className="no-print fixed bottom-6 left-6 z-30 hidden sm:flex items-end gap-2 select-none"
    >
      <div className="relative group">
        <button
          type="button"
          onClick={handleClick}
          onMouseEnter={() => {
            setHovered(true);
            stateRef.current = 'hover';
          }}
          onMouseLeave={() => {
            setHovered(false);
            stateRef.current = 'idle';
          }}
          aria-label="Axiom geometric companion — click for contextual navigation tip"
          title="Axiom Companion · Click for a quick tip"
          className="relative w-[58px] h-[58px] rounded-2xl flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring-color)] transition-transform hover:scale-105 active:scale-95"
        >
          <canvas
            ref={canvasRef}
            className="w-[58px] h-[58px] pointer-events-none"
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDisable();
          }}
          aria-label="Hide Axiom companion"
          title="Hide companion (re-enable in Appearance & Motion)"
          className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[var(--bg-card-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {whisper && (
        <div
          role="status"
          className="max-w-[240px] px-3 py-2 rounded-xl bg-[var(--bg-card-elevated)] border border-[var(--border-accent)] text-[var(--text-primary)] text-[11px] leading-snug shadow-lg"
        >
          {whisper}
        </div>
      )}
    </div>
  );
};
