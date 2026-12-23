import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  APEX_ENVIRONMENT_PRESETS,
  getSceneDirectorTarget,
  getShaderBackdropWeights,
  getShaderBackdropWeightsForPreset,
  lerpSceneScalar,
  resolveSceneStateForSection,
} from './sceneDirector.ts';

describe('Scene Director — State Resolution & Transitions', () => {
  it('maps portfolio sections to appropriate 3D environment states', () => {
    assert.equal(resolveSceneStateForSection('home', 'cosmic'), 'hero');
    assert.equal(resolveSceneStateForSection('projects', 'cosmic'), 'projects');
    assert.equal(resolveSceneStateForSection('github', 'aurora'), 'projects');
    assert.equal(resolveSceneStateForSection('skills', 'neural'), 'technology');
    assert.equal(resolveSceneStateForSection('experience', 'grid'), 'architecture');
    assert.equal(resolveSceneStateForSection('about', 'cosmic'), 'atmospheric');
  });

  it('forces minimal environment state for minimal and obsidian modes', () => {
    assert.equal(resolveSceneStateForSection('projects', 'minimal'), 'minimal');
    assert.equal(resolveSceneStateForSection('skills', 'obsidian'), 'minimal');
    assert.equal(resolveSceneStateForSection('home', 'minimal'), 'minimal');
  });

  it('elevates crystal and holographic project views to architecture state', () => {
    assert.equal(resolveSceneStateForSection('projects', 'crystal'), 'architecture');
    assert.equal(resolveSceneStateForSection('github', 'holographic'), 'architecture');
  });

  it('returns distinct director parameters for hero vs technology vs minimal', () => {
    const hero = getSceneDirectorTarget('home', 'cosmic');
    const tech = getSceneDirectorTarget('skills', 'neural');
    const minimal = getSceneDirectorTarget('home', 'minimal');
    assert.ok(tech.morphWeight > hero.morphWeight);
    assert.ok(hero.rotationSpeedScale > minimal.rotationSpeedScale);
    assert.equal(minimal.shaderPulseBoost, 0);
  });

  it('smoothly clamps scalar interpolation', () => {
    assert.equal(lerpSceneScalar(0, 10, 0.5), 5);
    assert.equal(lerpSceneScalar(0, 10, -2), 0);
    assert.equal(lerpSceneScalar(0, 10, 5), 10);
  });

  it('defines 12 unique Apex Infinity environment presets and resolves shader weights safely', () => {
    assert.equal(APEX_ENVIRONMENT_PRESETS.length, 12);
    const ids = new Set(APEX_ENVIRONMENT_PRESETS.map((p) => p.id));
    assert.equal(ids.size, 12);

    const auroraWeights = getShaderBackdropWeights('aurora');
    const obsidianWeights = getShaderBackdropWeights('obsidian');
    const minimalWeights = getShaderBackdropWeights('minimal');
    const universeWeights = getShaderBackdropWeights('particle_universe');
    const nebulaWeights = getShaderBackdropWeightsForPreset('nebula-dream', 'cosmic');
    const liquidWeights = getShaderBackdropWeightsForPreset('liquid-quantum', 'aurora');

    assert.ok(auroraWeights.fluidStrength > 0.6);
    assert.ok(auroraWeights.driftSpeed > 0);
    assert.equal(obsidianWeights.fluidStrength, 0);
    assert.equal(minimalWeights.fluidStrength, 0);
    assert.ok(universeWeights.fluidStrength > 0.4);
    assert.ok(nebulaWeights.fluidStrength > getShaderBackdropWeights('cosmic').fluidStrength);
    assert.ok(liquidWeights.warpScale > auroraWeights.warpScale);
  });
});

