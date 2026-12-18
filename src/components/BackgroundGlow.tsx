import React, { useEffect, useRef } from 'react';

/**
 * Lightweight ambient scene built with CSS.
 * Pointer lighting is only enabled for fine pointers; the Hero's Three.js
 * canvas provides the separate 3D layer.
 */
export const BackgroundGlow: React.FC = () => {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !window.matchMedia('(pointer: fine)').matches) return;

    let frameId = 0;
    let lastX = 50;
    let lastY = 18;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const nextX = (event.clientX / Math.max(window.innerWidth, 1)) * 100;
      const nextY = (event.clientY / Math.max(window.innerHeight, 1)) * 100;
      lastX = Math.max(0, Math.min(100, nextX));
      lastY = Math.max(0, Math.min(100, nextY));

      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        scene.style.setProperty('--pointer-x', `${lastX}%`);
        scene.style.setProperty('--pointer-y', `${lastY}%`);
        frameId = 0;
      });
    };

    const resetPointer = () => {
      scene.style.setProperty('--pointer-x', '50%');
      scene.style.setProperty('--pointer-y', '18%');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', resetPointer);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', resetPointer);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div ref={sceneRef} className="ambient-scene" aria-hidden="true">
      <div className="ambient-grid" />
      <div className="ambient-orb ambient-orb--indigo" />
      <div className="ambient-orb ambient-orb--violet" />
      <div className="ambient-orb ambient-orb--cyan" />
      <div className="ambient-ring ambient-ring--large" />
      <div className="ambient-ring ambient-ring--small" />
      <div className="ambient-sweep" />
      <div className="ambient-noise" />
      <div className="ambient-vignette" />
    </div>
  );
};
