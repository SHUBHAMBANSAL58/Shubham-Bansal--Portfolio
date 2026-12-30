import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProjectComparisonRows,
  buildRecruiterExecutiveSummary,
  buildRoleTailoredSummary,
  buildTechConstellationGraph,
  computeGithubAnalytics,
  extractDesignRevisions,
  interpretDesignPromptToPatch,
  parseRecruiterLensParam,
  rankProjectsForRoleLens,
  runPortfolioTechnicalAudit,
  sanitizeAiDesignPatch,
  searchPortfolioQuery,
  sortAndFilterProjects,
} from './portfolioIntelligence';
import {
  DEFAULT_DESIGN_SETTINGS,
  DESIGN_PRESETS,
  applyDesignSettingsToDocument,
  resolveDesignBackgroundMode,
} from './designTokens';
import {
  DEFAULT_VISITOR_PREFERENCES,
  resolveEffectiveAnimationIntensity,
  resolveVisitorEffectiveSettings,
  sanitizeVisitorPreferences,
} from './visitorPreferences';
import { getBaselinePortfolioData } from '../services/portfolioCms';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';
import { DEFAULT_NAVIGATION_CONFIG } from './cmsOwnerHelpers';
import type { CmsSnapshot, NormalizedGithubRepo } from '../types/cms';

test('computeGithubAnalytics calculates accurate language percentages and totals excluding hidden repos', () => {
  const repos: NormalizedGithubRepo[] = [
    {
      id: 1,
      repoName: 'alpha',
      fullName: 'u/alpha',
      description: 'a',
      htmlUrl: 'https://github.com/u/alpha',
      language: 'TypeScript',
      topics: [],
      stars: 12,
      forks: 3,
      pushedAt: '2026-04-01T10:00:00Z',
      updatedAt: '2026-04-01T10:00:00Z',
      createdAt: '2026-01-01T00:00:00Z',
      archived: false,
      fork: false,
      featured: true,
      hidden: false,
      unavailable: false,
      isLinkedToProject: true,
      lastSyncedAt: '2026-04-02T00:00:00Z',
    },
    {
      id: 2,
      repoName: 'beta',
      fullName: 'u/beta',
      description: 'b',
      htmlUrl: 'https://github.com/u/beta',
      language: 'TypeScript',
      topics: [],
      stars: 8,
      forks: 1,
      pushedAt: '2026-05-01T10:00:00Z',
      updatedAt: '2026-05-01T10:00:00Z',
      createdAt: '2026-02-01T00:00:00Z',
      archived: false,
      fork: false,
      featured: false,
      hidden: false,
      unavailable: false,
      isLinkedToProject: false,
      lastSyncedAt: '2026-04-02T00:00:00Z',
    },
    {
      id: 3,
      repoName: 'gamma',
      fullName: 'u/gamma',
      description: 'g',
      htmlUrl: 'https://github.com/u/gamma',
      language: 'Python',
      topics: [],
      stars: 5,
      forks: 2,
      pushedAt: '2026-03-01T10:00:00Z',
      updatedAt: '2026-03-01T10:00:00Z',
      createdAt: '2026-01-01T00:00:00Z',
      archived: true,
      fork: false,
      featured: false,
      hidden: false,
      unavailable: false,
      isLinkedToProject: false,
      lastSyncedAt: '2026-04-02T00:00:00Z',
    },
    {
      id: 4,
      repoName: 'secret-hidden',
      fullName: 'u/secret-hidden',
      description: 'hidden',
      htmlUrl: 'https://github.com/u/secret-hidden',
      language: 'Rust',
      topics: [],
      stars: 99,
      forks: 50,
      pushedAt: '2026-06-01T10:00:00Z',
      updatedAt: '2026-06-01T10:00:00Z',
      createdAt: '2026-01-01T00:00:00Z',
      archived: false,
      fork: false,
      featured: false,
      hidden: true,
      unavailable: false,
      isLinkedToProject: false,
      lastSyncedAt: '2026-04-02T00:00:00Z',
    },
  ];

  const summary = computeGithubAnalytics(repos);
  assert.equal(summary.totalVisibleRepos, 3);
  assert.equal(summary.totalStars, 25);
  assert.equal(summary.totalForks, 6);
  assert.equal(summary.linkedProjectCount, 1);
  assert.equal(summary.archivedCount, 1);
  assert.equal(summary.latestPushedAt, '2026-05-01T10:00:00Z');
  assert.equal(summary.topLanguage, 'TypeScript');
  assert.equal(
    summary.languages.reduce((sum, l) => sum + l.percentage, 0),
    100
  );
  assert.equal(summary.languages.some((l) => l.language === 'Rust'), false);
});

