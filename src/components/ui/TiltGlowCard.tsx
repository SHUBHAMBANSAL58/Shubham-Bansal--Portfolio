import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { useCmsPortfolio } from '../../context/CmsContext';

export interface TiltGlowCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glowColor?: 'accent' | 'emerald' | 'cyan' | 'amber';
}

const GLOW_SHADOW_CLASSES: Record<NonNullable<TiltGlowCardProps['glowColor']>, string> = {
  accent:
    'hover:shadow-[0_14px_34px_-14px_rgba(99,102,241,0.34)] dark:hover:shadow-[0_18px_38px_-14px_rgba(99,102,241,0.38)] hover:border-[var(--border-accent)]',
  emerald:
    'hover:shadow-[0_14px_34px_-14px_rgba(16,185,129,0.28)] dark:hover:shadow-[0_18px_38px_-14px_rgba(16,185,129,0.32)] hover:border-emerald-500/45',
  cyan:
    'hover:shadow-[0_14px_34px_-14px_rgba(6,182,212,0.28)] dark:hover:shadow-[0_18px_38px_-14px_rgba(6,182,212,0.32)] hover:border-cyan-500/45',
  amber:
    'hover:shadow-[0_14px_34px_-14px_rgba(245,158,11,0.26)] dark:hover:shadow-[0_18px_38px_-14px_rgba(245,158,11,0.3)] hover:border-amber-500/45',
};

const SPRING = { stiffness: 260, damping: 24, mass: 0.4 };

export const TiltGlowCard: React.FC<TiltGlowCardProps> = ({
  children,
  className = '',
  maxTilt = 4.5,
  glowColor = 'accent',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const systemReduced = useReducedMotion();
  const { effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();

  const allowTilt =
    !systemReduced &&
    effectiveDesignSettings.effectiveEnableCardTilt &&
    (effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced');

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, SPRING);
  const smoothY = useSpring(pointerY, SPRING);

  const rotateX = useTransform(smoothY, [-0.5, 0.5], allowTilt ? [maxTilt, -maxTilt] : [0, 0]);
  const rotateY = useTransform(smoothX, [-0.5, 0.5], allowTilt ? [-maxTilt, maxTilt] : [0, 0]);
  const y = useSpring(hovered && allowTilt ? -4 : 0, SPRING);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!allowTilt || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) - 0.5);
    pointerY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)) - 0.5);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transformPerspective: 900,
        rotateX,
        rotateY,
        y,
      }}
      className={`transition-shadow duration-300 ${
        hovered ? 'will-change-transform' : ''
      } ${GLOW_SHADOW_CLASSES[glowColor]} ${className}`}
    >
      {children}
    </motion.div>
  );
};
