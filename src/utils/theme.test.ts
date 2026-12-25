import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitialTheme,
  getInitialThemeVariant,
  getThemeModeForVariant,
  isDarkThemeVariant,
  isValidThemeVariant,
  resolveThemeVariantFromInput,
  resolveThemeVariantFromLegacy,
  THEME_STORAGE_KEY,
  THEME_VARIANT_STORAGE_KEY,
  THEME_VARIANTS,
} from './theme';

test('getInitialTheme defaults to dark when localStorage is empty', () => {
  assert.equal(getInitialTheme(), 'dark');
});

test('getInitialThemeVariant defaults to omega-dark outside browser', () => {
  assert.equal(getInitialThemeVariant(), 'omega-dark');
});

test('storage keys use unique sb_portfolio namespace', () => {
  assert.equal(THEME_STORAGE_KEY, 'sb_portfolio_theme');
  assert.equal(THEME_VARIANT_STORAGE_KEY, 'sb_portfolio_theme_variant');
});

test('THEME_VARIANTS defines signal, paper, and all 6 legacy themes with unique ids', () => {
  const ids = THEME_VARIANTS.map((v) => v.id);
  assert.deepEqual(ids, [
    'signal',
    'paper',
    'omega-dark',
    'neural-light',
    'midnight',
    'aurora',
    'cosmic-blue',
    'monochrome',
  ]);
  assert.equal(new Set(ids).size, 8);
});

test('dark and light mode mapping matches each theme variant', () => {
  assert.equal(isDarkThemeVariant('signal'), true);
  assert.equal(isDarkThemeVariant('paper'), false);
  assert.equal(isDarkThemeVariant('omega-dark'), true);
  assert.equal(isDarkThemeVariant('midnight'), true);
  assert.equal(isDarkThemeVariant('aurora'), true);
  assert.equal(isDarkThemeVariant('cosmic-blue'), true);
  assert.equal(isDarkThemeVariant('monochrome'), true);
  assert.equal(isDarkThemeVariant('neural-light'), false);
  assert.equal(getThemeModeForVariant('paper'), 'light');
  assert.equal(getThemeModeForVariant('neural-light'), 'light');
  assert.equal(getThemeModeForVariant('signal'), 'dark');
  assert.equal(getThemeModeForVariant('aurora'), 'dark');
  assert.equal(getThemeModeForVariant('cosmic-blue'), 'dark');
});

test('resolveThemeVariantFromLegacy preserves saved variant, migrates legacy keys, and respects prefers-color-scheme', () => {
  assert.equal(resolveThemeVariantFromLegacy('aurora', 'dark', true), 'aurora');
  assert.equal(resolveThemeVariantFromLegacy('omega-dark', 'dark', false), 'omega-dark');
  assert.equal(resolveThemeVariantFromLegacy('invalid', 'light', false), 'neural-light');
  assert.equal(resolveThemeVariantFromLegacy(null, 'dark', true), 'omega-dark');
  assert.equal(resolveThemeVariantFromLegacy(null, null, true), 'neural-light');
  assert.equal(resolveThemeVariantFromLegacy(null, null, false), 'omega-dark');
});

test('resolveThemeVariantFromInput supports exact IDs and convenient aliases', () => {
  assert.equal(resolveThemeVariantFromInput('signal'), 'signal');
  assert.equal(resolveThemeVariantFromInput('console'), 'signal');
  assert.equal(resolveThemeVariantFromInput('default'), 'omega-dark');
  assert.equal(resolveThemeVariantFromInput('paper'), 'paper');
  assert.equal(resolveThemeVariantFromInput('light'), 'neural-light');
  assert.equal(resolveThemeVariantFromInput('omega-dark'), 'omega-dark');
  assert.equal(resolveThemeVariantFromInput('omega'), 'omega-dark');
  assert.equal(resolveThemeVariantFromInput('neural'), 'neural-light');
  assert.equal(resolveThemeVariantFromInput('midnight'), 'midnight');
  assert.equal(resolveThemeVariantFromInput('AURORA'), 'aurora');
  assert.equal(resolveThemeVariantFromInput('cosmic-blue'), 'cosmic-blue');
  assert.equal(resolveThemeVariantFromInput('cosmic'), 'cosmic-blue');
  assert.equal(resolveThemeVariantFromInput('mono'), 'monochrome');
  assert.equal(resolveThemeVariantFromInput('unknown-theme'), null);
  assert.equal(isValidThemeVariant('signal'), true);
  assert.equal(isValidThemeVariant('paper'), true);
  assert.equal(isValidThemeVariant('cosmic-blue'), true);
  assert.equal(isValidThemeVariant('monochrome'), true);
  assert.equal(isValidThemeVariant('neon-rainbow'), false);
});
