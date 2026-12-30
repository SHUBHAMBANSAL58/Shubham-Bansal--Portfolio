import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeGithubRepoForFirestore,
  sanitizeProjectForFirestore,
  sanitizeSiteConfigForFirestore,
  sanitizeSyncLogForFirestore,
  sanitizeSyncNotificationForFirestore,
} from './syncEngine';
import { buildRecycleBinEntry } from './cmsOwnerHelpers';
import type { CmsProject, GithubSyncLogEntry, NormalizedGithubRepo, PortfolioSiteConfig } from '../types/cms';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const CMS_SERVICE_PATH = path.resolve(process.cwd(), 'src/services/portfolioCms.ts');
const rulesSource = fs.readFileSync(RULES_PATH, 'utf8');
const cmsServiceSource = fs.readFileSync(CMS_SERVICE_PATH, 'utf8');

function extractFunctionBody(fnName: string): string {
  const marker = `function ${fnName}(data) {`;
  const start = rulesSource.indexOf(marker);
  assert.notEqual(start, -1, `Expected ${fnName} in firestore.rules`);
  const end = rulesSource.indexOf('\n    }', start);
  assert.notEqual(end, -1, `Expected closing brace for ${fnName}`);
  return rulesSource.slice(start, end + 6);
}

function parseKeyList(fnBody: string, clause: 'hasAll' | 'hasOnly'): string[] {
  const re = new RegExp(`data\\.keys\\(\\)\\.${clause}\\(\\[([\\s\\S]*?)\\]\\)`);
  const match = fnBody.match(re);
  assert.ok(match, `Expected ${clause}([...]) clause`);
  return Array.from(match[1].matchAll(/'([^']+)'/g), (m) => m[1]);
}

function assertValidId(id: string): void {
  assert.equal(typeof id, 'string');
  assert.ok(id.length > 0 && id.length <= 128, `ID length out of bounds: ${id}`);
  assert.match(id, /^[a-zA-Z0-9_-]+$/, `ID does not match firestore.rules isValidId: ${id}`);
}

function assertValidString(val: unknown, minLen: number, maxLen: number, field: string): void {
  assert.equal(typeof val, 'string', `${field} must be string`);
  const s = val as string;
  assert.ok(
    s.length >= minLen && s.length <= maxLen,
    `${field} length ${s.length} outside [${minLen}, ${maxLen}]`
  );
}

function assertValidStringList(val: unknown, maxItems: number, field: string): void {
  assert.ok(Array.isArray(val), `${field} must be array`);
  const arr = val as unknown[];
  assert.ok(arr.length <= maxItems, `${field} size ${arr.length} exceeds ${maxItems}`);
  if (arr.length > 0) {
    assert.equal(typeof arr[0], 'string', `${field}[0] must be string`);
    assert.ok((arr[0] as string).length <= 600, `${field}[0] exceeds 600 chars`);
  }
}

