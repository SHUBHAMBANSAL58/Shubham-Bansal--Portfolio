import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyRenderProfile,
  EXPERIENCE_MODE_PRESETS,
  matchesExperiencePreset,
} from './renderingCapabilities';
import { DEFAULT_VISITOR_PREFERENCES } from './visitorPreferences';

test('classifyRenderProfile detects ECO for reduced motion, software GL, or missing WebGL', () => {
  assert.equal(
    classifyRenderProfile({
      hasWebGPU: false,
      webglVersion: 2,
      isSoftwareRenderer: true,
    }).profile,
    'ECO'
  );
  assert.equal(
    classifyRenderProfile({
      hasWebGPU: false,
      webglVersion: 0,
      isSoftwareRenderer: false,
    }).profile,
    'ECO'
  );
  const reduced = classifyRenderProfile({
    hasWebGPU: true,
    webglVersion: 2,
    isSoftwareRenderer: false,
    prefersReducedMotion: true,
  });
  assert.equal(reduced.profile, 'ECO');
  assert.equal(reduced.recommendedMotion, 'minimal');
});

test('classifyRenderProfile distinguishes MOBILE, BALANCED, and ULTRA profiles', () => {
  assert.equal(
    classifyRenderProfile({
      hasWebGPU: false,
      webglVersion: 2,
      isSoftwareRenderer: false,
      viewportWidth: 390,
      deviceMemoryGb: 8,
      hardwareConcurrency: 8,
    }).profile,
    'MOBILE'
  );
  assert.equal(
    classifyRenderProfile({
      hasWebGPU: false,
      webglVersion: 2,
      isSoftwareRenderer: false,
      viewportWidth: 1440,
      deviceMemoryGb: 4,
      hardwareConcurrency: 8,
    }).profile,
    'BALANCED'
  );
  const ultra = classifyRenderProfile({
    hasWebGPU: true,
    webglVersion: 2,
    isSoftwareRenderer: false,
    viewportWidth: 1440,
    deviceMemoryGb: 16,
    hardwareConcurrency: 12,
  });
  assert.equal(ultra.profile, 'ULTRA');
  assert.match(ultra.summary, /WebGPU/);
});

test('EXPERIENCE_MODE_PRESETS exposes all 5 modes with accurate matcher logic', () => {
  const ids = EXPERIENCE_MODE_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, [
    'cinematic',
    'professional',
    'interactive',
    'low-power',
    'accessible',
  ]);
  const accessible = EXPERIENCE_MODE_PRESETS.find((p) => p.id === 'accessible')!;
  assert.equal(matchesExperiencePreset(accessible, DEFAULT_VISITOR_PREFERENCES), false);
  assert.equal(
    matchesExperiencePreset(accessible, {
      ...DEFAULT_VISITOR_PREFERENCES,
      highContrastMode: true,
    }),
    true
  );
  const cinematic = EXPERIENCE_MODE_PRESETS.find((p) => p.id === 'cinematic')!;
  assert.equal(
    matchesExperiencePreset(cinematic, {
      motionOverride: 'full',
      backgroundOverride: 'cosmic',
      densityOverride: 'normal',
      highContrastMode: false,
    }),
    true
  );
});
