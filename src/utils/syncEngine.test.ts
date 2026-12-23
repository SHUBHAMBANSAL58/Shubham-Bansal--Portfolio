import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INTEGRATION_SYNC_CONFIG,
  buildGithubSourceRecordId,
  buildLinkedinCertificationSourceId,
  buildLinkedinExperienceSourceId,
  evaluateGithubRepoEligibility,
  formatAdminSyncError,
  mergeGithubRepoIntoProject,
  parseCsvRows,
  parseLinkedinExport,
  reconcileSourceRecords,
  sanitizeGithubRepoForFirestore,
  sanitizeProjectForFirestore,
  sanitizeSiteConfigForFirestore,
  sanitizeSyncLogForFirestore,
  shouldRunScheduledSync,
  stripUndefinedDeep,
  type SourceFetchMetadata,
} from './syncEngine.ts';
import type { CmsProject, NormalizedGithubRepo, PortfolioSiteConfig } from '../types/cms.ts';

function makeRepo(overrides: Partial<NormalizedGithubRepo> = {}): NormalizedGithubRepo {
  return {
    id: 42,
    repoName: 'nexus-engine',
    fullName: 'SHUBHAMBANSAL58/nexus-engine',
    description: 'High performance web engine.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/nexus-engine',
    homepageUrl: 'https://nexus-engine.example.com',
    language: 'TypeScript',
    topics: ['react', 'ai'],
    stars: 12,
    forks: 3,
    pushedAt: '2026-12-10T00:00:00Z',
    updatedAt: '2026-12-10T00:00:00Z',
    createdAt: '2026-01-01T00:00:00Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    lastSyncedAt: '2026-12-10T00:00:00Z',
    ...overrides,
  };
}

