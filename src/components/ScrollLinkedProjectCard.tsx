import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import { useCmsPortfolio } from '../context/CmsContext';

export interface ScrollLinkedProjectCardProps {
  children: React.ReactNode;
  id?: string;
  index?: number;
  className?: string;
  floatingToolbar?: React.ReactNode;
}

const TILT_SPRING = {
  stiffness: 240,
  damping: 22,
  mass: 0.45,
};

const ELEVATION_SPRING = {
  stiffness: 280,
  damping: 24,
  mass: 0.4,
};

export const ScrollLinkedProjectCard: React.FC<ScrollLinkedProjectCardProps> = ({
  children,
  id,
  index = 0,
  className = '',
  floatingToolbar,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tiltLayerRef = useRef<HTMLDivElement>(null);
  const tiltRectRef = useRef<DOMRect | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const systemReduced = useReducedMotion();
  const { effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();

  const reduceMotion =
    Boolean(systemReduced) ||
    effectiveAnimationIntensity === 'off' ||
    effectiveAnimationIntensity === 'minimal' ||
    !effectiveDesignSettings.effectiveEnableScrollEffects;

  const allowTilt =
    !systemReduced &&
    effectiveDesignSettings.effectiveEnableCardTilt &&
    (effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced');

  const allowElevation =
    !systemReduced &&
    (effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced');

  const allowSpotlight =
    !systemReduced && effectiveDesignSettings.effectiveEnableCursorLighting;

  const maxTilt = effectiveAnimationIntensity === 'full' ? 3.5 : 2;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'start 65%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.3,
    restDelta: 0.001,
  });

  const opacity = useTransform(smoothProgress, [0, 1], reduceMotion ? [1, 1] : [0.72, 1]);
  const scrollScale = useTransform(smoothProgress, [0, 1], reduceMotion ? [1, 1] : [0.965, 1]);
  const scrollY = useTransform(smoothProgress, [0, 1], reduceMotion ? [0, 0] : [22, 0]);

  // Framer Motion 3D tilt & hover elevation springs
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, TILT_SPRING);
  const smoothPointerY = useSpring(pointerY, TILT_SPRING);

  const rotateX = useTransform(smoothPointerY, [-0.5, 0.5], allowTilt ? [maxTilt, -maxTilt] : [0, 0]);
  const rotateY = useTransform(smoothPointerX, [-0.5, 0.5], allowTilt ? [-maxTilt, maxTilt] : [0, 0]);

  const elevationY = useSpring(0, ELEVATION_SPRING);
  const hoverScale = useSpring(1, ELEVATION_SPRING);

  const isActive = isHovered || isFocusedWithin;

  useEffect(() => {
    if (!allowTilt) {
      pointerX.set(0);
      pointerY.set(0);
    }
  }, [allowTilt, pointerX, pointerY]);

  useEffect(() => {
    if (allowElevation && isActive) {
      elevationY.set(-8);
      hoverScale.set(1.012);
    } else {
      elevationY.set(0);
      hoverScale.set(1);
    }
  }, [allowElevation, isActive, elevationY, hoverScale]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((!allowTilt && !allowSpotlight) || e.pointerType !== 'mouse' || !tiltLayerRef.current) {
      return;
    }
    const target = tiltLayerRef.current;
    const rect = tiltRectRef.current ?? target.getBoundingClientRect();
    tiltRectRef.current = rect;
    if (rect.width <= 0 || rect.height <= 0) return;

    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    if (allowSpotlight) {
      target.style.setProperty('--spotlight-x', `${(px * 100).toFixed(1)}%`);
      target.style.setProperty('--spotlight-y', `${(py * 100).toFixed(1)}%`);
    }

    if (allowTilt) {
      pointerX.set(px - 0.5);
      pointerY.set(py - 0.5);
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') {
      tiltRectRef.current = tiltLayerRef.current?.getBoundingClientRect() ?? null;
      setIsHovered(true);
    }
  };

  const handlePointerLeave = () => {
    tiltRectRef.current = null;
    setIsHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  useEffect(() => {
    if (!isHovered) return;
    const clearRect = () => {
      tiltRectRef.current = null;
    };
    window.addEventListener('scroll', clearRect, { passive: true });
    window.addEventListener('resize', clearRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', clearRect);
      window.removeEventListener('resize', clearRect);
    };
  }, [isHovered]);

  const handleFocus = () => {
    setIsFocusedWithin(true);
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsFocusedWithin(false);
    }
  };

  return (
    <motion.div
      ref={containerRef}
      id={id}
      style={{ opacity, scale: scrollScale, y: scrollY, perspective: 1200 }}
      className={`relative ${!reduceMotion && isActive ? 'will-change-transform' : ''} ${className}`}
      data-testid="scroll-linked-project-card"
      data-card-index={index}
      data-hovered={isActive ? 'true' : 'false'}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <motion.div
        ref={tiltLayerRef}
        style={{
          rotateX,
          rotateY,
          y: elevationY,
          scale: hoverScale,
        }}
        className={`relative rounded-2xl transition-shadow duration-300 ease-out ${
          !reduceMotion ? 'nexus-chroma-hover' : ''
        } ${
          isActive ? 'will-change-transform' : ''
        } ${
          allowElevation && isActive
            ? 'shadow-[0_28px_60px_-18px_rgba(15,23,42,0.55)] ring-1 ring-[var(--border-accent)]/45'
            : 'shadow-[0_8px_24px_-12px_rgba(15,23,42,0.28)]'
        } ${allowSpotlight ? 'nexus-spotlight-card' : ''}`}
      >
        <div className={!reduceMotion ? 'nexus-velocity-card rounded-2xl' : 'rounded-2xl'}>
          {children}
        </div>

        {floatingToolbar && (
          <motion.div
            initial={false}
            animate={
              isActive
                ? { y: 0, scale: 1 }
                : { y: 6, scale: 0.96 }
            }
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className={`absolute -top-4 left-3 sm:left-6 z-30 transition-opacity duration-200 ${
              isActive
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-100 sm:opacity-0 sm:pointer-events-none'
            }`}
          >
            {floatingToolbar}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
};
