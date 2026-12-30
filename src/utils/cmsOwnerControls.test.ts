import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DESIGN_SETTINGS,
  computeDesignCssVariables,
  resetIndividualDesignField,
  sanitizeHexColor,
} from './designTokens';
import {
  buildPortfolioCsvExport,
  buildPortfolioJsonExport,
  validateAndPreviewCmsImport,
} from './cmsImportExport';
import {
  DEFAULT_CMS_PAGES,
  DEFAULT_NAVIGATION_CONFIG,
  buildDefaultHomeSections,
  buildRecycleBinEntry,
  duplicateCmsRecord,
  moveArrayItemOrder,
  normalizePageSlug,
  sanitizeNavigationConfig,
} from './cmsOwnerHelpers';
import {
  getBaselinePortfolioData,
  DEFAULT_VISIBLE_SECTIONS,
  findPurgeableRecycleBinItems,
} from '../services/portfolioCms';

test('designTokens sanitizes hex colors and computes CSS variables cleanly', () => {
  assert.equal(sanitizeHexColor('#abc', '#000000'), '#aabbcc');
  assert.equal(sanitizeHexColor('javascript:alert(1)', '#4f46e5'), '#4f46e5');

  const vars = computeDesignCssVariables(
    {
      ...DEFAULT_DESIGN_SETTINGS,
      primaryColor: '#2563eb',
      secondaryColor: '#10b981',
      cardRadius: 'sharp',
      buttonStyle: 'pill',
      fontFamily: 'Inter',
    },
    true
  );

  assert.equal(vars['--btn-primary-bg'], '#2563eb');
  assert.equal(vars['--cms-card-radius'], '0.25rem');
  assert.equal(vars['--cms-btn-radius'], '9999px');
  assert.ok(vars['--font-sans'].includes('Inter'));

  const resetFont = resetIndividualDesignField(
    { ...DEFAULT_DESIGN_SETTINGS, fontFamily: 'Poppins' },
    'fontFamily'
  );
  assert.equal(resetFont.fontFamily, DEFAULT_DESIGN_SETTINGS.fontFamily);
});

test('cmsOwnerHelpers handles slug normalization, reordering, duplication, navigation sanitization, and recycle bin', () => {
  assert.equal(normalizePageSlug('admin'), 'custom-page');
  assert.equal(normalizePageSlug('My New Case Studies!'), 'my-new-case-studies');

  const list = [
    { id: 'a', displayOrder: 1, title: 'Alpha' },
    { id: 'b', displayOrder: 2, title: 'Beta' },
    { id: 'c', displayOrder: 3, title: 'Gamma' },
  ];
  const moved = moveArrayItemOrder(list, 2, 0);
  assert.deepEqual(
    moved.map((x) => [x.id, x.displayOrder]),
    [
      ['c', 1],
      ['a', 2],
      ['b', 3],
    ]
  );

  const dup = duplicateCmsRecord({ id: 'proj_1', title: 'SkillSync AI', status: 'published', displayOrder: 1 }, 'proj');
  assert.equal(dup.status, 'draft');
  assert.equal(dup.title, 'SkillSync AI (Copy)');
  assert.notEqual(dup.id, 'proj_1');

  const sanitizedNav = sanitizeNavigationConfig({
    headerLinks: [
      { id: '1', label: 'XSS', href: 'javascript:alert(1)', location: 'header', linkType: 'external', visible: true, displayOrder: 1 },
      { id: '2', label: 'Projects', href: 'projects', location: 'header', linkType: 'anchor', visible: true, displayOrder: 2 },
    ],
    footerLinks: DEFAULT_NAVIGATION_CONFIG.footerLinks,
  });
  assert.equal(sanitizedNav.headerLinks[0].href, '#');
  assert.equal(sanitizedNav.headerLinks[1].href, '#projects');

  const bin = buildRecycleBinEntry('cmsProjects', 'projects', 'p1', 'Test Proj', 'Summary', 'owner@test.com', {
    id: 'p1',
    title: 'Test Proj',
    githubRepoName: undefined,
    nested: { keep: 'ok', drop: undefined, items: [1, undefined, 'x'] },
  });
  assert.equal(bin.originalCollection, 'cmsProjects');
  assert.equal(bin.payload.id, 'p1');
  assert.equal('githubRepoName' in bin.payload, false);
  assert.deepEqual(bin.payload.nested, { keep: 'ok', items: [1, 'x'] });

  const sections = buildDefaultHomeSections(DEFAULT_VISIBLE_SECTIONS);
  assert.equal(sections.length, 12);
  assert.equal(DEFAULT_CMS_PAGES[0].slug, 'home');
});