function validateAgainstCmsProjectRule(data: Record<string, unknown>): void {
  const body = extractFunctionBody('isValidCmsProject');
  const required = parseKeyList(body, 'hasAll');
  const allowed = new Set(parseKeyList(body, 'hasOnly'));

  for (const req of required) {
    assert.ok(req in data, `cmsProjects missing required key: ${req}`);
  }
  for (const key of Object.keys(data)) {
    assert.ok(allowed.has(key), `cmsProjects contains disallowed key: ${key}`);
  }

  assertValidString(data.id, 1, 128, 'id');
  assertValidString(data.title, 1, 160, 'title');
  assertValidString(data.tagline, 1, 240, 'tagline');
  assertValidString(data.description, 1, 4000, 'description');
  assertValidString(data.githubUrl, 1, 500, 'githubUrl');
  assertValidString(data.category, 1, 60, 'category');
  assert.ok(
    ['draft', 'published', 'hidden', 'archived'].includes(String(data.status)),
    `Invalid status: ${String(data.status)}`
  );
  assert.ok(
    ['manual', 'github_synced', 'hybrid'].includes(String(data.ownership)),
    `Invalid ownership: ${String(data.ownership)}`
  );
  assert.equal(typeof data.displayOrder, 'number');
  assert.equal(typeof data.featured, 'boolean');

  const optStrings: Array<[string, number]> = [
    ['image', 1000],
    ['logoUrl', 1000],
    ['solution', 2500],
    ['myContribution', 2500],
    ['seoTitle', 200],
    ['seoDescription', 500],
    ['liveUrl', 500],
    ['dateCompleted', 60],
    ['timeline', 100],
    ['githubRepoName', 150],
    ['githubLanguage', 60],
    ['githubPushedAt', 64],
    ['sourceRecordId', 160],
    ['sourceState', 40],
    ['lastVerifiedAt', 64],
    ['firstMissingAt', 64],
    ['archivedAt', 64],
    ['removalReason', 500],
    ['license', 60],
    ['readmeSummary', 600],
    ['updatedAt', 64],
  ];
  for (const [k, maxLen] of optStrings) {
    if (k in data) assertValidString(data[k], 0, maxLen, k);
  }
  const optLists: Array<[string, number]> = [
    ['galleryImages', 15],
    ['technologies', 30],
    ['primaryTechnologies', 10],
    ['features', 20],
    ['highlights', 15],
    ['projectTypes', 5],
    ['ownerManagedFields', 30],
    ['githubSyncedFields', 30],
  ];
  for (const [k, max] of optLists) {
    if (k in data) assertValidStringList(data[k], max, k);
  }
  if ('previewSnippets' in data) {
    assert.ok(Array.isArray(data.previewSnippets));
    assert.ok((data.previewSnippets as unknown[]).length <= 10);
  }
  if ('syncSource' in data) {
    assert.ok(
      ['github', 'linkedin_oauth', 'linkedin_export', 'manual'].includes(String(data.syncSource))
    );
  }
}

function validateAgainstCmsSiteConfigRule(data: Record<string, unknown>): void {
  const body = extractFunctionBody('isValidCmsSiteConfig');
  const required = parseKeyList(body, 'hasAll');
  const allowed = new Set(parseKeyList(body, 'hasOnly'));

  for (const req of required) {
    assert.ok(req in data, `cmsSiteConfig missing required key: ${req}`);
  }
  for (const key of Object.keys(data)) {
    assert.ok(allowed.has(key), `cmsSiteConfig contains disallowed key: ${key}`);
  }

  assertValidString(data.name, 1, 120, 'name');
  assertValidString(data.tagline, 1, 200, 'tagline');
  assertValidString(data.role, 1, 180, 'role');
  assertValidString(data.bio, 1, 1500, 'bio');
  assertValidString(data.location, 1, 160, 'location');
  assertValidString(data.email, 3, 255, 'email');
  assertValidString(data.github, 1, 500, 'github');
  assertValidString(data.linkedin, 1, 500, 'linkedin');
  assert.ok(data.visibleSections && typeof data.visibleSections === 'object' && !Array.isArray(data.visibleSections));

  const optStrLists: Array<[string, number]> = [
    ['heroFocusStack', 12],
    ['aboutDetailed', 15],
    ['aboutHighlights', 15],
    ['seededCollections', 25],
  ];
  for (const [k, max] of optStrLists) {
    if (k in data) assertValidStringList(data[k], max, k);
  }
  const optLists: Array<[string, number]> = [
    ['heroCtas', 8],
    ['socialLinks', 20],
    ['stats', 8],
    ['resumeVersions', 20],
  ];
  for (const [k, max] of optLists) {
    if (k in data) {
      assert.ok(Array.isArray(data[k]), `${k} must be array`);
      assert.ok((data[k] as unknown[]).length <= max, `${k} exceeds ${max}`);
    }
  }
  const optStrings: Array<[string, number]> = [
    ['heroHeadlinePrefix', 80],
    ['heroFocusLabel', 100],
    ['heroFocusBadge', 80],
    ['googleSkills', 500],
    ['contactIntro', 1000],
    ['contactAvailabilityNote', 600],
    ['footerDescription', 500],
    ['footerCopyright', 200],
    ['heroImage', 1000],
    ['seoTitle', 200],
    ['seoDescription', 500],
    ['resumeUrl', 1000],
    ['resumeFilename', 200],
    ['resumeUpdatedAt', 64],
    ['resumeAssetId', 128],
    ['updatedAt', 64],
  ];
  for (const [k, maxLen] of optStrings) {
    if (k in data) assertValidString(data[k], 0, maxLen, k);
  }
  if ('resumeSizeBytes' in data) assert.equal(typeof data.resumeSizeBytes, 'number');
  for (const boolKey of [
    'heroShowThreeBg',
    'footerVisible',
    'footerShowSocials',
    'footerShowBackToTop',
    'resumeVisible',
  ]) {
    if (boolKey in data) assert.equal(typeof data[boolKey], 'boolean');
  }
}

