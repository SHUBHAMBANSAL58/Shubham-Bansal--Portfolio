import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSpriteCacheKey,
  getCompanionWhisper,
  resolveCompanionPalette,
  stepCompanionKinematics,
  triggerCompanionPulse,
} from './nexusCompanionEngine';

describe('nexusCompanionEngine', () => {
  it('smoothly interpolates look coordinates and clamps extreme targets', () => {
    const initial = { lookX: 0, lookY: 0, tiltRad: 0, pulseEnergy: 0, bobPhase: 0 };
    const next = stepCompanionKinematics({
      current: initial,
      targetLookX: 5,
      targetLookY: -5,
      dtSeconds: 0.05,
      state: 'hover',
    });
    assert.ok(next.lookX > 0 && next.lookX <= 1);
    assert.ok(next.lookY < 0 && next.lookY >= -1);
    assert.ok(next.tiltRad > 0 && next.tiltRad <= 0.24);
  });

  it('triggers pulse energy and decays smoothly over time', () => {
    const initial = { lookX: 0, lookY: 0, tiltRad: 0, pulseEnergy: 0, bobPhase: 0 };
    const pulsed = triggerCompanionPulse(initial);
    assert.equal(pulsed.pulseEnergy, 1.0);
    const decayed = stepCompanionKinematics({
      current: pulsed,
      targetLookX: 0,
      targetLookY: 0,
      dtSeconds: 0.1,
      state: 'idle',
    });
    assert.ok(decayed.pulseEnergy < 1.0 && decayed.pulseEnergy > 0);
  });

  it('returns distinct palettes for all 6 theme variants and contextual section whispers', () => {
    const variants = ['omega-dark', 'neural-light', 'midnight', 'aurora', 'cosmic-blue', 'monochrome'];
    const shells = new Set(variants.map((v) => resolveCompanionPalette(v).shell));
    assert.equal(shells.size, 6);
    assert.match(getCompanionWhisper('projects'), /Galaxy View/i);
    assert.match(getCompanionWhisper('skills'), /Constellation/i);
    assert.equal(buildSpriteCacheKey('cosmic-blue', 56, 2), 'cosmic-blue:56:2');
  });
});