test('buildTechConstellationGraph maps categories, technologies, and published projects deterministically', () => {
  const baseline = getBaselinePortfolioData();
  const graph = buildTechConstellationGraph(baseline.skillCategories, baseline.projects);

  const categories = graph.nodes.filter((n) => n.kind === 'category');
  const techs = graph.nodes.filter((n) => n.kind === 'technology');
  const projNodes = graph.nodes.filter((n) => n.kind === 'project');

  assert.equal(categories.length, baseline.skillCategories.length);
  assert.ok(techs.length >= 6);
  assert.equal(
    projNodes.length,
    baseline.projects.filter((p) => p.status === 'published').length
  );
  assert.ok(graph.edges.some((e) => e.relation === 'category_skill'));
  assert.ok(graph.edges.some((e) => e.relation === 'skill_project'));

  for (const node of graph.nodes) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y) && Number.isFinite(node.z));
  }
});

test('runPortfolioTechnicalAudit catches critical and warning portfolio misconfigurations', () => {
  const baseline = getBaselinePortfolioData();
  const cleanAudit = runPortfolioTechnicalAudit({
    profile: baseline.profile,
    designSettings: DEFAULT_DESIGN_SETTINGS,
    projects: baseline.projects,
    skills: baseline.skillsFlat,
    experiences: baseline.experiences,
    certifications: baseline.certifications,
    navigation: DEFAULT_NAVIGATION_CONFIG,
  });
  assert.equal(cleanAudit.summary.critical, 0);
  assert.ok(cleanAudit.score >= 70);

  const brokenAudit = runPortfolioTechnicalAudit({
    profile: {
      ...baseline.profile,
      bio: '',
      resumeVisible: true,
      resumeUrl: '',
      seoTitle: '',
    },
    designSettings: DEFAULT_DESIGN_SETTINGS,
    projects: [
      {
        ...baseline.projects[0],
        githubUrl: 'javascript:alert(1)',
        status: 'published',
      },
    ],
    skills: [],
    experiences: baseline.experiences,
    certifications: baseline.certifications,
    navigation: DEFAULT_NAVIGATION_CONFIG,
  });

  assert.ok(brokenAudit.summary.critical >= 3);
  assert.ok(brokenAudit.summary.warning >= 2);
  assert.ok(brokenAudit.score < cleanAudit.score);
});

test('visitorPreferences layers backgroundMode & accessibility View over CMS design settings', () => {
  const clean = sanitizeVisitorPreferences({
    motionOverride: 'balanced',
    densityOverride: 'compact',
    backgroundOverride: 'aurora',
    highContrastMode: false,
  });
  assert.equal(clean.motionOverride, 'balanced');
  assert.equal(clean.densityOverride, 'compact');
  assert.equal(clean.backgroundOverride, 'aurora');
  assert.equal(clean.highContrastMode, false);

  const fallback = sanitizeVisitorPreferences({
    motionOverride: 'invalid' as never,
    densityOverride: 'huge' as never,
    backgroundOverride: 'laser' as never,
  });
  assert.deepEqual(fallback, DEFAULT_VISITOR_PREFERENCES);

  assert.equal(
    resolveEffectiveAnimationIntensity(DEFAULT_DESIGN_SETTINGS, 'inherit', true),
    'minimal'
  );
  assert.equal(
    resolveEffectiveAnimationIntensity(DEFAULT_DESIGN_SETTINGS, 'off', false),
    'off'
  );

  const resolved = resolveVisitorEffectiveSettings(
    DEFAULT_DESIGN_SETTINGS,
    { motionOverride: 'off', densityOverride: 'spacious', backgroundOverride: 'grid' },
    false
  );
  assert.equal(resolved.effectiveAnimationIntensity, 'off');
  assert.equal(resolved.effectiveBackgroundMode, 'grid');
  assert.equal(resolved.spacingDensity, 'spacious');
  assert.equal(resolved.enableThreeBackground, false);
  assert.equal(resolved.disableHeavyAnimations, true);

  const accessible = resolveVisitorEffectiveSettings(
    DEFAULT_DESIGN_SETTINGS,
    { highContrastMode: true },
    false
  );
  assert.equal(accessible.highContrastMode, true);
  assert.equal(accessible.cardStyle, 'solid');
  assert.equal(accessible.effectiveBackgroundMode, 'minimal');
  assert.equal(accessible.effectiveAnimationIntensity, 'off');
  assert.equal(accessible.enableThreeBackground, false);
  assert.equal(typeof applyDesignSettingsToDocument, 'function');
  assert.equal(resolveDesignBackgroundMode(DEFAULT_DESIGN_SETTINGS), 'cosmic');
});

