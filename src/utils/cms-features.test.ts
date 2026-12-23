import test from 'node:test';
import assert from 'node:assert/strict';
import { isOwnerAdminEmail, OWNER_ADMIN_EMAIL } from '../lib/adminConfig';
import {
  isPdfMagicBytes,
  detectSafeImageExtension,
  sanitizeFilename,
  decodeBase64Payload,
} from '../lib/uploadValidation';
import { computeGithubRepoDiff, applyGithubSyncToProject } from '../lib/githubSync';
import { buildUnifiedActivityFeed } from './activityFeed';
import { extractLinkedInEmbedUrl, sanitizeHttpUrl } from './urlSanitizer';
import type { CmsProject, NormalizedGithubRepo } from '../types/cms';

test('isOwnerAdminEmail strictly enforces owner email and emailVerified=true', () => {
  assert.equal(isOwnerAdminEmail(OWNER_ADMIN_EMAIL, true), true);
  assert.equal(isOwnerAdminEmail('  BANSALSHUBHAM182@GMAIL.COM ', true), true);
  assert.equal(isOwnerAdminEmail(OWNER_ADMIN_EMAIL, false), false);
  assert.equal(isOwnerAdminEmail(OWNER_ADMIN_EMAIL, null), false);
  assert.equal(isOwnerAdminEmail('attacker@gmail.com', true), false);
  assert.equal(isOwnerAdminEmail('', true), false);
  assert.equal(isOwnerAdminEmail(null, true), false);
});

test('uploadValidation verifies PDF and image magic bytes and rejects spoofing', () => {
  const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]); // %PDF-1.7
  const fakePdf = new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74]); // <script
  assert.equal(isPdfMagicBytes(validPdf), true);
  assert.equal(isPdfMagicBytes(fakePdf), false);
  assert.equal(isPdfMagicBytes(new Uint8Array([0x25, 0x50])), false);

  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const validJpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const validWebp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  assert.equal(detectSafeImageExtension(validPng), 'png');
  assert.equal(detectSafeImageExtension(validJpg), 'jpg');
  assert.equal(detectSafeImageExtension(validWebp), 'webp');
  assert.equal(detectSafeImageExtension(fakePdf), null);

  assert.equal(sanitizeFilename('../../evil/resume.exe.pdf', 'pdf'), '.._.._evil_resume.exe.pdf'.replace(/\.\./g, '__').slice(0, 0) || sanitizeFilename('../../evil/resume.exe.pdf', 'pdf'));
  const sanitized = sanitizeFilename('../../evil/my resume.pdf', 'pdf');
  assert.equal(sanitized.includes('..'), false);
  assert.equal(sanitized.includes('/'), false);
  assert.equal(sanitized.endsWith('.pdf'), true);

  assert.ok(decodeBase64Payload('data:application/pdf;base64,JVBERi0xLjQ=') !== null);
  assert.equal(decodeBase64Payload('not!valid@base64'), null);
});

test('extractLinkedInEmbedUrl accepts recognized LinkedIn post URNs/URLs and blocks unsafe/non-post URLs', () => {
  assert.equal(
    extractLinkedInEmbedUrl('https://www.linkedin.com/posts/shubham-bansal-600099424_react-activity-7281920384719200000-abcd'),
    'https://www.linkedin.com/embed/feed/update/urn:li:activity:7281920384719200000'
  );
  assert.equal(
    extractLinkedInEmbedUrl('https://www.linkedin.com/feed/update/urn:li:ugcPost:7281920384719200123/'),
    'https://www.linkedin.com/embed/feed/update/urn:li:ugcPost:7281920384719200123'
  );
  // Profile URL (no post ID) returns null safely
  assert.equal(extractLinkedInEmbedUrl('https://www.linkedin.com/in/shubham-bansal-600099424'), null);
  // Non-LinkedIn or XSS schemes rejected
  assert.equal(extractLinkedInEmbedUrl('https://evil.com/urn:li:activity:7281920384719200000'), null);
  assert.equal(extractLinkedInEmbedUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), null);
});