function makeProject(overrides: Partial<CmsProject> = {}): CmsProject {
  return {
    id: 'gh_42',
    title: 'Nexus Engine (Custom Title)',
    tagline: 'Owner Custom Tagline',
    description: 'Original repo description',
    image: '/custom-screenshot.png',
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/nexus-engine',
    technologies: ['TypeScript'],
    primaryTechnologies: ['TypeScript'],
    features: [],
    highlights: [],
    category: 'Full Stack',
    dateCompleted: '2026-12',
    status: 'published',
    ownership: 'github_synced',
    displayOrder: 1,
    featured: true,
    caseStudy: {
      overview: 'Overview',
      problem: 'Problem',
      role: 'Author',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
    ...overrides,
  };
}

describe('Autonomous Sync Engine — Eligibility & Stable IDs', () => {
  it('builds stable source record IDs', () => {
    assert.equal(buildGithubSourceRecordId(998877), 'github:repository:998877');
    assert.equal(
      buildLinkedinExperienceSourceId('CodeAlpha Full Stack Intern 2025'),
      'linkedin:experience:codealpha-full-stack-intern-2025'
    );
    assert.equal(
      buildLinkedinCertificationSourceId('IBM SkillsBuild AI'),
      'linkedin:certification:ibm-skillsbuild-ai'
    );
  });

  it('rejects private repos, forks, archived repos, excluded repos, and unmatched topic allowlists', () => {
    const cfg = {
      ...DEFAULT_INTEGRATION_SYNC_CONFIG,
      includeForks: false,
      includeArchived: false,
      includeWithoutDescription: false,
      topicAllowlist: ['portfolio'],
      excludedRepos: ['internal-scratch'],
    };

    assert.equal(evaluateGithubRepoEligibility(makeRepo({ visibility: 'private', topics: ['portfolio'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ fork: true, topics: ['portfolio'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ archived: true, topics: ['portfolio'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ description: '', topics: ['portfolio'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ repoName: 'internal-scratch', topics: ['portfolio'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ topics: ['ai'] }), cfg).eligible, false);
    assert.equal(evaluateGithubRepoEligibility(makeRepo({ topics: ['portfolio', 'ai'] }), cfg).eligible, true);
  });
});

describe('Autonomous Sync Engine — Ownership-Aware Merge', () => {
  it('never touches manual projects', () => {
    const manual = makeProject({ ownership: 'manual', description: 'Keep me untouched' });
    const repo = makeRepo({ stars: 99, description: 'New GitHub copy' });
    const merged = mergeGithubRepoIntoProject(manual, repo, '2026-12-19T00:00:00Z');
    assert.equal(merged.description, 'Keep me untouched');
    assert.equal(merged.githubStars, undefined);
  });

  it('preserves owner-written description and screenshots on hybrid projects while refreshing metrics', () => {
    const hybrid = makeProject({
      ownership: 'hybrid',
      description: 'My handcrafted case study narrative',
      image: '/my-custom-cover.png',
    });
    const repo = makeRepo({ stars: 44, forks: 9, description: 'Short repo blurb' });
    const merged = mergeGithubRepoIntoProject(hybrid, repo, '2026-12-19T00:00:00Z');
    assert.equal(merged.description, 'My handcrafted case study narrative');
    assert.equal(merged.image, '/my-custom-cover.png');
    assert.equal(merged.githubStars, 44);
    assert.equal(merged.githubForks, 9);
    assert.equal(merged.sourceState, 'UPDATED');
  });

  it('respects ownerManagedFields override on github_synced projects', () => {
    const synced = makeProject({
      ownership: 'github_synced',
      title: 'Custom Portfolio Name',
      description: 'Owner edited description',
      ownerManagedFields: ['title', 'description', 'image', 'featured'],
    });
    const repo = makeRepo({ stars: 25, description: 'GitHub README tagline' });
    const merged = mergeGithubRepoIntoProject(synced, repo, '2026-12-19T00:00:00Z');
    assert.equal(merged.title, 'Custom Portfolio Name');
    assert.equal(merged.description, 'Owner edited description');
    assert.equal(merged.githubStars, 25);
    assert.deepEqual(merged.technologies, ['TypeScript', 'react', 'ai']);
  });
});

describe('Autonomous Sync Engine — Safe Deletion & Cleanup Reconciliation', () => {
  const baseConfig = {
    missingChecksThreshold: 3,
    gracePeriodDays: 7,
    autoUnpublishUnmatchedSourceRecords: true,
  };

  const completeMeta: SourceFetchMetadata = {
    source: 'github',
    isComplete: true,
    apiStatus: 'success',
    pagesFetched: 2,
    totalFetched: 120,
    fetchedAt: '2026-12-19T00:00:00Z',
  };

  it('NEVER flags deletions on rate limit, auth failure, network error, permission denial, or incomplete pagination', () => {
    const failingStatuses: Array<SourceFetchMetadata['apiStatus']> = [
      'rate_limited',
      'auth_failed',
      'network_failed',
      'permission_denied',
      'incomplete_pagination',
      'error',
    ];

    for (const apiStatus of failingStatuses) {
      const res = reconcileSourceRecords({
        existingRecords: [
          {
            id: 'gh_1',
            sourceRecordId: 'github:repository:1',
            syncSource: 'github',
            sourceState: 'ACTIVE',
            missingCheckCount: 2,
            firstMissingAt: '2026-12-01T00:00:00Z',
          },
        ],
        seenSourceIds: new Set(),
        fetchMeta: { ...completeMeta, apiStatus, isComplete: apiStatus !== 'incomplete_pagination' },
        config: baseConfig,
        managedSourceFilter: () => true,
        nowIso: '2026-12-19T00:00:00Z',
      });
      assert.equal(res.safeToEvaluateMissing, false);
      assert.equal(res.autoUnpublishIds.length, 0);
      assert.equal(res.pendingRemovalIds.length, 0);
      assert.deepEqual(res.unverifiedIds, ['gh_1']);
      assert.equal(res.decisions[0].nextState, 'UNVERIFIED');
      assert.equal(res.decisions[0].missingCheckCount, 2); // Unchanged!
    }
  });

  it('requires BOTH consecutive missing check threshold AND grace period before auto-unpublish', () => {
    const rec = {
      id: 'gh_9',
      sourceRecordId: 'github:repository:9',
      syncSource: 'github' as const,
      sourceState: 'ACTIVE' as const,
      missingCheckCount: 0,
    };

    // Check 1: Day 0 -> PENDING_REMOVAL (1/3)
    const r1 = reconcileSourceRecords({
      existingRecords: [rec],
      seenSourceIds: new Set(),
      fetchMeta: completeMeta,
      config: baseConfig,
      managedSourceFilter: () => true,
      nowIso: '2026-12-01T00:00:00Z',
    });
    assert.deepEqual(r1.pendingRemovalIds, ['gh_9']);
    assert.equal(r1.autoUnpublishIds.length, 0);
    assert.equal(r1.decisions[0].missingCheckCount, 1);

    // Check 3 on Day 2 (meets count 3, does NOT meet 7-day grace) -> still PENDING_REMOVAL
    const r2 = reconcileSourceRecords({
      existingRecords: [
        { ...rec, sourceState: 'PENDING_REMOVAL', missingCheckCount: 2, firstMissingAt: '2026-12-01T00:00:00Z' },
      ],
      seenSourceIds: new Set(),
      fetchMeta: completeMeta,
      config: baseConfig,
      managedSourceFilter: () => true,
      nowIso: '2026-12-03T00:00:00Z',
    });
    assert.deepEqual(r2.pendingRemovalIds, ['gh_9']);
    assert.equal(r2.autoUnpublishIds.length, 0);
    assert.equal(r2.decisions[0].missingCheckCount, 3);

    // Check 4 on Day 10 (meets BOTH count >= 3 AND grace >= 7d) -> auto_unpublish
    const r3 = reconcileSourceRecords({
      existingRecords: [
        { ...rec, sourceState: 'PENDING_REMOVAL', missingCheckCount: 3, firstMissingAt: '2026-12-01T00:00:00Z' },
      ],
      seenSourceIds: new Set(),
      fetchMeta: completeMeta,
      config: baseConfig,
      managedSourceFilter: () => true,
      nowIso: '2026-12-11T00:00:00Z',
    });
    assert.deepEqual(r3.autoUnpublishIds, ['gh_9']);
    assert.equal(r3.decisions[0].nextState, 'UNPUBLISHED');
    assert.ok(r3.decisions[0].removalReason?.includes('grace period'));
  });

  it('keeps records pending removal instead of auto-archiving when autoUnpublishUnmatchedSourceRecords is false', () => {
    const res = reconcileSourceRecords({
      existingRecords: [
        {
          id: 'gh_10',
          sourceRecordId: 'github:repository:10',
          syncSource: 'github',
          sourceState: 'PENDING_REMOVAL',
          missingCheckCount: 5,
          firstMissingAt: '2026-11-01T00:00:00Z',
        },
      ],
      seenSourceIds: new Set(),
      fetchMeta: completeMeta,
      config: { ...baseConfig, autoUnpublishUnmatchedSourceRecords: false },
      managedSourceFilter: () => true,
      nowIso: '2026-12-19T00:00:00Z',
    });
    assert.equal(res.autoUnpublishIds.length, 0);
    assert.deepEqual(res.pendingRemovalIds, ['gh_10']);
  });

  it('restores previously archived records when they reappear in a complete sync', () => {
    const res = reconcileSourceRecords({
      existingRecords: [
        {
          id: 'gh_12',
          sourceRecordId: 'github:repository:12',
          syncSource: 'github',
          status: 'archived',
          sourceState: 'UNPUBLISHED',
          missingCheckCount: 4,
          firstMissingAt: '2026-11-01T00:00:00Z',
        },
      ],
      seenSourceIds: new Set(['github:repository:12']),
      fetchMeta: completeMeta,
      config: baseConfig,
      managedSourceFilter: () => true,
      nowIso: '2026-12-19T00:00:00Z',
    });
    assert.deepEqual(res.restoredIds, ['gh_12']);
    assert.equal(res.decisions[0].nextState, 'RESTORED');
    assert.equal(res.decisions[0].missingCheckCount, 0);
  });
});

describe('Autonomous Sync Engine — LinkedIn CSV/JSON Export Parser', () => {
  it('parses quoted RFC-4180 CSV rows with commas and escaped quotes', () => {
    const rows = parseCsvRows('Company Name,Title,Description\n"Acme, Inc.","Engineer","Built ""fast"" APIs"');
    assert.equal(rows.length, 2);
    assert.equal(rows[1][0], 'Acme, Inc.');
    assert.equal(rows[1][2], 'Built "fast" APIs');
  });

  it('parses LinkedIn Positions.csv and detects duplicates against existing experiences', () => {
    const csv = [
      'Company Name,Title,Description,Location,Started On,Finished On',
      'CodeAlpha,Full Stack Developer Intern,"Built Kanban and E-commerce apps",Remote,Oct 2025,Dec 2025',
      'OpenSource Lab,Backend Intern,"Built REST APIs",Remote,Jan 2026,',
    ].join('\n');

    const result = parseLinkedinExport({
      filename: 'Positions.csv',
      content: csv,
      existingExperiences: [
        {
          id: 'exp-codealpha',
          organization: 'CodeAlpha',
          role: 'Full Stack Developer Intern',
          period: 'Oct 2025 - Dec 2025',
          type: 'Internship',
          description: 'Existing record',
          responsibilities: [],
          technologies: [],
          status: 'published',
          verifiedStatus: 'Verified',
          displayOrder: 1,
        },
      ],
      existingCertifications: [],
    });

    assert.equal(result.format, 'csv');
    assert.equal(result.detectedEntity, 'experiences');
    assert.equal(result.experiences.length, 2);
    assert.equal(result.experiences[0].isDuplicate, true);
    assert.equal(result.experiences[0].duplicateMatchId, 'exp-codealpha');
    assert.equal(result.experiences[1].isDuplicate, false);
    assert.equal(result.experiences[1].period, 'Jan 2026 - Present');
  });

  it('parses Certifications.csv and sanitizes unsafe javascript: verification URLs', () => {
    const csv = [
      'Name,Url,Authority,Started On,License Number',
      'AI Foundations,javascript:alert(1),IBM,Feb 2026,IBM-123',
      'Cloud Essentials,https://www.credly.com/badges/abc,Google Cloud,Mar 2026,GC-999',
    ].join('\n');

    const result = parseLinkedinExport({
      filename: 'Certifications.csv',
      content: csv,
      existingExperiences: [],
      existingCertifications: [],
    });

    assert.equal(result.detectedEntity, 'certifications');
    assert.equal(result.certifications.length, 2);
    assert.equal(result.certifications[0].verificationUrl, undefined);
    assert.equal(result.certifications[1].verificationUrl, 'https://www.credly.com/badges/abc');
  });
});

describe('Autonomous Sync Engine — Schedule Helper', () => {
  it('respects manual, 6h, 12h, and daily intervals', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    assert.equal(shouldRunScheduledSync('manual', undefined, now), false);
    assert.equal(shouldRunScheduledSync('6h', '2026-12-19T08:00:00Z', now), false);
    assert.equal(shouldRunScheduledSync('6h', '2026-12-19T05:00:00Z', now), true);
    assert.equal(shouldRunScheduledSync('daily', '2026-12-18T11:00:00Z', now), true);
  });
});

describe('Autonomous Sync Engine — Firestore Payload Sanitizers & Error Formatter', () => {
  it('strips unknown legacy keys and undefined values while clamping string limits', () => {
    const dirtyRepo = {
      ...makeRepo({ description: 'x'.repeat(1500), readmeSummary: 'y'.repeat(900) }),
      legacyExtraField: 'should-be-dropped',
    } as NormalizedGithubRepo;
    const cleanRepo = sanitizeGithubRepoForFirestore(dirtyRepo, '2026-12-21T00:00:00Z');
    assert.equal('legacyExtraField' in cleanRepo, false);
    assert.equal((cleanRepo.description as string).length, 1000);
    assert.equal((cleanRepo.readmeSummary as string).length, 600);

    const dirtyProj = {
      ...makeProject({ description: 'd'.repeat(5000), tagline: 't'.repeat(300) }),
      firstMissingAt: undefined,
      staleUnknownProp: 123,
    } as unknown as CmsProject;
    const cleanProj = sanitizeProjectForFirestore(dirtyProj, 'gh_42', '2026-12-21T00:00:00Z');
    assert.equal('staleUnknownProp' in cleanProj, false);
    assert.equal('firstMissingAt' in cleanProj, false);
    assert.equal((cleanProj.description as string).length, 4000);
    assert.equal((cleanProj.tagline as string).length, 240);

    const cleanLog = sanitizeSyncLogForFirestore(
      {
        id: 'sync_1',
        triggeredBy: 'bansalshubham182@gmail.com',
        status: 'success',
        totalRepos: 10,
        newRepos: Array.from({ length: 120 }, (_, i) => `repo-${i}`),
        updatedRepos: [],
        unavailableRepos: [],
        rateLimitRemaining: 50,
        rateLimitLimit: 60,
        rateLimitReset: null,
        message: 'm'.repeat(700),
        syncedAt: '2026-12-21T00:00:00Z',
        extraField: 'drop-me',
      } as never,
      'sync_1_abcd',
      '2026-12-21T00:00:00Z'
    );
    assert.equal('extraField' in cleanLog, false);
    assert.equal((cleanLog.message as string).length, 500);
    assert.equal((cleanLog.newRepos as string[]).length, 100);

    const cleanCfg = sanitizeSiteConfigForFirestore(
      {
        name: 'Shubham',
        tagline: 'Dev',
        role: 'Engineer',
        bio: 'Bio',
        location: 'IN',
        email: 'a@b.com',
        github: 'https://github.com/SHUBHAMBANSAL58',
        linkedin: 'https://linkedin.com',
        visibleSections: {},
        seededCollections: ['projects', 'projects', 'skills'],
        obsoleteKey: true,
      } as unknown as PortfolioSiteConfig,
      '2026-12-21T00:00:00Z'
    );
    assert.equal('obsoleteKey' in cleanCfg, false);
    assert.deepEqual(cleanCfg.seededCollections, ['projects', 'skills']);
  });

  it('formats structured Firestore permission JSON errors into readable owner messages', () => {
    const raw = JSON.stringify({
      error: 'Missing or insufficient permissions.',
      authInfo: {
        userId: 'abc',
        email: 'bansalshubham182@gmail.com',
        emailVerified: true,
      },
      operationType: 'write',
      path: 'persistReconciledSyncBatch',
    });
    const formatted = formatAdminSyncError(new Error(raw));
    assert.ok(formatted.includes('Firestore denied write permission'));
    assert.ok(formatted.includes('persistReconciledSyncBatch'));
    assert.ok(formatted.includes('bansalshubham182@gmail.com'));
    assert.equal(formatted.includes('userId'), false);
    assert.equal(formatAdminSyncError(new Error('Network offline')), 'Network offline');
  });

  it('strips undefined deeply while preserving null, Date, and primitives', () => {
    const dt = new Date('2026-12-23T00:00:00Z');
    const cleaned = stripUndefinedDeep({
      id: 'p1',
      githubRepoName: undefined,
      nullableField: null,
      createdAt: dt,
      count: 0,
      nested: { keep: 'yes', drop: undefined, arr: [1, undefined, { a: 2, b: undefined }] },
    });
    assert.equal('githubRepoName' in cleaned, false);
    assert.equal(cleaned.nullableField, null);
    assert.equal(cleaned.createdAt, dt);
    assert.equal(cleaned.count, 0);
    assert.equal('drop' in cleaned.nested, false);
    assert.deepEqual(cleaned.nested.arr, [1, { a: 2 }]);
  });

  it('drops null and invalid optional fields in repo, project, and siteConfig sanitizers', () => {
    const dirtyRepo = {
      ...makeRepo(),
      homepageUrl: null,
      pushedAt: null,
      createdAt: null,
      updatedAt: null,
      license: null,
      readmeSummary: null,
      archived: 'yes',
      fork: 0,
    } as unknown as NormalizedGithubRepo;
    const cleanRepo = sanitizeGithubRepoForFirestore(dirtyRepo, '2026-12-23T00:00:00Z');
    for (const k of ['homepageUrl', 'pushedAt', 'createdAt', 'updatedAt', 'license', 'readmeSummary']) {
      assert.equal(k in cleanRepo, false, `${k} should be stripped when null`);
    }
    assert.equal(cleanRepo.archived, true);
    assert.equal(cleanRepo.fork, false);

    const dirtyProj = {
      ...makeProject(),
      githubRepoName: undefined,
      githubStars: null,
      githubForks: Number.NaN,
      timeline: 'z'.repeat(180),
      dateCompleted: '2'.repeat(90),
      caseStudy: 'not-an-object',
      stackMetrics: null,
      previewSnippets: 'bad-list',
      githubUnavailable: 'false',
    } as unknown as CmsProject;
    const cleanProj = sanitizeProjectForFirestore(dirtyProj, 'proj_1', '2026-12-23T00:00:00Z');
    for (const k of ['githubRepoName', 'githubStars', 'githubForks', 'caseStudy', 'stackMetrics', 'previewSnippets', 'githubUnavailable']) {
      assert.equal(k in cleanProj, false, `${k} should be stripped`);
    }
    assert.equal((cleanProj.timeline as string).length, 100);
    assert.equal((cleanProj.dateCompleted as string).length, 60);

    const cleanCfg = sanitizeSiteConfigForFirestore(
      {
        name: 'Shubham',
        tagline: 'Dev',
        role: 'Engineer',
        bio: 'Bio',
        location: 'IN',
        email: 'a@b.com',
        github: 'https://github.com/SHUBHAMBANSAL58',
        linkedin: 'https://linkedin.com',
        visibleSections: {},
        resumeSizeBytes: null,
        seoTitle: null,
      } as unknown as PortfolioSiteConfig,
      '2026-12-23T00:00:00Z'
    );
    assert.equal('resumeSizeBytes' in cleanCfg, false);
    assert.equal('seoTitle' in cleanCfg, false);
  });
});