function validateAgainstCmsRecycleBinRule(data: Record<string, unknown>): void {
  const body = extractFunctionBody('isValidCmsRecycleBin');
  const required = parseKeyList(body, 'hasAll');
  const allowed = new Set(parseKeyList(body, 'hasOnly'));

  for (const req of required) {
    assert.ok(req in data, `cmsRecycleBin missing required key: ${req}`);
  }
  for (const key of Object.keys(data)) {
    assert.ok(allowed.has(key), `cmsRecycleBin contains disallowed key: ${key}`);
  }

  assertValidId(String(data.id));
  assertValidString(data.id, 1, 128, 'id');
  assertValidString(data.originalCollection, 1, 80, 'originalCollection');
  assertValidString(data.collectionKey, 1, 80, 'collectionKey');
  assertValidString(data.originalId, 1, 128, 'originalId');
  assertValidString(data.title, 1, 240, 'title');
  if ('summary' in data) assertValidString(data.summary, 0, 600, 'summary');
  assertValidString(data.deletedAt, 1, 64, 'deletedAt');
  assertValidString(data.deletedBy, 3, 255, 'deletedBy');
  assert.ok(data.payload && typeof data.payload === 'object' && !Array.isArray(data.payload));
}

test('firestore.rules keeps owner-only admin security and no open write rules', () => {
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(
    rulesSource,
    /function isAdmin\(\)\s*\{\s*return isSignedIn\(\)\s*&&\s*request\.auth\.token\.email == 'bansalshubham182@gmail\.com'\s*&&\s*request\.auth\.token\.email_verified == true;/
  );
  assert.doesNotMatch(rulesSource, /allow\s+(write|create|update|delete)\s*:\s*if\s+true\s*;/);
  assert.match(rulesSource, /match \/cmsSiteConfig\/\{configId\}[\s\S]*?allow delete:\s*if false;/);
});

test('edit flow: dirty legacy cmsProjects doc sanitizes to pass isValidCmsProject', () => {
  const dirtyProject = {
    id: 'sample-project-a',
    title: 'E'.repeat(240),
    tagline: 'T'.repeat(400),
    description: 'D'.repeat(5000),
    githubUrl: 'https://github.com/SHUBHAMBANSAL58',
    category: 'Full Stack',
    status: 'invalid_status',
    ownership: 'weird_owner',
    syncSource: 'legacy_import',
    displayOrder: 2,
    featured: true,
    legacyExtraField: 'should-be-stripped',
    runtimeTier: 'AI-Augmented',
    technologies: Array.from({ length: 45 }, (_, i) => `Tech-${i}-${'x'.repeat(120)}`),
    galleryImages: Array.from({ length: 20 }, (_, i) => `https://example.com/${i}.png`),
    previewSnippets: Array.from({ length: 15 }, (_, i) => ({ label: `S${i}` })),
    undefinedField: undefined,
  } as unknown as CmsProject;

  const sanitized = sanitizeProjectForFirestore(dirtyProject, 'sample-project-a', '2026-12-25T00:00:00.000Z');
  assertValidId(String(sanitized.id));
  validateAgainstCmsProjectRule(sanitized);
  assert.equal('legacyExtraField' in sanitized, false);
  assert.equal('runtimeTier' in sanitized, false);
  assert.equal(sanitized.status, 'draft');
  assert.equal(sanitized.ownership, 'github_synced');
  assert.equal(sanitized.syncSource, 'github');
});

test('soft-delete batch: tests each of the 3 writes separately for sample-project-b', () => {
  const projectId = 'sample-project-b';

  // Write 1: cmsProjects/{projectId} delete — must match isValidId + isAdmin()
  assertValidId(projectId);
  assert.match(
    rulesSource,
    /match \/cmsProjects\/\{projectId\}[\s\S]*?allow delete:\s*if isAdmin\(\) && isValidId\(projectId\);/
  );

  // Write 2: cmsRecycleBin/{binId} create — must pass isValidId + isValidCmsRecycleBin
  const binEntry = buildRecycleBinEntry(
    'cmsProjects',
    'projects',
    projectId,
    'Sample Project B',
    'Sample Kanban Test Fixture',
    'bansalshubham182@gmail.com',
    { id: projectId, title: 'Sample Project B', githubUrl: 'https://github.com/SHUBHAMBANSAL58', undefinedKey: undefined }
  );
  assertValidId(binEntry.id);
  validateAgainstCmsRecycleBinRule(binEntry as unknown as Record<string, unknown>);
  assert.match(
    rulesSource,
    /match \/cmsRecycleBin\/\{itemId\}[\s\S]*?allow create:\s*if isAdmin\(\) && isValidId\(itemId\) && isValidCmsRecycleBin\(incoming\(\)\);/
  );

  // Write 3: cmsSiteConfig/main update — dirty legacy config must sanitize to pass isValidCmsSiteConfig
  assertValidId('main');
  assert.match(
    rulesSource,
    /match \/cmsSiteConfig\/\{configId\}[\s\S]*?allow update:\s*if isAdmin\(\) && isValidId\(configId\) && isValidCmsSiteConfig\(incoming\(\)\);/
  );
  const dirtyConfig = {
    name: '',
    tagline: 'G'.repeat(350),
    role: 'R'.repeat(300),
    bio: 'B'.repeat(2500),
    location: 'L'.repeat(250),
    email: 'a',
    github: '',
    linkedin: 'https://www.linkedin.com/in/shubham-bansal/',
    visibleSections: 'not-a-map',
    announcementBanner: 'bad',
    suppressedIds: { projects: [projectId] },
    heroShowThreeBg: 'yes',
    heroFocusStack: Array.from({ length: 20 }, (_, i) => `item-${i}-${'z'.repeat(700)}`),
    aboutDetailed: Array.from({ length: 20 }, () => 'paragraph'),
    aboutHighlights: Array.from({ length: 20 }, () => 'highlight'),
    seededCollections: Array.from({ length: 35 }, (_, i) => `col-${i}`),
    heroCtas: Array.from({ length: 12 }, (_, i) => ({ label: `CTA ${i}` })),
    socialLinks: Array.from({ length: 25 }, (_, i) => ({ label: `Social ${i}` })),
    stats: Array.from({ length: 14 }, (_, i) => ({ label: `Stat ${i}`, value: i })),
    resumeVersions: Array.from({ length: 25 }, (_, i) => ({ id: `v${i}` })),
    unexpectedLegacyKey: 'must-be-removed',
  } as unknown as PortfolioSiteConfig;

  const sanitizedConfig = sanitizeSiteConfigForFirestore(dirtyConfig, '2026-12-25T00:00:00.000Z');
  validateAgainstCmsSiteConfigRule(sanitizedConfig);
  assert.equal('unexpectedLegacyKey' in sanitizedConfig, false);
  assert.equal('announcementBanner' in sanitizedConfig, false);
  assert.equal('heroShowThreeBg' in sanitizedConfig, false);
});

test('owner vs other users: isAdmin() rejects signed-out, other emails, and unverified owner email across all CMS collections', () => {
  // Simulate the exact boolean expression in firestore.rules function isAdmin()
  const evaluateIsAdmin = (auth: { email?: string; email_verified?: boolean } | null): boolean =>
    Boolean(auth && auth.email === 'bansalshubham182@gmail.com' && auth.email_verified === true);

  // Owner succeeds
  assert.equal(evaluateIsAdmin({ email: 'bansalshubham182@gmail.com', email_verified: true }), true);
  // Other users are rejected
  assert.equal(evaluateIsAdmin(null), false);
  assert.equal(evaluateIsAdmin({ email: 'other@example.com', email_verified: true }), false);
  assert.equal(evaluateIsAdmin({ email: 'bansalshubham182@gmail.com', email_verified: false }), false);
  assert.equal(evaluateIsAdmin({ email: 'BANSALSHUBHAM182@gmail.com', email_verified: true }), false);

  const cmsCollections = [
    'cmsProjects',
    'cmsSkills',
    'cmsExperiences',
    'cmsEducation',
    'cmsCertifications',
    'cmsAchievements',
    'cmsLinkedinUpdates',
    'cmsActivityFeed',
    'cmsGithubRepos',
    'cmsPages',
    'cmsSections',
    'cmsRecycleBin',
    'cmsSiteConfig',
    'cmsDesignSettings',
    'cmsNavigation',
    'cmsAuditLogs',
    'cmsSnapshots',
    'cmsIntegrationConfig',
    'cmsSyncNotifications',
  ];

  for (const col of cmsCollections) {
    const start = rulesSource.indexOf(`match /${col}/`);
    assert.notEqual(start, -1, `Expected match block for ${col}`);
    const end = rulesSource.indexOf('\n    }', start);
    const block = rulesSource.slice(start, end);
    const createRule = block.match(/allow create:\s*if\s*([^;]+);/);
    const updateRule = block.match(/allow update:\s*if\s*([^;]+);/);
    const deleteRule = block.match(/allow delete:\s*if\s*([^;]+);/);
    assert.ok(createRule && /isAdmin\(\)/.test(createRule[1]), `${col} create must require isAdmin()`);
    assert.ok(
      updateRule && (/isAdmin\(\)/.test(updateRule[1]) || updateRule[1].trim() === 'false'),
      `${col} update must require isAdmin() or false`
    );
    assert.ok(
      deleteRule && (/isAdmin\(\)/.test(deleteRule[1]) || deleteRule[1].trim() === 'false'),
      `${col} delete must require isAdmin() or false`
    );
  }
});

test('restore flow: dirty recycled cmsProjects payload + config suppression removal pass rules', () => {
  const projectId = 'sample-project-b';
  const recycledPayload = {
    id: projectId,
    title: 'Sample Project B',
    tagline: 'Agile Kanban board',
    description: 'Task and sprint management app.',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58',
    category: 'Full Stack',
    status: 'published',
    ownership: 'manual',
    displayOrder: 2,
    featured: false,
    staleExportField: true,
    readmeSummary: 'x'.repeat(1200),
  } as unknown as CmsProject;

  const restored = sanitizeProjectForFirestore(recycledPayload, projectId, '2026-12-25T00:00:00.000Z');
  assertValidId(String(restored.id));
  validateAgainstCmsProjectRule(restored);
  assert.equal('staleExportField' in restored, false);

  const updatedConfig = sanitizeSiteConfigForFirestore(
    {
      name: 'Shubham Bansal',
      tagline: 'Full Stack Developer',
      role: 'B.Tech CSE Student',
      bio: 'Building full-stack web apps.',
      location: 'Ghaziabad, India',
      email: 'bansalshubham182@gmail.com',
      github: 'https://github.com/SHUBHAMBANSAL58',
      linkedin: 'https://www.linkedin.com/in/shubham-bansal/',
      visibleSections: { projects: true },
      seededCollections: ['projects'],
      suppressedIds: { projects: [] },
    } as unknown as PortfolioSiteConfig,
    '2026-12-25T00:00:00.000Z'
  );
  validateAgainstCmsSiteConfigRule(updatedConfig);
});

test('permanent delete rule requires owner admin and valid ID on cmsRecycleBin', () => {
  assert.match(
    rulesSource,
    /match \/cmsRecycleBin\/\{itemId\}[\s\S]*?allow delete:\s*if isAdmin\(\) && isValidId\(itemId\);/
  );
  assertValidId('bin_projects_sample-project-b_1766661600000');
});

test('portfolioCms.ts routes all cmsProjects writes through sanitizeProjectForFirestore', () => {
  assert.match(
    cmsServiceSource,
    /colName === 'cmsProjects'\s*\?\s*sanitizeProjectForFirestore\(/
  );
  assert.match(
    cmsServiceSource,
    /item\.originalCollection === 'cmsProjects'\s*\?\s*sanitizeProjectForFirestore\(/
  );
  const sanitizeMatches = cmsServiceSource.match(/sanitizeProjectForFirestore\(/g) || [];
  assert.ok(
    sanitizeMatches.length >= 5,
    `Expected sanitizeProjectForFirestore across upsert, restore, bulk, seed, and import (found ${sanitizeMatches.length})`
  );
});

test('portfolioCms.ts never mutates seededCollections on single-item/partial writes', () => {
  const fnSlice = (name: string, nextName: string) => {
    const start = cmsServiceSource.indexOf(`export async function ${name}`);
    const end = cmsServiceSource.indexOf(`export async function ${nextName}`, start);
    assert.ok(start !== -1 && end !== -1, `Could not slice ${name}..${nextName}`);
    return cmsServiceSource.slice(start, end);
  };

  const mutatesSeeded = /seededCollections\s*:\s*(\[\s*\.\.\.|Array\.from\()/;
  assert.doesNotMatch(fnSlice('upsertCmsDoc', 'saveSectionOrderBatch'), mutatesSeeded);
  assert.doesNotMatch(fnSlice('saveSectionOrderBatch', 'softDeleteToRecycleBin'), mutatesSeeded);
  assert.doesNotMatch(fnSlice('bulkUpdateCmsStatus', 'deleteCmsDoc'), mutatesSeeded);
  assert.doesNotMatch(fnSlice('persistReconciledSyncBatch', 'commitLinkedinExportRecords'), mutatesSeeded);
  assert.doesNotMatch(cmsServiceSource.slice(cmsServiceSource.indexOf('export async function commitLinkedinExportRecords')), mutatesSeeded);

  // upsertCmsDoc uses atomic writeBatch and reports batch target when cmsSiteConfig/main is updated
  const upsertSrc = fnSlice('upsertCmsDoc', 'saveSectionOrderBatch');
  assert.match(upsertSrc, /const batch = writeBatch\(db\);/);
  assert.match(upsertSrc, /\(batch: cmsSiteConfig\/main\)/);

  // softDeleteToRecycleBin checks isBaselineCollectionId before touching cmsSiteConfig/main
  const softDelSrc = fnSlice('softDeleteToRecycleBin', 'restoreFromRecycleBin');
  assert.match(softDelSrc, /isBaselineCollectionId\(collectionKey, safeId\)/);

  // restoreFromRecycleBin only removes from suppressedIds when restored status is published
  const restoreSrc = fnSlice('restoreFromRecycleBin', 'permanentlyDeleteRecycleBinItem');
  assert.match(restoreSrc, /restoredStatus === 'published' && prevSuppressed\.includes\(safeId\)/);
});

test('persistReconciledSyncBatch sanitizers pass cmsGithubRepos, cmsGithubSyncLogs, and cmsSyncNotifications rules', () => {
  const nowIso = '2026-12-26T09:00:00.000Z';

  // 1. cmsGithubRepos — dirty repo with null homepageUrl, NaN stars/forks, extra field
  const repoBody = extractFunctionBody('isValidCmsGithubRepo');
  const repoRequired = parseKeyList(repoBody, 'hasAll');
  const repoAllowed = new Set(parseKeyList(repoBody, 'hasOnly'));
  const dirtyRepo = {
    id: '123456',
    repoName: '  ',
    fullName: '',
    description: null,
    htmlUrl: '',
    homepageUrl: null,
    language: null,
    topics: ['react', 42, 'x'.repeat(200)],
    stars: Number.NaN,
    forks: -5,
    featured: true,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    archived: 'yes',
    extraLegacyKey: 'strip-me',
    lastSyncedAt: '',
  } as unknown as NormalizedGithubRepo;
  const cleanRepo = sanitizeGithubRepoForFirestore(dirtyRepo, nowIso);
  for (const req of repoRequired) assert.ok(req in cleanRepo, `repo missing ${req}`);
  for (const k of Object.keys(cleanRepo)) assert.ok(repoAllowed.has(k), `repo extra key ${k}`);
  assert.equal(typeof cleanRepo.id, 'number');
  assertValidString(cleanRepo.repoName, 1, 150, 'repoName');
  assertValidString(cleanRepo.fullName, 1, 220, 'fullName');
  assertValidString(cleanRepo.htmlUrl, 1, 500, 'htmlUrl');
  assert.equal(cleanRepo.stars, 0);
  assert.equal(cleanRepo.forks, 0);
  assert.equal('homepageUrl' in cleanRepo, false);
  assert.equal(cleanRepo.archived, true);
  assert.equal('extraLegacyKey' in cleanRepo, false);
  assertValidString(cleanRepo.lastSyncedAt, 1, 64, 'lastSyncedAt');

  // 2. cmsGithubSyncLogs — dirty log with null rateLimit fields, NaN durationMs/pagesFetched, bad status
  const logBody = extractFunctionBody('isValidCmsGithubSyncLog');
  const logRequired = parseKeyList(logBody, 'hasAll');
  const logAllowed = new Set(parseKeyList(logBody, 'hasOnly'));
  const dirtyLog = {
    id: 'sync_1',
    source: 'invalid',
    triggeredBy: '   ',
    status: 'weird',
    totalRepos: Number.NaN,
    pagesFetched: Number.NaN,
    isComplete: 'true',
    incompleteReason: '',
    newRepos: ['a', 123],
    updatedRepos: null,
    unavailableRepos: undefined,
    importedCount: -2,
    archivedCount: 'bad',
    rejectedCount: 3.9,
    rateLimitRemaining: null,
    rateLimitLimit: null,
    rateLimitReset: null,
    etag: '',
    durationMs: Number.POSITIVE_INFINITY,
    message: '   ',
    syncedAt: '',
    extraField: 'drop',
  } as unknown as GithubSyncLogEntry;
  const cleanLog = sanitizeSyncLogForFirestore(dirtyLog, 'sync_1_abc', nowIso);
  for (const req of logRequired) assert.ok(req in cleanLog, `log missing ${req}`);
  for (const k of Object.keys(cleanLog)) assert.ok(logAllowed.has(k), `log extra key ${k}`);
  assertValidString(cleanLog.id, 1, 128, 'log.id');
  assertValidString(cleanLog.triggeredBy, 1, 160, 'log.triggeredBy');
  assertValidString(cleanLog.message, 1, 500, 'log.message');
  assertValidString(cleanLog.syncedAt, 1, 64, 'log.syncedAt');
  assert.equal(cleanLog.totalRepos, 0);
  assert.equal(cleanLog.rejectedCount, 3);
  assert.equal('pagesFetched' in cleanLog, false);
  assert.equal('isComplete' in cleanLog, false);
  assert.equal('rateLimitRemaining' in cleanLog, false);
  assert.equal('rateLimitLimit' in cleanLog, false);
  assert.equal('rateLimitReset' in cleanLog, false);
  assert.equal('durationMs' in cleanLog, false);
  assert.equal('archivedCount' in cleanLog, false);
  assert.equal('extraField' in cleanLog, false);

  // 3. cmsSyncNotifications — empty message/category/title must receive non-empty fallbacks
  const notifBody = extractFunctionBody('isValidCmsSyncNotification');
  const notifRequired = parseKeyList(notifBody, 'hasAll');
  const notifAllowed = new Set(parseKeyList(notifBody, 'hasOnly'));
  const cleanNotif = sanitizeSyncNotificationForFirestore(
    {
      id: 'notif_1',
      source: 'github',
      severity: 'info',
      category: 'new_records',
      title: '   ',
      message: '',
      read: false,
      createdAt: '',
    },
    'notif_1_abc',
    nowIso
  );
  for (const req of notifRequired) assert.ok(req in cleanNotif, `notif missing ${req}`);
  for (const k of Object.keys(cleanNotif)) assert.ok(notifAllowed.has(k), `notif extra key ${k}`);
  assertValidString(cleanNotif.title, 1, 160, 'notif.title');
  assertValidString(cleanNotif.message, 1, 600, 'notif.message');
  assertValidString(cleanNotif.createdAt, 1, 64, 'notif.createdAt');

  // 4. persistReconciledSyncBatch must isolate collections and never throw opaque 'persistReconciledSyncBatch'
  const persistStart = cmsServiceSource.indexOf('export async function persistReconciledSyncBatch');
  const persistEnd = cmsServiceSource.indexOf('export async function commitLinkedinExportRecords', persistStart);
  const persistSrc = cmsServiceSource.slice(persistStart, persistEnd);
  assert.doesNotMatch(persistSrc, /handleFirestoreError\([^)]*'persistReconciledSyncBatch'/);
  assert.match(persistSrc, /commitCollectionGroup\('cmsGithubRepos'/);
  assert.match(persistSrc, /commitCollectionGroup\('cmsProjects'/);
  assert.match(persistSrc, /failures\.join\(' \| '\)/);
});