test('interpretDesignPromptToPatch and sanitizeAiDesignPatch reject unsafe colors/enums and apply presets', () => {
  assert.ok(DESIGN_PRESETS.length >= 7);

  const cyber = interpretDesignPromptToPatch(
    'Make it cyber telemetry with compact spacing and minimal motion',
    DEFAULT_DESIGN_SETTINGS
  );
  assert.equal(cyber.patch.presetId, 'cyber-telemetry');
  assert.equal(cyber.patch.spacingDensity, 'compact');
  assert.equal(cyber.patch.animationIntensity, 'minimal');
  assert.equal(cyber.patch.disableHeavyAnimations, true);

  const aurora = interpretDesignPromptToPatch('Aurora light stream', DEFAULT_DESIGN_SETTINGS);
  assert.equal(aurora.patch.presetId, 'aurora-studio');
  assert.equal(aurora.patch.backgroundMode, 'aurora');

  const sanitized = sanitizeAiDesignPatch(
    {
      primaryColor: 'url(evil)',
      secondaryColor: '#0ea5e9',
      fontFamily: 'Comic Sans' as never,
      animationIntensity: 'balanced',
      backgroundMode: 'neural',
      buttonStyle: 'pill',
    },
    DEFAULT_DESIGN_SETTINGS
  );
  assert.equal(sanitized.primaryColor, DEFAULT_DESIGN_SETTINGS.primaryColor);
  assert.equal(sanitized.secondaryColor, '#0ea5e9');
  assert.equal(sanitized.fontFamily, undefined);
  assert.equal(sanitized.animationIntensity, 'balanced');
  assert.equal(sanitized.backgroundMode, 'neural');
  assert.equal(sanitized.buttonStyle, 'pill');
});

test('searchPortfolioQuery, sortAndFilterProjects, and buildProjectComparisonRows work deterministically', () => {
  const baseline = getBaselinePortfolioData();

  const matches = searchPortfolioQuery('SkillSync React', {
    projects: baseline.projects,
    skills: baseline.skillsFlat,
    experiences: baseline.experiences,
    certifications: baseline.certifications,
  });
  assert.ok(matches.length > 0);
  assert.equal(matches[0].kind, 'project');
  assert.equal(matches[0].projectId, 'skillsync-ai');

  const sortedByTitle = sortAndFilterProjects(baseline.projects, {
    category: 'All',
    query: '',
    sortBy: 'title',
  });
  assert.ok(sortedByTitle.length >= 3);
  assert.ok(sortedByTitle[0].title.localeCompare(sortedByTitle[1].title) <= 0);

  const filtered = sortAndFilterProjects(baseline.projects, {
    category: 'All',
    query: 'TypeScript',
    sortBy: 'featured',
  });
  assert.ok(filtered.some((p) => p.id === 'skillsync-ai'));
  assert.equal(
    filtered.some((p) => ['simple-ecommerce-store', 'project-management-tool', 'hrms-system'].includes(p.id)),
    false
  );

  const comparison = buildProjectComparisonRows(
    baseline.projects.slice(0, 2),
    PROJECT_ARCHITECTURES
  );
  assert.ok(comparison.length >= 6);
  assert.equal(comparison[0].values.length, 2);
});