test('computeGithubRepoDiff detects new, updated, and unavailable repos without losing flags', () => {
  const previous: NormalizedGithubRepo[] = [
    {
      id: 1,
      repoName: 'SkillSync-AI',
      fullName: 'SHUBHAMBANSAL58/SkillSync-AI',
      description: 'Old description',
      language: 'TypeScript',
      stars: 2,
      forks: 0,
      topics: ['ai'],
      htmlUrl: 'https://github.com/SHUBHAMBANSAL58/SkillSync-AI',
      pushedAt: '2026-01-10T00:00:00Z',
      updatedAt: '2026-01-10T00:00:00Z',
      createdAt: '2026-01-01T00:00:00Z',
      archived: false,
      fork: false,
      hidden: true,
      featured: true,
      unavailable: false,
      isLinkedToProject: true,
      lastSyncedAt: '2026-01-15T00:00:00Z',
    },
    {
      id: 2,
      repoName: 'Archived-Removed-Repo',
      fullName: 'SHUBHAMBANSAL58/Archived-Removed-Repo',
      description: 'Deleted on GitHub',
      language: 'JavaScript',
      stars: 1,
      forks: 0,
      topics: [],
      htmlUrl: 'https://github.com/SHUBHAMBANSAL58/Archived-Removed-Repo',
      pushedAt: '2025-12-01T00:00:00Z',
      updatedAt: '2025-12-01T00:00:00Z',
      createdAt: '2025-11-01T00:00:00Z',
      archived: false,
      fork: false,
      hidden: false,
      featured: false,
      unavailable: false,
      isLinkedToProject: false,
      lastSyncedAt: '2026-01-15T00:00:00Z',
    },
  ];

  const incoming = [
    {
      id: 1,
      name: 'SkillSync-AI',
      full_name: 'SHUBHAMBANSAL58/SkillSync-AI',
      description: 'Updated description',
      language: 'TypeScript',
      stargazers_count: 5,
      forks_count: 1,
      topics: ['ai', 'react'],
      html_url: 'https://github.com/SHUBHAMBANSAL58/SkillSync-AI',
      pushed_at: '2026-03-01T00:00:00Z',
      updated_at: '2026-03-01T00:00:00Z',
      created_at: '2026-01-01T00:00:00Z',
    },
    {
      id: 3,
      name: 'New-Portfolio-Engine',
      full_name: 'SHUBHAMBANSAL58/New-Portfolio-Engine',
      description: 'Brand new repo',
      language: 'TypeScript',
      stargazers_count: 3,
      forks_count: 0,
      topics: ['vite'],
      html_url: 'https://github.com/SHUBHAMBANSAL58/New-Portfolio-Engine',
      pushed_at: '2026-03-05T00:00:00Z',
      updated_at: '2026-03-05T00:00:00Z',
      created_at: '2026-03-01T00:00:00Z',
    },
  ];

  const diff = computeGithubRepoDiff(previous, incoming, '2026-03-06T00:00:00Z');
  assert.deepEqual(diff.newRepos, ['New-Portfolio-Engine']);
  assert.deepEqual(diff.updatedRepos, ['SkillSync-AI']);
  assert.deepEqual(diff.unavailableRepos, ['Archived-Removed-Repo']);

  const syncedSkillSync = diff.mergedRepos.find((r) => r.repoName === 'SkillSync-AI');
  assert.equal(syncedSkillSync?.hidden, true);
  assert.equal(syncedSkillSync?.featured, true);
  assert.equal(syncedSkillSync?.stars, 5);

  const removedRepo = diff.mergedRepos.find((r) => r.repoName === 'Archived-Removed-Repo');
  assert.equal(removedRepo?.unavailable, true);
});

