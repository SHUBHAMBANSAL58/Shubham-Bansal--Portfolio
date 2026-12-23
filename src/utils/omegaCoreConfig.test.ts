import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampOmegaPulse,
  getPresetSculptureSpec,
  resolveOmegaCoreMotion,
  resolveOmegaCorePalette,
  sanitizeHexColor,
} from './omegaCoreConfig.ts';

describe('Omega Core Config — Theme Palette & Motion', () => {
  it('sanitizes valid hex colors and falls back safely on malformed input', () => {
    assert.equal(sanitizeHexColor('#22d3ee', '#4f46e5'), '#22d3ee');
    assert.equal(sanitizeHexColor('javascript:alert(1)', '#4f46e5'), '#4f46e5');
    assert.equal(sanitizeHexColor('#123', '#0e7490'), '#0e7490');
    assert.equal(sanitizeHexColor(undefined, '#0e7490'), '#0e7490');
  });

  it('produces distinct calibrated dark and editorial light palettes with >= 0.25 ring roughness contrast', () => {
    const dark = resolveOmegaCorePalette({
      isDark: true,
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    const light = resolveOmegaCorePalette({
      isDark: false,
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    assert.notEqual(dark.ringOuter, light.ringOuter);
    assert.notEqual(dark.heartColor, light.heartColor);
    assert.ok(Math.abs(light.ringRoughnessMid - light.ringRoughnessOuter) >= 0.25);
    assert.equal(dark.satelliteColors.length, 3);
    assert.equal(light.satelliteColors.length, 3);
  });

  it('scales motion and disables drift/parallax cleanly under off intensity', () => {
    const off = resolveOmegaCoreMotion({
      isDark: true,
      scenePreset: 'orbital_core',
      animationIntensity: 'off',
    });
    const full = resolveOmegaCoreMotion({
      isDark: true,
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
      particleScale: 1,
    });
    assert.equal(off.timeScale, 0);
    assert.equal(off.enableDrift, false);
    assert.equal(off.enablePointerParallax, false);
    assert.equal(off.enableDisplacement, false);
    assert.ok(full.particleCount > off.particleCount);
    assert.equal(full.enablePointerParallax, true);
  });

  it('clamps pulse decay smoothly to [0, 1]', () => {
    assert.equal(clampOmegaPulse(1.4, 0.016), 1);
    const mid = clampOmegaPulse(0.8, 0.2);
    assert.ok(mid > 0.45 && mid < 0.6);
    assert.equal(clampOmegaPulse(0.05, 0.5), 0);
  });

  it('returns distinct geometry specs across all 4 ThreeScenePreset values', () => {
    const specs = [
      getPresetSculptureSpec('orbital_core'),
      getPresetSculptureSpec('neural_lattice'),
      getPresetSculptureSpec('prism_monolith'),
      getPresetSculptureSpec('nexus_helix'),
    ];
    const uniqueLabels = new Set(specs.map((s) => s.label));
    assert.equal(uniqueLabels.size, 4);
    for (const s of specs) {
      assert.ok(s.morphMode >= 0 && s.morphMode <= 1);
      assert.ok(s.displacementAmplitude > 0 && s.displacementAmplitude <= 0.3);
    }
  });

  it('produces distinct calibrated palettes for all dark theme variants including cosmic-blue', () => {
    const cosmicBlue = resolveOmegaCorePalette({
      isDark: true,
      themeVariant: 'cosmic-blue',
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    const aurora = resolveOmegaCorePalette({
      isDark: true,
      themeVariant: 'aurora',
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    const midnight = resolveOmegaCorePalette({
      isDark: true,
      themeVariant: 'midnight',
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    const monochrome = resolveOmegaCorePalette({
      isDark: true,
      themeVariant: 'monochrome',
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });
    const omegaDark = resolveOmegaCorePalette({
      isDark: true,
      themeVariant: 'omega-dark',
      scenePreset: 'orbital_core',
      animationIntensity: 'full',
    });

    const uniquePrimaries = new Set([
      cosmicBlue.corePrimary,
      aurora.corePrimary,
      midnight.corePrimary,
      monochrome.corePrimary,
      omegaDark.corePrimary,
    ]);
    assert.equal(uniquePrimaries.size, 5);
    assert.equal(cosmicBlue.ringOuter, '#38bdf8');
  });
});