test('buildRecruiterExecutiveSummary compiles live CMS profile, stack, education, and published deliverables', () => {
  const baseline = getBaselinePortfolioData();
  const summary = buildRecruiterExecutiveSummary({
    profile: baseline.profile,
    projects: baseline.projects,
    experiences: baseline.experiences,
    education: baseline.education,
    skillCategories: baseline.skillCategories,
    certifications: baseline.certifications,
  });

  assert.ok(summary.includes(baseline.profile.name));
  assert.ok(summary.includes(baseline.profile.email));
  assert.ok(summary.includes('CORE TECHNICAL STACK:'));
  assert.ok(summary.includes('VERIFIED EXPERIENCE:'));
  assert.ok(summary.includes('FEATURED DELIVERABLES:'));
  assert.ok(baseline.projects.some((p) => summary.includes(p.title)));
});

test('role-tailored recruiter helpers parse query params, rank live projects per lens, and include share URL', () => {
  assert.equal(parseRecruiterLensParam('ai'), 'ai');
  assert.equal(parseRecruiterLensParam('AI-ML'), 'ai');
  assert.equal(parseRecruiterLensParam('frontend'), 'frontend');
  assert.equal(parseRecruiterLensParam('fullstack'), 'fullstack');
  assert.equal(parseRecruiterLensParam('unknown'), null);

  const baseline = getBaselinePortfolioData();
  const aiRanked = rankProjectsForRoleLens(baseline.projects, 'ai', 4);
  assert.equal(aiRanked.length, 4);
  assert.ok(aiRanked.some((item) => item.project.id === 'aethergrid' || item.project.id === 'skillsync-ai'));
  assert.ok(aiRanked[0].score >= aiRanked[3].score);

  const shareUrl = 'https://example.com/?recruiter=ai';
  const aiSummary = buildRoleTailoredSummary(
    {
      profile: baseline.profile,
      projects: baseline.projects,
      experiences: baseline.experiences,
      education: baseline.education,
      skillCategories: baseline.skillCategories,
      certifications: baseline.certifications,
    },
    'ai',
    shareUrl
  );
  assert.ok(aiSummary.includes('Role Focus: AI & Applied ML'));
  assert.ok(aiSummary.includes(`Shareable Dossier: ${shareUrl}`));
  assert.ok(aiSummary.includes('Live: https://'));
});

test('extractDesignRevisions filters design snapshots, sanitizes unsafe tokens, and sorts newest-first', () => {
  const snapshots: CmsSnapshot[] = [
    {
      id: 'snap_backup_1',
      label: 'Full CMS Backup',
      createdBy: 'owner@example.com',
      itemCount: 40,
      snapshotData: { projectsCount: 5 },
      createdAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 'design_rev_old',
      label: 'Older Aurora Draft',
      createdBy: 'owner@example.com',
      itemCount: 1,
      snapshotData: {
        kind: 'design_revision',
        designSettings: {
          primaryColor: '#0284c7',
          backgroundMode: 'aurora',
          threeScenePreset: 'neural_lattice',
          fontFamily: 'BadFontFamily',
        },
      },
      createdAt: '2026-12-12T08:00:00.000Z',
    },
    {
      id: 'design_rev_new',
      label: 'Obsidian Hero V2',
      createdBy: 'owner@example.com',
      itemCount: 1,
      snapshotData: {
        kind: 'design_revision',
        designSettings: {
          primaryColor: '#4f46e5',
          secondaryColor: 'javascript:bad',
          backgroundMode: 'obsidian',
          threeScenePreset: 'prism_monolith',
        },
      },
      createdAt: '2026-12-15T12:00:00.000Z',
    },
  ];

  const revisions = extractDesignRevisions(snapshots, DEFAULT_DESIGN_SETTINGS);
  assert.equal(revisions.length, 2);
  assert.equal(revisions[0].id, 'design_rev_new');
  assert.equal(revisions[0].settings.backgroundMode, 'obsidian');
  assert.equal(revisions[0].settings.threeScenePreset, 'prism_monolith');
  assert.equal(revisions[0].settings.secondaryColor, DEFAULT_DESIGN_SETTINGS.secondaryColor);
  assert.equal(revisions[1].id, 'design_rev_old');
  assert.equal(revisions[1].settings.fontFamily, DEFAULT_DESIGN_SETTINGS.fontFamily);
});

