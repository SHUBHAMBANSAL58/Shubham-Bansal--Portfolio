import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPresentationSlides,
  buildPortfolioKnowledgeMap,
  filterPortfolioKnowledgeMap,
} from './portfolioUniverse';
import {
  DEFAULT_DESIGN_SETTINGS,
  DESIGN_PRESETS,
  clampDesignPercentage,
  resolveDesignBackgroundMode,
  resolveThreeScenePreset,
} from './designTokens';
import {
  resolveVisitorEffectiveSettings,
  sanitizeVisitorPreferences,
} from './visitorPreferences';
import {
  findRelatedProjects,
  interpretDesignPromptToPatch,
  sanitizeAiDesignPatch,
} from './portfolioIntelligence';
import { getBaselinePortfolioData } from '../services/portfolioCms';

test('buildPresentationSlides creates complete ordered slides grounded in portfolio data', () => {
  const baseline = getBaselinePortfolioData();
  const slides = buildPresentationSlides(baseline);

  assert.ok(slides.length >= 6);
  assert.equal(slides[0].kind, 'hero');
  assert.equal(slides[0].title, baseline.profile.name);
  assert.ok(slides.some((s) => s.kind === 'project'));
  assert.ok(slides.some((s) => s.kind === 'architecture'));
  assert.ok(slides.some((s) => s.kind === 'skills_certs'));
  assert.equal(slides[slides.length - 1].kind, 'contact');
});

test('buildPortfolioKnowledgeMap and filterPortfolioKnowledgeMap produce connected valid nodes', () => {
  const baseline = getBaselinePortfolioData();
  const map = buildPortfolioKnowledgeMap(baseline);

  assert.ok(map.nodes.length >= 12);
  assert.ok(map.edges.length >= 8);

  const ids = new Set(map.nodes.map((n) => n.id));
  for (const n of map.nodes) {
    assert.ok(Number.isFinite(n.x) && n.x >= 0 && n.x <= 1000);
    assert.ok(Number.isFinite(n.y) && n.y >= 0 && n.y <= 600);
  }
  for (const e of map.edges) {
    assert.ok(ids.has(e.source));
    assert.ok(ids.has(e.target));
  }

  const projectsOnly = filterPortfolioKnowledgeMap(map, { category: 'project', query: '' });
  assert.ok(projectsOnly.nodes.length >= 1);
  assert.ok(projectsOnly.nodes.every((n) => n.category === 'project'));

  const reactSearch = filterPortfolioKnowledgeMap(map, { category: 'all', query: 'react' });
  assert.ok(reactSearch.nodes.some((n) => n.label.toLowerCase().includes('react')));
});

test('holographic background mode is supported across presets, design prompt, and visitor preferences', () => {
  assert.ok(DESIGN_PRESETS.some((p) => p.id === 'holographic-space' && p.patch.backgroundMode === 'holographic'));
  assert.equal(
    resolveDesignBackgroundMode({ ...DEFAULT_DESIGN_SETTINGS, backgroundMode: 'holographic' }),
    'holographic'
  );

  const prefs = sanitizeVisitorPreferences({ backgroundOverride: 'holographic' });
  assert.equal(prefs.backgroundOverride, 'holographic');

  const promptMatch = interpretDesignPromptToPatch('Obsidian aurora holographic prism look', DEFAULT_DESIGN_SETTINGS);
  assert.equal(promptMatch.patch.backgroundMode, 'holographic');

  const sanitized = sanitizeAiDesignPatch({ backgroundMode: 'holographic' }, DEFAULT_DESIGN_SETTINGS);
  assert.equal(sanitized.backgroundMode, 'holographic');
});

test('obsidian background, threeScenePreset, and atmosphere studio settings resolve cleanly and clamp bounds', () => {
  assert.equal(
    resolveDesignBackgroundMode({ ...DEFAULT_DESIGN_SETTINGS, backgroundMode: 'obsidian' }),
    'obsidian'
  );
  assert.equal(resolveThreeScenePreset({ threeScenePreset: 'neural_lattice' }), 'neural_lattice');
  assert.equal(resolveThreeScenePreset({ threeScenePreset: 'invalid' as never }), 'orbital_core');
  assert.equal(clampDesignPercentage(140), 100);
  assert.equal(clampDesignPercentage(-25), 0);
  assert.equal(clampDesignPercentage(undefined, 75), 75);

  const studioResolved = resolveVisitorEffectiveSettings(
    {
      ...DEFAULT_DESIGN_SETTINGS,
      backgroundMode: 'obsidian',
      threeScenePreset: 'prism_monolith',
      auroraIntensity: 40,
      particleIntensity: 60,
      showBackgroundGrid: false,
      enableCursorLighting: true,
      enableCardTilt: false,
      enableScrollEffects: true,
    },
    {},
    false
  );
  assert.equal(studioResolved.effectiveBackgroundMode, 'obsidian');
  assert.equal(studioResolved.effectiveThreeScenePreset, 'prism_monolith');
  assert.equal(studioResolved.effectiveAuroraIntensity, 40);
  assert.equal(studioResolved.effectiveParticleIntensity, 60);
  assert.equal(studioResolved.effectiveShowBackgroundGrid, false);
  assert.equal(studioResolved.effectiveEnableCursorLighting, true);
  assert.equal(studioResolved.effectiveEnableCardTilt, false);
  assert.equal(studioResolved.effectiveEnableScrollEffects, true);

  const motionOffResolved = resolveVisitorEffectiveSettings(
    DEFAULT_DESIGN_SETTINGS,
    { motionOverride: 'off' },
    false
  );
  assert.equal(motionOffResolved.effectiveAuroraIntensity, 0);
  assert.equal(motionOffResolved.effectiveParticleIntensity, 0);
  assert.equal(motionOffResolved.effectiveEnableCardTilt, false);
  assert.equal(motionOffResolved.effectiveEnableCursorLighting, false);

  const latticePrompt = interpretDesignPromptToPatch('neural lattice obsidian architecture', DEFAULT_DESIGN_SETTINGS);
  assert.equal(latticePrompt.patch.threeScenePreset, 'neural_lattice');

  const sanitizedStudio = sanitizeAiDesignPatch(
    {
      backgroundMode: 'obsidian',
      threeScenePreset: 'prism_monolith',
      auroraIntensity: 180,
      particleIntensity: -10,
      enableCardTilt: false,
    },
    DEFAULT_DESIGN_SETTINGS
  );
  assert.equal(sanitizedStudio.backgroundMode, 'obsidian');
  assert.equal(sanitizedStudio.threeScenePreset, 'prism_monolith');
  assert.equal(sanitizedStudio.auroraIntensity, 100);
  assert.equal(sanitizedStudio.particleIntensity, 0);
  assert.equal(sanitizedStudio.enableCardTilt, false);
});

test('findRelatedProjects ranks matching published projects without including target or drafts', () => {
  const baseline = getBaselinePortfolioData();
  const target = baseline.projects[0];
  const withDraft = [
    ...baseline.projects,
    {
      ...baseline.projects[1],
      id: 'unpublished-draft-proj',
      status: 'draft' as const,
    },
  ];

  const related = findRelatedProjects(target, withDraft, 3);
  assert.ok(related.length >= 1 && related.length <= 3);
  assert.ok(related.every((item) => item.project.id !== target.id));
  assert.ok(related.every((item) => item.project.id !== 'unpublished-draft-proj'));
});
