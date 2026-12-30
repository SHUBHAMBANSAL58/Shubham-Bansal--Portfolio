import React, { useEffect, useRef, useState } from 'react';
import { useCmsPortfolio } from '../context/CmsContext';
import { resolveCursorLabel, shouldEnableCustomCursor } from '../utils/scrollPhysics';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], input, textarea, select, [data-cursor="magnetic"], [data-cursor-label]';

/**
 * Precision desktop reticle cursor inspired by creative-engineering portfolios.
 * Runs exclusively via transform3d & direct DOM refs inside rAF (zero React
 * re-renders on pointer move), smoothly morphs into a crisp micro-label capsule
 * ("VIEW", "OPEN", "COPY", "DEMO", "REPO") over key actions, and falls back to
 * the native cursor on touch devices, reduced-motion, or high-contrast mode.
 */
export const CustomCursor: React.FC = () => {
  const { effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();
  const [active, setActive] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mqlReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const mqlFine = window.matchMedia?.('(pointer: fine)');

    const evaluate = () => {
      const enabled = shouldEnableCustomCursor({
        reducedMotion: Boolean(mqlReduced?.matches),
        hasFinePointer: Boolean(mqlFine?.matches),
        animationIntensity: effectiveAnimationIntensity,
        highContrastMode: Boolean(effectiveDesignSettings.highContrastMode),
        cursorLightingEnabled: effectiveDesignSettings.effectiveEnableCursorLighting,
      });
      setActive(enabled);
    };

    evaluate();
    mqlReduced?.addEventListener?.('change', evaluate);
    mqlFine?.addEventListener?.('change', evaluate);
    return () => {
      mqlReduced?.removeEventListener?.('change', evaluate);
      mqlFine?.removeEventListener?.('change', evaluate);
    };
  }, [
    effectiveAnimationIntensity,
    effectiveDesignSettings.highContrastMode,
    effectiveDesignSettings.effectiveEnableCursorLighting,
  ]);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;

    let rafId = 0;
    let visible = false;
    let hovered = false;
    let pressed = false;
    let currentLabel: string | null = null;
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let pendingTarget: HTMLElement | null = null;
    let lastInspectedTarget: HTMLElement | null = null;

    const applyVisualState = () => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      const labelEl = labelRef.current;
      if (!dot || !ring || !labelEl) return;

      const hasLabel = Boolean(currentLabel && visible);
      dot.style.opacity = visible && !hasLabel ? '1' : '0';
      ring.style.opacity = visible ? (hasLabel ? '0.96' : hovered ? '0.9' : '0.52') : '0';

      ring.dataset.hover = hovered ? 'true' : 'false';
      ring.dataset.labeled = hasLabel ? 'true' : 'false';

      if (labelEl.textContent !== (currentLabel || '')) {
        labelEl.textContent = currentLabel || '';
      }

      const ringScale = pressed ? 0.84 : hasLabel ? 1 : hovered ? 1.5 : 1;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${ringScale})`;

      const dotScale = pressed ? 0.7 : hovered ? 0.5 : 1;
      dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
    };

    const tick = () => {
      if (pendingTarget !== lastInspectedTarget) {
        lastInspectedTarget = pendingTarget;
        hovered = Boolean(pendingTarget?.closest?.(INTERACTIVE_SELECTOR));
        currentLabel = hovered ? extractLabelFromTarget(pendingTarget) : null;
      }
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      applyVisualState();
      if (Math.hypot(targetX - ringX, targetY - ringY) > 0.15) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const scheduleTick = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const extractLabelFromTarget = (el: HTMLElement | null): string | null => {
      if (!el || typeof el.closest !== 'function') return null;
      const labeledAncestor = el.closest('[data-cursor-label]') as HTMLElement | null;
      if (labeledAncestor) {
        const raw = labeledAncestor.getAttribute('data-cursor-label');
        return resolveCursorLabel({ explicitLabel: raw });
      }
      const interactive = el.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
      if (!interactive) return null;
      const isAnchor = interactive instanceof HTMLAnchorElement;
      return resolveCursorLabel({
        ariaLabel: interactive.getAttribute('aria-label'),
        textContent: interactive.textContent?.slice(0, 60) || '',
        isExternalLink: isAnchor && interactive.target === '_blank',
        href: isAnchor ? interactive.getAttribute('href') : null,
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!visible) {
        ringX = e.clientX;
        ringY = e.clientY;
        visible = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      pendingTarget = e.target as HTMLElement | null;
      scheduleTick();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = true;
      scheduleTick();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pressed = false;
      scheduleTick();
    };

    const onPointerLeave = () => {
      visible = false;
      currentLabel = null;
      applyVisualState();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      data-testid="custom-cursor"
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-[75] overflow-hidden"
    >
      <div
        ref={ringRef}
        className="custom-cursor-ring fixed top-0 left-0 w-8 h-8 rounded-full border border-[var(--text-cyan-accent)]/75 bg-[var(--accent-soft-bg)]/10 opacity-0 flex items-center justify-center transition-[width,height,opacity,border-color,background-color] duration-200 will-change-transform"
      >
        <span
          ref={labelRef}
          className="custom-cursor-label font-mono text-[9px] font-bold tracking-[0.14em] leading-none text-[var(--text-primary)] opacity-0 whitespace-nowrap select-none transition-opacity duration-150"
        />
      </div>
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full bg-[var(--text-cyan-accent)] opacity-0 transition-opacity duration-150 will-change-transform"
        style={{ boxShadow: '0 0 8px var(--text-cyan-accent)' }}
      />
    </div>
  );
};
