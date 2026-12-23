import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampScrollVelocity,
  computeNormalizedVelocity,
  computeVelocitySkewDeg,
  computeVelocityChromaticPx,
  computeShaderScrollBoost,
  shouldEnableSmoothScroll,
  shouldEnableCustomCursor,
  resolveCursorLabel,
} from './scrollPhysics';

test('resolveCursorLabel prioritizes explicit labels and infers crisp domain cues', () => {
  assert.equal(resolveCursorLabel({ explicitLabel: 'view' }), 'VIEW');
  assert.equal(resolveCursorLabel({ explicitLabel: 'long custom label' }), 'LONG CUSTO');
  assert.equal(resolveCursorLabel({ ariaLabel: 'Copy code snippet' }), 'COPY');
  assert.equal(resolveCursorLabel({ textContent: 'Live Preview' }), 'DEMO');
  assert.equal(resolveCursorLabel({ href: 'https://github.com/SHUBHAMBANSAL58/demo' }), 'REPO');
  assert.equal(resolveCursorLabel({ href: 'https://evil-example.com/github.com' }), null);
  assert.equal(resolveCursorLabel({ href: 'https://github.com.evil-example.com/demo' }), null);
  assert.equal(resolveCursorLabel({ ariaLabel: 'Inspect full case study' }), 'VIEW');
  assert.equal(resolveCursorLabel({ textContent: 'Recruiter Quick View' }), 'OPEN');
  assert.equal(resolveCursorLabel({ isExternalLink: true, href: 'https://example.com' }), 'OPEN');
  assert.equal(resolveCursorLabel({ isExternalLink: true, href: 'mailto:test@example.com' }), null);
  assert.equal(resolveCursorLabel({ textContent: 'Save' }), null);
});

test('clampScrollVelocity safely bounds extreme values and non-finite inputs', () => {
  assert.equal(clampScrollVelocity(0), 0);
  assert.equal(clampScrollVelocity(5000, 2400), 2400);
  assert.equal(clampScrollVelocity(-9999, 2400), -2400);
  assert.equal(clampScrollVelocity(Number.NaN), 0);
  assert.equal(clampScrollVelocity(Number.POSITIVE_INFINITY), 0);
  assert.equal(clampScrollVelocity(120, 0), 0);
});

test('computeNormalizedVelocity applies dead-zone and normalizes to [-1, 1]', () => {
  assert.equal(computeNormalizedVelocity(10, 2400, 0.015), 0);
  assert.equal(computeNormalizedVelocity(-15, 2400, 0.015), 0);
  assert.equal(computeNormalizedVelocity(2400, 2400), 1);
  assert.equal(computeNormalizedVelocity(-1200, 2400), -0.5);
});

test('computeVelocitySkewDeg produces restrained symmetric optical skew', () => {
  assert.equal(computeVelocitySkewDeg(0), 0);
  const pos = computeVelocitySkewDeg(1200, 1.8);
  const neg = computeVelocitySkewDeg(-1200, 1.8);
  assert.ok(pos > 0 && pos <= 1.8);
  assert.equal(neg, -pos);
  assert.equal(computeVelocitySkewDeg(99999, 1.8), 1.8);
  assert.equal(computeVelocitySkewDeg(-99999, 1.8), -1.8);
});

test('computeVelocityChromaticPx returns non-negative clamped pixel offset', () => {
  assert.equal(computeVelocityChromaticPx(0), 0);
  assert.equal(computeVelocityChromaticPx(-2400, 1.6), 1.6);
  assert.equal(computeVelocityChromaticPx(1200, 1.6), 0.8);
});

test('computeShaderScrollBoost scales shader energy smoothly from velocity', () => {
  assert.equal(computeShaderScrollBoost(0), 0);
  assert.equal(computeShaderScrollBoost(2400), 1.4);
  assert.equal(computeShaderScrollBoost(-2400), 1.4);
});

test('shouldEnableSmoothScroll honors reduced motion, touch, contrast, and CMS intensity', () => {
  const base = {
    reducedMotion: false,
    isTouchDevice: false,
    animationIntensity: 'full' as const,
    highContrastMode: false,
    scrollEffectsEnabled: true,
  };
  assert.equal(shouldEnableSmoothScroll(base), true);
  assert.equal(shouldEnableSmoothScroll({ ...base, animationIntensity: 'balanced' }), true);
  assert.equal(shouldEnableSmoothScroll({ ...base, reducedMotion: true }), false);
  assert.equal(shouldEnableSmoothScroll({ ...base, isTouchDevice: true }), false);
  assert.equal(shouldEnableSmoothScroll({ ...base, highContrastMode: true }), false);
  assert.equal(shouldEnableSmoothScroll({ ...base, scrollEffectsEnabled: false }), false);
  assert.equal(shouldEnableSmoothScroll({ ...base, animationIntensity: 'minimal' }), false);
  assert.equal(shouldEnableSmoothScroll({ ...base, animationIntensity: 'off' }), false);
});

test('shouldEnableCustomCursor activates only for fine desktop pointers with motion enabled', () => {
  const base = {
    reducedMotion: false,
    hasFinePointer: true,
    animationIntensity: 'full' as const,
    highContrastMode: false,
    cursorLightingEnabled: true,
  };
  assert.equal(shouldEnableCustomCursor(base), true);
  assert.equal(shouldEnableCustomCursor({ ...base, animationIntensity: 'balanced' }), true);
  assert.equal(shouldEnableCustomCursor({ ...base, hasFinePointer: false }), false);
  assert.equal(shouldEnableCustomCursor({ ...base, reducedMotion: true }), false);
  assert.equal(shouldEnableCustomCursor({ ...base, highContrastMode: true }), false);
  assert.equal(shouldEnableCustomCursor({ ...base, cursorLightingEnabled: false }), false);
  assert.equal(shouldEnableCustomCursor({ ...base, animationIntensity: 'minimal' }), false);
  assert.equal(shouldEnableCustomCursor({ ...base, animationIntensity: 'off' }), false);
});