test('getBaselinePortfolioData projects never emit undefined githubRepoName keys', () => {
  const baseline = getBaselinePortfolioData();
  const hasUndefined = (val: unknown): boolean => {
    if (val === undefined) return true;
    if (Array.isArray(val)) return val.some(hasUndefined);
    if (val && typeof val === 'object') {
      return Object.values(val as Record<string, unknown>).some(hasUndefined);
    }
    return false;
  };
  for (const p of baseline.projects) {
    assert.equal(hasUndefined(p), false, `Project ${p.id} contains undefined values`);
  }
  for (const removedId of ['simple-ecommerce-store', 'project-management-tool', 'hrms-system']) {
    assert.equal(
      baseline.projects.some((p) => p.id === removedId),
      false,
      `Removed project ${removedId} must not exist in baseline.projects`
    );
    assert.ok(
      baseline.profile.suppressedIds?.projects?.includes(removedId),
      `Removed project ${removedId} must be in baseline suppressedIds.projects`
    );
  }
  assert.equal(
    baseline.achievements.some((a) => a.id === 'ach-hrms-colead'),
    false
  );
  assert.ok(baseline.profile.suppressedIds?.achievements?.includes('ach-hrms-colead'));
  for (const p of baseline.projects) {
    assert.equal('githubRepoName' in p && p.githubRepoName === undefined, false);
  }
});

test('findPurgeableRecycleBinItems selects only permanently removed projects and achievement', () => {
  const sampleBin = [
    { id: 'b1', originalCollection: 'cmsProjects', originalId: 'simple-ecommerce-store' },
    { id: 'b2', originalCollection: 'cmsProjects', originalId: 'project-management-tool' },
    { id: 'b3', originalCollection: 'cmsProjects', originalId: 'hrms-system' },
    { id: 'b4', originalCollection: 'cmsAchievements', originalId: 'ach-hrms-colead' },
    { id: 'b5', originalCollection: 'cmsProjects', originalId: 'skillsync-ai' },
    { id: 'b6', originalCollection: 'cmsAchievements', originalId: 'ach-ibm-credly' },
  ];
  const purgeable = findPurgeableRecycleBinItems(sampleBin);
  assert.deepEqual(
    purgeable.map((x) => x.id),
    ['b1', 'b2', 'b3', 'b4']
  );
});

test('cmsImportExport builds JSON/CSV exports and runs strict schema preview validation', () => {
  const baseline = getBaselinePortfolioData();
  const json = buildPortfolioJsonExport({
    siteConfig: baseline.profile,
    designSettings: DEFAULT_DESIGN_SETTINGS,
    navigation: DEFAULT_NAVIGATION_CONFIG,
    pages: DEFAULT_CMS_PAGES,
    sections: buildDefaultHomeSections(DEFAULT_VISIBLE_SECTIONS),
    projects: baseline.projects,
    skills: baseline.skillsFlat,
    experiences: baseline.experiences,
    education: baseline.education,
    certifications: baseline.certifications,
    achievements: baseline.achievements,
    linkedinUpdates: baseline.linkedinUpdates,
    activityFeed: baseline.activityFeed,
  });

  const csv = buildPortfolioCsvExport({
    projects: baseline.projects,
    skills: baseline.skillsFlat,
    experiences: baseline.experiences,
    education: baseline.education,
    certifications: baseline.certifications,
    achievements: baseline.achievements,
    linkedinUpdates: baseline.linkedinUpdates,
    pages: DEFAULT_CMS_PAGES,
  });
  assert.ok(csv.includes('projects,skillsync-ai'));

  const previewSame = validateAndPreviewCmsImport(
    json,
    {
      projects: baseline.projects,
      skills: baseline.skillsFlat,
      experiences: baseline.experiences,
      education: baseline.education,
      certifications: baseline.certifications,
      achievements: baseline.achievements,
      linkedinUpdates: baseline.linkedinUpdates,
      pages: DEFAULT_CMS_PAGES,
      sections: buildDefaultHomeSections(DEFAULT_VISIBLE_SECTIONS),
    },
    { skipExistingDuplicates: true }
  );
  assert.equal(previewSame.ok, true);
  assert.equal(previewSame.summary.newRecords, 0);
  assert.ok(previewSame.summary.duplicateSkipped > 0);
  assert.equal(previewSame.summary.invalidCount, 0);

  const badPayload = JSON.stringify({
    projects: [{ id: 'bad1' }],
    sections: [{ id: 'sec1', pageSlug: 'home', title: 'Hack', blockType: 'raw_script_eval' }],
    pages: [{ id: 'pg_admin', slug: 'admin', title: 'Admin Override' }],
  });
  const badPreview = validateAndPreviewCmsImport(badPayload, {
    projects: [],
    skills: [],
    experiences: [],
    education: [],
    certifications: [],
    achievements: [],
    linkedinUpdates: [],
    pages: [],
    sections: [],
  });
  assert.equal(badPreview.ok, false);
  assert.equal(badPreview.invalidRecords.length, 3);
});
