import React from 'react';

/**
 * Lightweight ambient scene built entirely with CSS.
 * The Hero's Three.js canvas supplies the interactive 3D layer;
 * this component adds atmosphere without adding network or GPU dependencies.
 */
export const BackgroundGlow: React.FC = () => {
  return (
    <div className="ambient-scene" aria-hidden="true">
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
