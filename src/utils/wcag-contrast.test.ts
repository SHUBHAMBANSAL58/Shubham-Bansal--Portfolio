import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Calculates WCAG 2.2 Relative Luminance for an sRGB hex or RGB color
 * Specification: https://www.w3.org/WAI/GL/wiki/Relative_luminance
 */
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    const s = val / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Parses Hex color to [R, G, B]
 */
export function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16),
      parseInt(cleaned[1] + cleaned[1], 16),
      parseInt(cleaned[2] + cleaned[2], 16)
    ];
  }
  return [
    parseInt(cleaned.slice(0, 2), 16),
    parseInt(cleaned.slice(2, 4), 16),
    parseInt(cleaned.slice(4, 6), 16)
  ];
}

/**
 * Calculates WCAG 2.2 Contrast Ratio between foreground and background colors
 */
export function calculateContrastRatio(fgHex: string, bgHex: string): number {
  const [r1, g1, b1] = hexToRgb(fgHex);
  const [r2, g2, b2] = hexToRgb(bgHex);
  const lum1 = getRelativeLuminance(r1, g1, b1);
  const lum2 = getRelativeLuminance(r2, g2, b2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

import fs from 'node:fs';
import path from 'node:path';

/**
 * Composites a semi-transparent RGBA color over an opaque hex backdrop
 */
export function compositeRgbaOverHex(
  r: number,
  g: number,
  b: number,
  alpha: number,
  backdropHex: string
): [number, number, number] {
  const [br, bg, bb] = hexToRgb(backdropHex);
  return [
    Math.round(r * alpha + br * (1 - alpha)),
    Math.round(g * alpha + bg * (1 - alpha)),
    Math.round(b * alpha + bb * (1 - alpha)),
  ];
}

export function parseCssColorToRgb(colorStr: string, backdropHex = '#030712'): [number, number, number] {
  const trimmed = colorStr.trim();
  if (trimmed.startsWith('#')) {
    return hexToRgb(trimmed);
  }
  const match = trimmed.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (match) {
    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    const a = match[4] !== undefined ? Number(match[4]) : 1;
    return a < 1 ? compositeRgbaOverHex(r, g, b, a, backdropHex) : [r, g, b];
  }
  throw new Error(`Unsupported color token: ${colorStr}`);
}

export function calculateContrastAny(fg: string, bg: string, canvasBackdrop = '#030712'): number {
  const [r2, g2, b2] = parseCssColorToRgb(bg, canvasBackdrop);
  const bgLum = getRelativeLuminance(r2, g2, b2);
  // If fg has alpha, composite over resolved bg
  const bgHex = `#${[r2, g2, b2].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const [r1, g1, b1] = parseCssColorToRgb(fg, bgHex);
  const fgLum = getRelativeLuminance(r1, g1, b1);
  const brightest = Math.max(fgLum, bgLum);
  const darkest = Math.min(fgLum, bgLum);
  return Number(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
}

function extractCssTokens(block: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  const regex = /--([a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(block)) !== null) {
    tokens[`--${m[1]}`] = m[2].replace(/\/\*[\s\S]*?\*\//g, '').trim();
  }
  return tokens;
}

const cssContent = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf-8');
const lightBlock = cssContent.match(/:root\s*\{([\s\S]*?)\n\s*\}/)?.[1] || '';
const darkBlock = cssContent.match(/html\.dark\s*\{([\s\S]*?)\n\s*\}/)?.[1] || '';
const lightTokens = extractCssTokens(lightBlock);
const darkTokens = extractCssTokens(darkBlock);

test('WCAG 2.2 AA Contrast Compliance: Light Mode CSS Tokens & Button Utilities', () => {
  const canvas = lightTokens['--bg-canvas'];
  const card = lightTokens['--bg-card'];
  const surface = lightTokens['--bg-surface'];

  assert.ok(canvas && card && surface, 'Light surface CSS variables must be defined');

  // Text hierarchy against canvas, card, and surface
  for (const tokenName of ['--text-primary', '--text-secondary', '--text-body', '--text-muted', '--text-subtle', '--text-accent', '--text-cyan-accent', '--text-cyan-deep']) {
    const fg = lightTokens[tokenName];
    assert.ok(fg, `Light token ${tokenName} must exist`);
    const onCard = calculateContrastAny(fg, card, canvas);
    const onCanvas = calculateContrastAny(fg, canvas, canvas);
    const onSurface = calculateContrastAny(fg, surface, canvas);
    assert.ok(onCard >= 4.5, `Light ${tokenName} on --bg-card failed AA (${onCard}:1 < 4.5:1)`);
    assert.ok(onCanvas >= 4.5, `Light ${tokenName} on --bg-canvas failed AA (${onCanvas}:1 < 4.5:1)`);
    assert.ok(onSurface >= 4.5, `Light ${tokenName} on --bg-surface failed AA (${onSurface}:1 < 4.5:1)`);
  }

  // .theme-btn-* default + hover states
  const btnPrimaryDefault = calculateContrastAny(lightTokens['--btn-primary-text'], lightTokens['--btn-primary-bg'], canvas);
  const btnPrimaryHover = calculateContrastAny(lightTokens['--btn-primary-text'], lightTokens['--btn-primary-hover-bg'], canvas);
  assert.ok(btnPrimaryDefault >= 4.5, `Light .theme-btn-primary default failed AA (${btnPrimaryDefault}:1)`);
  assert.ok(btnPrimaryHover >= 4.5, `Light .theme-btn-primary hover failed AA (${btnPrimaryHover}:1)`);

  const btnSecDefault = calculateContrastAny(lightTokens['--btn-secondary-text'], lightTokens['--btn-secondary-bg'], canvas);
  const btnSecHover = calculateContrastAny(lightTokens['--btn-secondary-text'], lightTokens['--btn-secondary-hover-bg'], canvas);
  assert.ok(btnSecDefault >= 4.5, `Light .theme-btn-secondary default failed AA (${btnSecDefault}:1)`);
  assert.ok(btnSecHover >= 4.5, `Light .theme-btn-secondary hover failed AA (${btnSecHover}:1)`);

  const btnGhostDefault = calculateContrastAny(lightTokens['--btn-ghost-text'], lightTokens['--btn-ghost-bg'], canvas);
  const btnGhostHover = calculateContrastAny(lightTokens['--btn-ghost-text'], lightTokens['--btn-ghost-hover-bg'], canvas);
  assert.ok(btnGhostDefault >= 4.5, `Light .theme-btn-ghost default failed AA (${btnGhostDefault}:1)`);
  assert.ok(btnGhostHover >= 4.5, `Light .theme-btn-ghost hover failed AA (${btnGhostHover}:1)`);

  const btnCyanDefault = calculateContrastAny(lightTokens['--btn-cyan-text'], lightTokens['--btn-cyan-bg'], canvas);
  const btnCyanHover = calculateContrastAny(lightTokens['--btn-cyan-text'], lightTokens['--btn-cyan-hover-bg'], canvas);
  assert.ok(btnCyanDefault >= 4.5, `Light .theme-btn-cyan default failed AA (${btnCyanDefault}:1)`);
  assert.ok(btnCyanHover >= 4.5, `Light .theme-btn-cyan hover failed AA (${btnCyanHover}:1)`);

  // Navigation tokens
  const navDefault = calculateContrastAny(lightTokens['--nav-text'], lightTokens['--nav-bg'], canvas);
  const navActive = calculateContrastAny(lightTokens['--nav-text-active'], lightTokens['--nav-bg'], canvas);
  assert.ok(navDefault >= 4.5, `Light --nav-text failed AA (${navDefault}:1)`);
  assert.ok(navActive >= 4.5, `Light --nav-text-active failed AA (${navActive}:1)`);

  // Large Heading gradient stops on light canvas (>= 3.0:1 large text)
  for (const hex of ['#4f46e5', '#9333ea', '#0e7490']) {
    const ratio = calculateContrastRatio(hex, canvas);
    assert.ok(ratio >= 4.5, `Light Hero gradient stop ${hex} should be >= 4.5:1 on ${canvas} (got ${ratio}:1)`);
  }
});

test('WCAG 2.2 AA Contrast Compliance: Dark Mode CSS Tokens & Button Utilities', () => {
  const canvas = darkTokens['--bg-canvas'];
  const card = darkTokens['--bg-card'];
  const surface = darkTokens['--bg-surface'];

  assert.ok(canvas && card && surface, 'Dark surface CSS variables must be defined');

  for (const tokenName of ['--text-primary', '--text-secondary', '--text-body', '--text-muted', '--text-subtle', '--text-accent', '--text-cyan-accent', '--text-cyan-deep']) {
    const fg = darkTokens[tokenName];
    assert.ok(fg, `Dark token ${tokenName} must exist`);
    const onCard = calculateContrastAny(fg, card, canvas);
    const onCanvas = calculateContrastAny(fg, canvas, canvas);
    const onSurface = calculateContrastAny(fg, surface, canvas);
    assert.ok(onCard >= 4.5, `Dark ${tokenName} on --bg-card failed AA (${onCard}:1 < 4.5:1)`);
    assert.ok(onCanvas >= 4.5, `Dark ${tokenName} on --bg-canvas failed AA (${onCanvas}:1 < 4.5:1)`);
    assert.ok(onSurface >= 4.5, `Dark ${tokenName} on --bg-surface failed AA (${onSurface}:1 < 4.5:1)`);
  }

  // .theme-btn-* default + hover states
  const btnPrimaryDefault = calculateContrastAny(darkTokens['--btn-primary-text'], darkTokens['--btn-primary-bg'], canvas);
  const btnPrimaryHover = calculateContrastAny(darkTokens['--btn-primary-text'], darkTokens['--btn-primary-hover-bg'], canvas);
  assert.ok(btnPrimaryDefault >= 4.5, `Dark .theme-btn-primary default failed AA (${btnPrimaryDefault}:1)`);
  assert.ok(btnPrimaryHover >= 4.5, `Dark .theme-btn-primary hover failed AA (${btnPrimaryHover}:1)`);

  const btnSecDefault = calculateContrastAny(darkTokens['--btn-secondary-text'], darkTokens['--btn-secondary-bg'], canvas);
  const btnSecHover = calculateContrastAny(darkTokens['--btn-secondary-text'], darkTokens['--btn-secondary-hover-bg'], canvas);
  assert.ok(btnSecDefault >= 4.5, `Dark .theme-btn-secondary default failed AA (${btnSecDefault}:1)`);
  assert.ok(btnSecHover >= 4.5, `Dark .theme-btn-secondary hover failed AA (${btnSecHover}:1)`);

  const btnGhostDefault = calculateContrastAny(darkTokens['--btn-ghost-text'], darkTokens['--btn-ghost-bg'], canvas);
  const btnGhostHover = calculateContrastAny(darkTokens['--btn-ghost-text'], darkTokens['--btn-ghost-hover-bg'], canvas);
  assert.ok(btnGhostDefault >= 4.5, `Dark .theme-btn-ghost default failed AA (${btnGhostDefault}:1)`);
  assert.ok(btnGhostHover >= 4.5, `Dark .theme-btn-ghost hover failed AA (${btnGhostHover}:1)`);

  const btnCyanDefault = calculateContrastAny(darkTokens['--btn-cyan-text'], darkTokens['--btn-cyan-bg'], canvas);
  const btnCyanHover = calculateContrastAny(darkTokens['--btn-cyan-text'], darkTokens['--btn-cyan-hover-bg'], canvas);
  assert.ok(btnCyanDefault >= 4.5, `Dark .theme-btn-cyan default failed AA (${btnCyanDefault}:1)`);
  assert.ok(btnCyanHover >= 4.5, `Dark .theme-btn-cyan hover failed AA (${btnCyanHover}:1)`);

  // Navigation tokens
  const navDefault = calculateContrastAny(darkTokens['--nav-text'], darkTokens['--nav-bg'], canvas);
  const navActive = calculateContrastAny(darkTokens['--nav-text-active'], darkTokens['--nav-bg'], canvas);
  assert.ok(navDefault >= 4.5, `Dark --nav-text failed AA (${navDefault}:1)`);
  assert.ok(navActive >= 4.5, `Dark --nav-text-active failed AA (${navActive}:1)`);
});

for (const themeName of ['midnight', 'aurora', 'cosmic-blue', 'monochrome'] as const) {
  test(`WCAG 2.2 AA Contrast Compliance: ${themeName} Theme Palette & Button Utilities`, () => {
    const match = cssContent.match(
      new RegExp(`html\\.dark\\[data-theme="${themeName}"\\]\\s*\\{([\\s\\S]*?)\\n\\s*\\}`)
    );
    assert.ok(match, `CSS block for data-theme="${themeName}" must exist`);
    const tokens = { ...darkTokens, ...extractCssTokens(match[1]) };
    const canvas = tokens['--bg-canvas'];
    const card = tokens['--bg-card'];
    const surface = tokens['--bg-surface'];

    for (const tokenName of ['--text-primary', '--text-secondary', '--text-body', '--text-muted', '--text-subtle', '--text-accent', '--text-cyan-accent', '--text-cyan-deep']) {
      const fg = tokens[tokenName];
      assert.ok(fg, `${themeName} token ${tokenName} must exist`);
      const onCard = calculateContrastAny(fg, card, canvas);
      const onCanvas = calculateContrastAny(fg, canvas, canvas);
      const onSurface = calculateContrastAny(fg, surface, canvas);
      assert.ok(onCard >= 4.5, `${themeName} ${tokenName} on --bg-card failed AA (${onCard}:1 < 4.5:1)`);
      assert.ok(onCanvas >= 4.5, `${themeName} ${tokenName} on --bg-canvas failed AA (${onCanvas}:1 < 4.5:1)`);
      assert.ok(onSurface >= 4.5, `${themeName} ${tokenName} on --bg-surface failed AA (${onSurface}:1 < 4.5:1)`);
    }

    const btnPrimaryDefault = calculateContrastAny(tokens['--btn-primary-text'], tokens['--btn-primary-bg'], canvas);
    const btnPrimaryHover = calculateContrastAny(tokens['--btn-primary-text'], tokens['--btn-primary-hover-bg'], canvas);
    assert.ok(btnPrimaryDefault >= 4.5, `${themeName} .theme-btn-primary default failed AA (${btnPrimaryDefault}:1)`);
    assert.ok(btnPrimaryHover >= 4.5, `${themeName} .theme-btn-primary hover failed AA (${btnPrimaryHover}:1)`);

    const btnSecDefault = calculateContrastAny(tokens['--btn-secondary-text'], tokens['--btn-secondary-bg'], canvas);
    const btnSecHover = calculateContrastAny(tokens['--btn-secondary-text'], tokens['--btn-secondary-hover-bg'], canvas);
    assert.ok(btnSecDefault >= 4.5, `${themeName} .theme-btn-secondary default failed AA (${btnSecDefault}:1)`);
    assert.ok(btnSecHover >= 4.5, `${themeName} .theme-btn-secondary hover failed AA (${btnSecHover}:1)`);

    const btnCyanDefault = calculateContrastAny(tokens['--btn-cyan-text'], tokens['--btn-cyan-bg'], canvas);
    const btnCyanHover = calculateContrastAny(tokens['--btn-cyan-text'], tokens['--btn-cyan-hover-bg'], canvas);
    assert.ok(btnCyanDefault >= 4.5, `${themeName} .theme-btn-cyan default failed AA (${btnCyanDefault}:1)`);
    assert.ok(btnCyanHover >= 4.5, `${themeName} .theme-btn-cyan hover failed AA (${btnCyanHover}:1)`);

    const navDefault = calculateContrastAny(tokens['--nav-text'], tokens['--nav-bg'], canvas);
    const navActive = calculateContrastAny(tokens['--nav-text-active'], tokens['--nav-bg'], canvas);
    assert.ok(navDefault >= 4.5, `${themeName} --nav-text failed AA (${navDefault}:1)`);
    assert.ok(navActive >= 4.5, `${themeName} --nav-text-active failed AA (${navActive}:1)`);
  });
}

test('WCAG 2.2 AA Contrast Compliance: signal (default dark) Engineering Console Theme', () => {
  const match = cssContent.match(
    /html\.dark\[data-theme="signal"\]\s*\{([\s\S]*?)\n\s*\}/
  );
  assert.ok(match, 'CSS block for data-theme="signal" must exist');
  const tokens = { ...darkTokens, ...extractCssTokens(match[1]) };
  const canvas = tokens['--bg-canvas'];
  const card = tokens['--bg-card'];
  const surface = tokens['--bg-surface'];

  for (const tokenName of ['--text-primary', '--text-secondary', '--text-body', '--text-muted', '--text-subtle', '--text-accent', '--text-cyan-accent', '--text-cyan-deep']) {
    const fg = tokens[tokenName];
    assert.ok(fg, `signal token ${tokenName} must exist`);
    assert.ok(calculateContrastAny(fg, canvas, canvas) >= 4.5, `signal ${tokenName} on canvas failed AA`);
    assert.ok(calculateContrastAny(fg, card, canvas) >= 4.5, `signal ${tokenName} on card failed AA`);
    assert.ok(calculateContrastAny(fg, surface, canvas) >= 4.5, `signal ${tokenName} on surface failed AA`);
  }

  for (const [label, fgKey, bgKey] of [
    ['btn-primary default', '--btn-primary-text', '--btn-primary-bg'],
    ['btn-primary hover', '--btn-primary-text', '--btn-primary-hover-bg'],
    ['btn-secondary default', '--btn-secondary-text', '--btn-secondary-bg'],
    ['btn-secondary hover', '--btn-secondary-text', '--btn-secondary-hover-bg'],
    ['btn-ghost default', '--btn-ghost-text', '--btn-ghost-bg'],
    ['btn-cyan default', '--btn-cyan-text', '--btn-cyan-bg'],
    ['nav default', '--nav-text', '--nav-bg'],
    ['nav active', '--nav-text-active', '--nav-bg'],
  ] as const) {
    const ratio = calculateContrastAny(tokens[fgKey], tokens[bgKey], canvas);
    assert.ok(ratio >= 4.5, `signal ${label} failed AA (${ratio}:1 < 4.5:1)`);
  }
});

test('WCAG 2.2 AA Contrast Compliance: paper (light counterpart) Engineering Console Theme', () => {
  const match = cssContent.match(
    /html\.light\[data-theme="paper"\]\s*\{([\s\S]*?)\n\s*\}/
  );
  assert.ok(match, 'CSS block for data-theme="paper" must exist');
  const tokens = { ...lightTokens, ...extractCssTokens(match[1]) };
  const canvas = tokens['--bg-canvas'];
  const card = tokens['--bg-card'];
  const surface = tokens['--bg-surface'];

  for (const tokenName of ['--text-primary', '--text-secondary', '--text-body', '--text-muted', '--text-subtle', '--text-accent', '--text-cyan-accent', '--text-cyan-deep']) {
    const fg = tokens[tokenName];
    assert.ok(fg, `paper token ${tokenName} must exist`);
    assert.ok(calculateContrastAny(fg, canvas, canvas) >= 4.5, `paper ${tokenName} on canvas failed AA`);
    assert.ok(calculateContrastAny(fg, card, canvas) >= 4.5, `paper ${tokenName} on card failed AA`);
    assert.ok(calculateContrastAny(fg, surface, canvas) >= 4.5, `paper ${tokenName} on surface failed AA`);
  }

  for (const [label, fgKey, bgKey] of [
    ['btn-primary default', '--btn-primary-text', '--btn-primary-bg'],
    ['btn-primary hover', '--btn-primary-text', '--btn-primary-hover-bg'],
    ['btn-secondary default', '--btn-secondary-text', '--btn-secondary-bg'],
    ['btn-secondary hover', '--btn-secondary-text', '--btn-secondary-hover-bg'],
    ['btn-ghost default', '--btn-ghost-text', '--btn-ghost-bg'],
    ['btn-cyan default', '--btn-cyan-text', '--btn-cyan-bg'],
    ['nav default', '--nav-text', '--nav-bg'],
    ['nav active', '--nav-text-active', '--nav-bg'],
  ] as const) {
    const ratio = calculateContrastAny(tokens[fgKey], tokens[bgKey], canvas);
    assert.ok(ratio >= 4.5, `paper ${label} failed AA (${ratio}:1 < 4.5:1)`);
  }
});