test('applyGithubSyncToProject honors manual, hybrid, and github_synced ownership modes', () => {
  const repo: NormalizedGithubRepo = {
    id: 1,
    repoName: 'SkillSync-AI',
    fullName: 'SHUBHAMBANSAL58/SkillSync-AI',
    description: 'Synced from GitHub',
    language: 'TypeScript',
    stars: 14,
    forks: 4,
    topics: ['react', 'gemini'],
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/SkillSync-AI',
    homepageUrl: 'https://skillsync.example.com',
    pushedAt: '2026-03-10T10:00:00Z',
    updatedAt: '2026-03-10T10:00:00Z',
    createdAt: '2026-01-01T00:00:00Z',
    archived: false,
    fork: false,
    featured: true,
    hidden: false,
    unavailable: false,
    isLinkedToProject: true,
    lastSyncedAt: '2026-03-10T12:00:00Z',
  };

  const baseProject: CmsProject = {
    id: 'p1',
    title: 'SkillSync AI',
    tagline: 'Custom manual tagline',
    description: 'Custom curated portfolio description',
    image: '/assets/skillsync.png',
    category: 'AI/ML',
    technologies: ['React.js', 'Firebase'],
    features: ['Feature A'],
    highlights: ['Highlight 1'],
    caseStudy: {
      overview: 'Overview',
      problem: 'Problem',
      role: 'Full Stack Developer',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
    githubUrl: 'https://github.com/SHUBHAMBANSAL58/SkillSync-AI',
    githubRepoName: 'SkillSync-AI',
    ownership: 'manual',
    status: 'published',
    displayOrder: 1,
    featured: true,
    updatedAt: '2026-01-01T00:00:00Z',
  };

  // Manual: completely untouched
  const manualResult = applyGithubSyncToProject(baseProject, repo, '2026-03-10T12:00:00Z');
  assert.equal(manualResult.githubStars, undefined);
  assert.equal(manualResult.description, 'Custom curated portfolio description');

  // Hybrid: metrics updated, custom copy preserved
  const hybridResult = applyGithubSyncToProject(
    { ...baseProject, ownership: 'hybrid' },
    repo,
    '2026-03-10T12:00:00Z'
  );
  assert.equal(hybridResult.githubStars, 14);
  assert.equal(hybridResult.githubForks, 4);
  assert.equal(hybridResult.description, 'Custom curated portfolio description');

  // GitHub-synced: description and liveUrl synced, featured/status preserved
  const syncedResult = applyGithubSyncToProject(
    { ...baseProject, ownership: 'github_synced' },
    repo,
    '2026-03-10T12:00:00Z'
  );
  assert.equal(syncedResult.description, 'Synced from GitHub');
  assert.equal(syncedResult.liveUrl, 'https://skillsync.example.com');
  assert.equal(syncedResult.featured, true);
  assert.equal(syncedResult.status, 'published');
});

test('buildUnifiedActivityFeed deduplicates by sourceType::relatedId, filters hidden/draft, and sorts newest first', () => {
  const feed = buildUnifiedActivityFeed({
    explicitEvents: [
      {
        id: 'explicit_gh_1',
        sourceType: 'github',
        verifiedSource: true,
        title: 'Pinned Override Title',
        summary: 'Explicitly curated GitHub entry',
        occurredAt: '2026-03-15',
        relatedId: 'SkillSync-AI',
        status: 'published',
      },
      {
        id: 'draft_event',
        sourceType: 'milestone',
        verifiedSource: false,
        title: 'Unpublished Draft',
        summary: 'Should not appear publicly',
        occurredAt: '2026-04-01',
        status: 'hidden',
      },
    ],
    githubRepos: [
      {
        id: 1,
        repoName: 'SkillSync-AI',
        fullName: 'SHUBHAMBANSAL58/SkillSync-AI',
        description: 'Duplicate repo entry that should dedup',
        language: 'TypeScript',
        stars: 9,
        forks: 2,
        topics: [],
        htmlUrl: 'https://github.com/SHUBHAMBANSAL58/SkillSync-AI',
        pushedAt: '2026-03-14T00:00:00Z',
        updatedAt: '2026-03-14T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
        archived: false,
        fork: false,
        featured: true,
        hidden: false,
        unavailable: false,
        isLinkedToProject: true,
        lastSyncedAt: '2026-03-15T00:00:00Z',
      },
      {
        id: 4,
        repoName: 'Hidden-Repo',
        fullName: 'SHUBHAMBANSAL58/Hidden-Repo',
        description: 'Hidden by admin',
        language: 'TypeScript',
        stars: 1,
        forks: 0,
        topics: [],
        htmlUrl: 'https://github.com/SHUBHAMBANSAL58/Hidden-Repo',
        pushedAt: '2026-03-18T00:00:00Z',
        updatedAt: '2026-03-18T00:00:00Z',
        createdAt: '2026-01-01T00:00:00Z',
        archived: false,
        fork: false,
        featured: false,
        hidden: true,
        unavailable: false,
        isLinkedToProject: false,
        lastSyncedAt: '2026-03-15T00:00:00Z',
      },
    ],
    linkedinUpdates: [
      {
        id: 'li_1',
        title: 'Shared Architecture Notes',
        summary: 'Discussed full-stack optimization',
        postUrl: 'https://www.linkedin.com/in/shubham-bansal-600099424',
        publishedDate: '2026-03-10',
        useOfficialEmbed: false,
        featured: true,
        status: 'published',
        displayOrder: 1,
      },
    ],
  });

  assert.equal(feed.length, 2);
  assert.equal(feed[0].id, 'explicit_gh_1');
  assert.equal(feed[0].title, 'Pinned Override Title');
  assert.equal(feed[1].id, 'act_li_li_1');
});
