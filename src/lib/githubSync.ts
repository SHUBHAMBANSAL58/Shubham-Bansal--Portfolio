import type { CmsProject, GithubSyncLogEntry, NormalizedGithubRepo } from '../types/cms.ts';
import { sanitizeHttpUrl } from '../utils/urlSanitizer.ts';
import { DEFAULT_GITHUB_USERNAME } from './adminConfig.ts';

export interface RawGithubRepoPayload {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage?: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  updated_at: string;
  created_at: string;
  archived?: boolean;
  fork?: boolean;
  private?: boolean;
  visibility?: string;
  license?: { spdx_id?: string | null; name?: string | null } | null;
}

// Verified live snapshot from https://api.github.com/users/SHUBHAMBANSAL58/repos?per_page=100 (2026-12-19)
export const FALLBACK_GITHUB_REPOS: NormalizedGithubRepo[] = [
  {
    id: 1502005415,
    repoName: 'SHUBHAMBANSAL58',
    fullName: 'SHUBHAMBANSAL58/SHUBHAMBANSAL58',
    description: 'My GitHub Developer Profile',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/SHUBHAMBANSAL58',
    language: 'Python',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-19T09:24:47Z',
    updatedAt: '2026-12-18T13:06:10Z',
    createdAt: '2026-12-18T12:29:08Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    license: 'MIT',
    sourceRecordId: 'github:repository:1502005415',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-19T09:24:47Z',
  },
  {
    id: 1499033823,
    repoName: 'AETHERGRID',
    fullName: 'SHUBHAMBANSAL58/AETHERGRID',
    description:
      'AI-powered planetary and urban environmental intelligence platform combining live weather, air quality, 3D Earth visualization, explainable risk analytics, ML modeling, and grounded AI decision support.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/AETHERGRID',
    homepageUrl: 'https://aethergrid-rouge.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-19T08:29:30Z',
    updatedAt: '2026-12-16T10:54:43Z',
    createdAt: '2026-12-16T09:51:59Z',
    archived: false,
    fork: false,
    featured: true,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1499033823',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-19T08:29:30Z',
  },
  {
    id: 1490765996,
    repoName: 'TaskFlow-Pro',
    fullName: 'SHUBHAMBANSAL58/TaskFlow-Pro',
    description: 'Responsive Task Management Application using HTML, CSS and JavaScript',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/TaskFlow-Pro',
    language: 'JavaScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-18T13:38:51Z',
    updatedAt: '2026-12-10T05:04:50Z',
    createdAt: '2026-12-10T03:50:41Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1490765996',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-18T13:38:51Z',
  },
  {
    id: 1449591363,
    repoName: 'Shubham-Bansal--Portfolio',
    fullName: 'SHUBHAMBANSAL58/Shubham-Bansal--Portfolio',
    description:
      'A modern, interactive developer portfolio showcasing my projects, technical skills, experience, certifications, and journey as an aspiring Full Stack Developer and AI enthusiast.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/Shubham-Bansal--Portfolio',
    homepageUrl: 'https://shubham-bansal-full-stack-developer-portfolio.ai.studio/',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-18T12:55:49Z',
    updatedAt: '2026-12-16T10:15:58Z',
    createdAt: '2026-11-07T17:38:38Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1449591363',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-18T12:55:49Z',
  },
  {
    id: 1496353729,
    repoName: 'TRACENEST',
    fullName: 'SHUBHAMBANSAL58/TRACENEST',
    description: 'AI-powered Product Safety, Recall Intelligence, and Personal Inventory Management Platform.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/TRACENEST',
    homepageUrl: 'https://tracenest.ai.studio',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-14T13:16:35Z',
    updatedAt: '2026-12-14T18:20:56Z',
    createdAt: '2026-12-14T13:14:12Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1496353729',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-14T13:16:35Z',
  },
  {
    id: 1457703146,
    repoName: 'NEXORA-V3-AI-Multi-Vendor-Marketplace',
    fullName: 'SHUBHAMBANSAL58/NEXORA-V3-AI-Multi-Vendor-Marketplace',
    description:
      'An Indian multi-vendor e-commerce marketplace featuring the NOVA AI shopping concierge, customer/seller/admin portals, INR GST invoicing with PDF export, interactive Razorpay checkout simulation, and real-time BlueDart Express GPS order tracking.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/NEXORA-V3-AI-Multi-Vendor-Marketplace',
    homepageUrl: 'https://nexora-v3-ai-multi-vendor-marketpla.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-03T09:19:44Z',
    updatedAt: '2026-11-14T12:27:31Z',
    createdAt: '2026-11-14T11:53:31Z',
    archived: false,
    fork: false,
    featured: true,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1457703146',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-03T09:19:44Z',
  },
  {
    id: 1479255703,
    repoName: 'QuizVerse-Nexus',
    fullName: 'SHUBHAMBANSAL58/QuizVerse-Nexus',
    description:
      'AI-powered quiz, learning, and assessment ecosystem with live multiplayer arena, adaptive analytics, and verified certificates.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/QuizVerse-Nexus',
    homepageUrl: 'https://quiz-verse-nexus.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-02T13:33:46Z',
    updatedAt: '2026-12-18T16:28:44Z',
    createdAt: '2026-12-01T12:04:15Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1479255703',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-02T13:33:46Z',
  },
  {
    id: 1480757867,
    repoName: 'SKILLSYNC-AI',
    fullName: 'SHUBHAMBANSAL58/SKILLSYNC-AI',
    description:
      'AI-powered career intelligence & job readiness platform built with React 19, TypeScript, Gemini API, Firebase, Recharts, and Three.js — featuring ATS resume scoring, 30-day skill growth analytics, Google Calendar interview sync, GraphRAG reasoning, a 10-agent orchestration centre, and a sandboxed coding evaluator',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/SKILLSYNC-AI',
    homepageUrl: 'https://skillsync-ai-eight-beta.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-02T13:15:54Z',
    updatedAt: '2026-12-02T13:29:23Z',
    createdAt: '2026-12-02T13:15:17Z',
    archived: false,
    fork: false,
    featured: true,
    hidden: false,
    unavailable: false,
    isLinkedToProject: true,
    linkedProjectId: 'skillsync-ai',
    sourceRecordId: 'github:repository:1480757867',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-02T13:15:54Z',
  },
  {
    id: 1456920132,
    repoName: 'INKWAVE-NEXUS',
    fullName: 'SHUBHAMBANSAL58/INKWAVE-NEXUS',
    description:
      'An AI-powered social publishing platform and 4-agent task orchestration workspace featuring dependency graphs, focus tools, creator analytics, and interactive 3D visuals.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/INKWAVE-NEXUS',
    homepageUrl: 'https://inkwave-nexus.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-02T12:52:17Z',
    updatedAt: '2026-11-14T06:49:54Z',
    createdAt: '2026-11-13T17:49:39Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1456920132',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-02T12:52:17Z',
  },
  {
    id: 1477364292,
    repoName: 'QUANTUM-CORE',
    fullName: 'SHUBHAMBANSAL58/QUANTUM-CORE',
    description:
      'Beyond Calculation. Into Another Dimension. A futuristic scientific, programmer, graphing, and unit-conversion computational system.',
    htmlUrl: 'https://github.com/SHUBHAMBANSAL58/QUANTUM-CORE',
    homepageUrl: 'https://quantum-core-weld.vercel.app',
    language: 'TypeScript',
    topics: [],
    stars: 1,
    forks: 0,
    pushedAt: '2026-12-02T12:03:35Z',
    updatedAt: '2026-11-30T06:37:20Z',
    createdAt: '2026-11-30T04:34:22Z',
    archived: false,
    fork: false,
    featured: false,
    hidden: false,
    unavailable: false,
    isLinkedToProject: false,
    sourceRecordId: 'github:repository:1477364292',
    sourceState: 'ACTIVE',
    lastSyncedAt: '2026-12-02T12:03:35Z',
  },
];

const REPO_TO_BASELINE_PROJECT_MAP: Record<string, string> = {
  'skillsync-ai': 'skillsync-ai',
  aethergrid: 'aethergrid',
  'nexora-v3-ai-multi-vendor-marketplace': 'nexora-v3',
  tracenest: 'tracenest',
  'quantum-core': 'quantum-core-x',
  'quizverse-nexus': 'quizverse-nexus',
  'inkwave-nexus': 'inkwave-nexus',
  'shubham-bansal--portfolio': 'developer-portfolio',
};

export function normalizeGithubRepo(
  raw: RawGithubRepoPayload,
  syncedAt: string,
  previous?: NormalizedGithubRepo
): NormalizedGithubRepo {
  const safeHtmlUrl = sanitizeHttpUrl(raw.html_url) || `https://github.com/${DEFAULT_GITHUB_USERNAME}`;
  const safeHomepage = sanitizeHttpUrl(raw.homepage || '') || undefined;
  const baselineMatch = REPO_TO_BASELINE_PROJECT_MAP[raw.name.toLowerCase()];

  return {
    id: Number(raw.id),
    repoName: raw.name.slice(0, 150),
    fullName: (raw.full_name || `${DEFAULT_GITHUB_USERNAME}/${raw.name}`).slice(0, 220),
    description: (raw.description || 'Public software repository maintained by Shubham Bansal.').slice(0, 1000),
    htmlUrl: safeHtmlUrl,
    ...(safeHomepage ? { homepageUrl: safeHomepage } : {}),
    language: (raw.language || 'Full Stack').slice(0, 80),
    topics: Array.isArray(raw.topics) ? raw.topics.slice(0, 20).map((t) => String(t).slice(0, 50)) : [],
    stars: Number(raw.stargazers_count) || 0,
    forks: Number(raw.forks_count) || 0,
    pushedAt: raw.pushed_at || raw.updated_at || syncedAt,
    updatedAt: raw.updated_at || syncedAt,
    createdAt: raw.created_at || syncedAt,
    archived: Boolean(raw.archived),
    fork: Boolean(raw.fork),
    featured: previous?.featured ?? Boolean(baselineMatch),
    hidden: previous?.hidden ?? false,
    unavailable: false,
    isLinkedToProject: previous?.isLinkedToProject ?? Boolean(baselineMatch),
    ...(previous?.linkedProjectId || baselineMatch
      ? { linkedProjectId: previous?.linkedProjectId || baselineMatch }
      : {}),
    visibility: raw.private ? 'private' : raw.visibility || 'public',
    ...(raw.license?.spdx_id && raw.license.spdx_id !== 'NOASSERTION'
      ? { license: raw.license.spdx_id.slice(0, 40) }
      : {}),
    ...(previous?.readmeSummary ? { readmeSummary: previous.readmeSummary } : {}),
    sourceRecordId: `github:repository:${Number(raw.id)}`,
    sourceState: 'ACTIVE',
    lastSyncedAt: syncedAt,
  };
}

export interface GithubDiffSummary {
  mergedRepos: NormalizedGithubRepo[];
  newRepos: string[];
  updatedRepos: string[];
  unavailableRepos: string[];
}

export function computeGithubRepoDiff(
  previousRepos: NormalizedGithubRepo[],
  incomingRawRepos: RawGithubRepoPayload[],
  syncedAt: string
): GithubDiffSummary {
  const previousByName = new Map<string, NormalizedGithubRepo>();
  for (const prev of previousRepos) {
    previousByName.set(prev.repoName.toLowerCase(), prev);
  }

  const incomingNames = new Set<string>();
  const newRepos: string[] = [];
  const updatedRepos: string[] = [];
  const unavailableRepos: string[] = [];
  const mergedRepos: NormalizedGithubRepo[] = [];

  for (const raw of incomingRawRepos) {
    const key = raw.name.toLowerCase();
    incomingNames.add(key);
    const prev = previousByName.get(key);
    const normalized = normalizeGithubRepo(raw, syncedAt, prev);
    mergedRepos.push(normalized);

    if (!prev) {
      newRepos.push(normalized.repoName);
    } else if (
      prev.pushedAt !== normalized.pushedAt ||
      prev.stars !== normalized.stars ||
      prev.forks !== normalized.forks ||
      prev.description !== normalized.description ||
      prev.language !== normalized.language
    ) {
      updatedRepos.push(normalized.repoName);
    }
  }

  // Flag previously cached real GitHub repos no longer returned (deleted/private) without deleting user-curated flags
  for (const prev of previousRepos) {
    if (!incomingNames.has(prev.repoName.toLowerCase())) {
      unavailableRepos.push(prev.repoName);
      mergedRepos.push({
        ...prev,
        unavailable: true,
        lastSyncedAt: syncedAt,
      });
    }
  }

  mergedRepos.sort((a, b) => new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime());

  return {
    mergedRepos,
    newRepos,
    updatedRepos,
    unavailableRepos,
  };
}

/**
 * Merges fresh GitHub repository telemetry into an existing CMS project strictly respecting ownership mode.
 * - `manual`: Never touched by GitHub sync.
 * - `hybrid`: Updates GitHub live metrics (stars, forks, language, pushedAt, unavailable) while keeping custom copy, case study, images, and featured flags intact.
 * - `github_synced`: Updates synced description, topics, homepage liveUrl, and repo metrics while preserving admin visibility (`status`) & ordering (`displayOrder`, `featured`).
 */
export function applyGithubSyncToProject(
  project: CmsProject,
  repo: NormalizedGithubRepo,
  nowIso: string
): CmsProject {
  if (project.ownership === 'manual') {
    return project;
  }

  if (project.ownership === 'hybrid') {
    return {
      ...project,
      githubRepoName: repo.repoName,
      githubStars: repo.stars,
      githubForks: repo.forks,
      githubLanguage: repo.language,
      githubPushedAt: repo.pushedAt,
      githubUnavailable: repo.unavailable,
      updatedAt: nowIso,
    };
  }

  // github_synced
  const combinedTech = Array.from(
    new Set([repo.language, ...repo.topics.map((t) => t.trim())].filter((t) => Boolean(t) && t !== 'Full Stack'))
  );

  return {
    ...project,
    description: repo.description || project.description,
    githubUrl: repo.htmlUrl || project.githubUrl,
    liveUrl: repo.homepageUrl || project.liveUrl,
    technologies: combinedTech.length > 0 ? combinedTech.slice(0, 12) : project.technologies,
    githubRepoName: repo.repoName,
    githubStars: repo.stars,
    githubForks: repo.forks,
    githubLanguage: repo.language,
    githubPushedAt: repo.pushedAt,
    githubUnavailable: repo.unavailable,
    updatedAt: nowIso,
  };
}

export function buildProjectFromGithubRepo(repo: NormalizedGithubRepo, displayOrder: number, nowIso: string): CmsProject {
  const stack = Array.from(
    new Set([repo.language, ...repo.topics].filter((t) => Boolean(t) && t !== 'Full Stack'))
  ).slice(0, 10);

  return {
    id: `gh_${repo.repoName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80)}`,
    title: repo.repoName.replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
    tagline: `${repo.language || 'Software'} Repository · Synced from GitHub`,
    description: repo.description || 'Public repository synced from @SHUBHAMBANSAL58 on GitHub.',
    image: '',
    githubUrl: repo.htmlUrl,
    ...(repo.homepageUrl ? { liveUrl: repo.homepageUrl } : {}),
    technologies: stack.length > 0 ? stack : ['Git', 'GitHub'],
    primaryTechnologies: stack.slice(0, 3),
    features: [
      `Synced directly from GitHub (${repo.fullName})`,
      `Primary language: ${repo.language || 'Multi-language'}`,
      `Repository activity updated ${repo.pushedAt.slice(0, 10)}`,
    ],
    highlights: repo.topics.length > 0 ? repo.topics.slice(0, 4) : ['Open Source', repo.language || 'GitHub'],
    category: repo.topics.some((t) => t.includes('ai')) ? 'AI & Web' : 'Full Stack',
    projectTypes: repo.topics.some((t) => t.includes('ai')) ? ['AI/ML', 'Web'] : ['Web'],
    dateCompleted: repo.pushedAt.slice(0, 7),
    status: 'draft', // Admin explicitly reviews & publishes newly imported repos
    ownership: 'hybrid',
    displayOrder,
    featured: false,
    githubRepoName: repo.repoName,
    githubStars: repo.stars,
    githubForks: repo.forks,
    githubLanguage: repo.language,
    githubPushedAt: repo.pushedAt,
    githubUnavailable: repo.unavailable,
    sourceRecordId: `github:repository:${repo.id}`,
    syncSource: 'github',
    sourceState: 'IMPORTED',
    lastVerifiedAt: nowIso,
    missingCheckCount: 0,
    ...(repo.license ? { license: repo.license } : {}),
    ...(repo.readmeSummary ? { readmeSummary: repo.readmeSummary } : {}),
    updatedAt: nowIso,
    caseStudy: {
      overview: repo.readmeSummary || repo.description || `Open-source repository ${repo.repoName}.`,
      problem: 'Imported from GitHub; customize this case study inside Admin CMS before publishing.',
      role: 'Author & Maintainer',
      architecture: [
        {
          layer: 'Source Control',
          component: repo.fullName,
          description: `Primary stack: ${repo.language || 'Software Engineering'}`,
        },
      ],
      challenges: [],
      futureImprovements: [],
    },
  };
}

// Server-side in-memory cache (15 min TTL for public reads; conditional ETag always respected)
interface ServerGithubCacheState {
  username: string;
  repos: NormalizedGithubRepo[];
  etag?: string;
  lastCheckedAtMs: number;
  lastSyncedAt: string;
  lastStatus: 'success' | 'not_modified' | 'rate_limited' | 'error' | 'fallback' | 'partial';
  pagesFetched: number;
  isComplete: boolean;
  incompleteReason?: string;
  rateLimitRemaining: number | null;
  rateLimitLimit: number | null;
  rateLimitReset: string | null;
  usingToken: boolean;
  history: GithubSyncLogEntry[];
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_PAGINATION_PAGES = 15; // Up to 1,500 repositories safely

const githubCache: ServerGithubCacheState = {
  username: DEFAULT_GITHUB_USERNAME,
  repos: FALLBACK_GITHUB_REPOS,
  etag: undefined,
  lastCheckedAtMs: 0,
  lastSyncedAt: '',
  lastStatus: 'fallback',
  pagesFetched: 0,
  isComplete: false,
  rateLimitRemaining: null,
  rateLimitLimit: null,
  rateLimitReset: null,
  usingToken: false,
  history: [],
};

// Execution lock prevents overlapping syncs from hammering GitHub API
let activeSyncPromise: Promise<GithubSyncResult> | null = null;

export interface GithubSyncResult {
  repos: NormalizedGithubRepo[];
  cached: boolean;
  status: 'success' | 'not_modified' | 'rate_limited' | 'error' | 'fallback' | 'partial';
  pagesFetched: number;
  isComplete: boolean;
  incompleteReason?: string;
  rateLimitRemaining: number | null;
  rateLimitLimit: number | null;
  rateLimitReset: string | null;
  usingToken: boolean;
  lastSyncedAt: string;
  durationMs?: number;
  diff: {
    newRepos: string[];
    updatedRepos: string[];
    unavailableRepos: string[];
  };
  message: string;
  logEntry?: GithubSyncLogEntry;
}

export function getServerSyncEnvDefaults() {
  const parseBool = (val: string | undefined, fallback: boolean) => {
    if (val === undefined || val === '') return fallback;
    return val.toLowerCase() === 'true' || val === '1';
  };
  const rawInterval = (process.env.SYNC_INTERVAL || 'daily').toLowerCase();
  const scheduleInterval = ['manual', '6h', '12h', 'daily'].includes(rawInterval)
    ? rawInterval
    : 'daily';

  return {
    githubTokenConfigured: Boolean(process.env.GITHUB_TOKEN?.trim()),
    linkedinClientConfigured: Boolean(
      process.env.LINKEDIN_CLIENT_ID?.trim() && process.env.LINKEDIN_CLIENT_SECRET?.trim()
    ),
    linkedinTokenConfigured: Boolean(process.env.LINKEDIN_ACCESS_TOKEN?.trim()),
    autoImportGithubProjects: parseBool(process.env.AUTO_IMPORT_GITHUB_PROJECTS, true),
    autoPublishGithubProjects: parseBool(process.env.AUTO_PUBLISH_GITHUB_PROJECTS, false),
    autoUnpublishUnmatchedSourceRecords: parseBool(
      process.env.AUTO_UNPUBLISH_UNMATCHED_SOURCE_RECORDS,
      false
    ),
    scheduleInterval,
    freeTierNote:
      'Running on zero-cost serverless hosting (scale-to-zero). Scheduled sync runs automatically when the Owner Dashboard is opened or via the free GitHub Actions workflow template; no paid cron service is required.',
  };
}

export function getGithubSyncDiagnostics() {
  return {
    username: githubCache.username,
    usingToken: Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim().length > 0),
    lastSyncedAt: githubCache.lastSyncedAt || null,
    lastStatus: githubCache.lastStatus,
    pagesFetched: githubCache.pagesFetched,
    isComplete: githubCache.isComplete,
    incompleteReason: githubCache.incompleteReason || null,
    rateLimitRemaining: githubCache.rateLimitRemaining,
    rateLimitLimit: githubCache.rateLimitLimit,
    rateLimitReset: githubCache.rateLimitReset,
    cachedRepoCount: githubCache.repos.length,
    syncInProgress: Boolean(activeSyncPromise),
    history: githubCache.history.slice(0, 20),
  };
}

function parseNextLinkUrl(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  const parts = linkHeader.split(',');
  for (const part of parts) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match && match[1]) {
      try {
        const parsed = new URL(match[1]);
        if (parsed.hostname === 'api.github.com' && parsed.protocol === 'https:') {
          return parsed.toString();
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

async function fetchWithRetry(url: string, headers: Record<string, string>, retries = 2): Promise<Response> {
  let attempt = 0;
  let lastErr: unknown;
  while (attempt <= retries) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const res = await fetch(url, { headers, signal: controller.signal }).finally(() =>
        clearTimeout(timeout)
      );
      if (res.status >= 500 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
        attempt++;
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
        attempt++;
        continue;
      }
      throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Network error');
}

async function fetchRepoReadmeSummary(fullName: string, headers: Record<string, string>): Promise<string | undefined> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://api.github.com/repos/${fullName}/readme`, {
      headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));
    if (!res.ok) return undefined;
    const raw = await res.text();
    const cleaned = raw
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[#>*_`~]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.length > 20 ? cleaned.slice(0, 320) : undefined;
  } catch {
    return undefined;
  }
}

export async function syncGithubRepositories(options?: {
  force?: boolean;
  username?: string;
  triggeredBy?: string;
  fetchReadmes?: boolean;
}): Promise<GithubSyncResult> {
  const username =
    (options?.username || DEFAULT_GITHUB_USERNAME).replace(/[^a-zA-Z0-9-]/g, '') ||
    DEFAULT_GITHUB_USERNAME;
  const force = Boolean(options?.force);
  const triggeredBy = options?.triggeredBy || 'public-cache';
  const fetchReadmes = Boolean(options?.fetchReadmes);
  const nowMs = Date.now();

  if (
    !force &&
    githubCache.username === username &&
    githubCache.lastCheckedAtMs > 0 &&
    nowMs - githubCache.lastCheckedAtMs < CACHE_TTL_MS &&
    githubCache.repos.length > 0
  ) {
    return {
      repos: githubCache.repos.filter((r) => r.visibility !== 'private'),
      cached: true,
      status: githubCache.lastStatus,
      pagesFetched: githubCache.pagesFetched,
      isComplete: githubCache.isComplete,
      incompleteReason: githubCache.incompleteReason,
      rateLimitRemaining: githubCache.rateLimitRemaining,
      rateLimitLimit: githubCache.rateLimitLimit,
      rateLimitReset: githubCache.rateLimitReset,
      usingToken: Boolean(process.env.GITHUB_TOKEN?.trim()),
      lastSyncedAt: githubCache.lastSyncedAt,
      diff: { newRepos: [], updatedRepos: [], unavailableRepos: [] },
      message: 'Serving cached GitHub repository snapshot within TTL window.',
    };
  }

  // Coalesce concurrent requests onto one execution lock
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  const run = async (): Promise<GithubSyncResult> => {
    const startMs = Date.now();
    const nowIso = new Date(startMs).toISOString();
    const token = process.env.GITHUB_TOKEN?.trim();
    githubCache.usingToken = Boolean(token);

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'shubham-bansal-portfolio-sync',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const firstPageUrl = `https://api.github.com/users/${encodeURIComponent(
      username
    )}/repos?sort=pushed&per_page=100&type=owner`;

    let nextUrl: string | null = firstPageUrl;
    let pagesFetched = 0;
    let isComplete = true;
    let incompleteReason: string | undefined;
    const collectedRaw: RawGithubRepoPayload[] = [];
    let firstPageEtag: string | undefined;

    try {
      while (nextUrl && pagesFetched < MAX_PAGINATION_PAGES) {
        const pageHeaders: Record<string, string> = { ...headers };
        if (pagesFetched === 0 && !force && githubCache.etag && githubCache.username === username) {
          pageHeaders['If-None-Match'] = githubCache.etag;
        }

        const res = await fetchWithRetry(nextUrl, pageHeaders, 2);

        const remainingHeader = res.headers.get('x-ratelimit-remaining');
        const limitHeader = res.headers.get('x-ratelimit-limit');
        const resetHeader = res.headers.get('x-ratelimit-reset');
        if (remainingHeader !== null) githubCache.rateLimitRemaining = Number(remainingHeader);
        if (limitHeader !== null) githubCache.rateLimitLimit = Number(limitHeader);
        if (resetHeader !== null && !Number.isNaN(Number(resetHeader))) {
          githubCache.rateLimitReset = new Date(Number(resetHeader) * 1000).toISOString();
        }

        if (pagesFetched === 0 && res.status === 304 && githubCache.repos.length > 0) {
          githubCache.lastCheckedAtMs = startMs;
          githubCache.lastSyncedAt = nowIso;
          githubCache.lastStatus = 'not_modified';

          const logEntry: GithubSyncLogEntry = {
            id: `sync_${startMs}`,
            source: 'github',
            triggeredBy,
            status: 'not_modified',
            totalRepos: githubCache.repos.length,
            pagesFetched: 1,
            isComplete: githubCache.isComplete,
            newRepos: [],
            updatedRepos: [],
            unavailableRepos: [],
            rateLimitRemaining: githubCache.rateLimitRemaining,
            rateLimitLimit: githubCache.rateLimitLimit,
            rateLimitReset: githubCache.rateLimitReset,
            etag: githubCache.etag,
            durationMs: Date.now() - startMs,
            message: 'GitHub returned 304 Not Modified (ETag cache valid; zero quota consumed).',
            syncedAt: nowIso,
          };
          githubCache.history = [logEntry, ...githubCache.history].slice(0, 30);

          return {
            repos: githubCache.repos.filter((r) => r.visibility !== 'private'),
            cached: true,
            status: 'not_modified',
            pagesFetched: 1,
            isComplete: githubCache.isComplete,
            rateLimitRemaining: githubCache.rateLimitRemaining,
            rateLimitLimit: githubCache.rateLimitLimit,
            rateLimitReset: githubCache.rateLimitReset,
            usingToken: githubCache.usingToken,
            lastSyncedAt: nowIso,
            durationMs: logEntry.durationMs,
            diff: { newRepos: [], updatedRepos: [], unavailableRepos: [] },
            message: logEntry.message,
            logEntry,
          };
        }

        if (res.status === 403 || res.status === 429) {
          if (pagesFetched === 0) {
            githubCache.lastCheckedAtMs = startMs;
            githubCache.lastStatus = 'rate_limited';
            const logEntry: GithubSyncLogEntry = {
              id: `sync_${startMs}`,
              source: 'github',
              triggeredBy,
              status: 'rate_limited',
              totalRepos: githubCache.repos.length,
              pagesFetched,
              isComplete: false,
              incompleteReason: 'GitHub API rate limit reached before sync completed.',
              newRepos: [],
              updatedRepos: [],
              unavailableRepos: [],
              rateLimitRemaining: githubCache.rateLimitRemaining ?? 0,
              rateLimitLimit: githubCache.rateLimitLimit,
              rateLimitReset: githubCache.rateLimitReset,
              durationMs: Date.now() - startMs,
              message:
                'GitHub API rate limit reached; serving cached snapshot. No records flagged missing.',
              syncedAt: nowIso,
            };
            githubCache.history = [logEntry, ...githubCache.history].slice(0, 30);
            return {
              repos: githubCache.repos.filter((r) => r.visibility !== 'private'),
              cached: true,
              status: 'rate_limited',
              pagesFetched,
              isComplete: false,
              incompleteReason: logEntry.incompleteReason,
              rateLimitRemaining: githubCache.rateLimitRemaining ?? 0,
              rateLimitLimit: githubCache.rateLimitLimit,
              rateLimitReset: githubCache.rateLimitReset,
              usingToken: githubCache.usingToken,
              lastSyncedAt: githubCache.lastSyncedAt || nowIso,
              durationMs: logEntry.durationMs,
              diff: { newRepos: [], updatedRepos: [], unavailableRepos: [] },
              message: logEntry.message,
              logEntry,
            };
          }
          // Hit rate limit mid-pagination: mark incomplete so NO deletions are evaluated
          isComplete = false;
          incompleteReason = `Rate limit reached after page ${pagesFetched}; sync marked incomplete.`;
          break;
        }

        if (!res.ok) {
          if (pagesFetched === 0) {
            throw new Error(`GitHub REST API returned HTTP ${res.status}`);
          }
          isComplete = false;
          incompleteReason = `GitHub returned HTTP ${res.status} on page ${pagesFetched + 1}; sync marked incomplete.`;
          break;
        }

        if (pagesFetched === 0) {
          firstPageEtag = res.headers.get('etag') || undefined;
        }

        const pageData = (await res.json()) as RawGithubRepoPayload[];
        if (Array.isArray(pageData)) {
          collectedRaw.push(...pageData);
        }
        pagesFetched++;
        nextUrl = parseNextLinkUrl(res.headers.get('link'));
      }

      if (nextUrl && pagesFetched >= MAX_PAGINATION_PAGES) {
        isComplete = false;
        incompleteReason = `Pagination cap (${MAX_PAGINATION_PAGES} pages) reached; sync marked incomplete.`;
      }

      // Strictly exclude private repositories from public catalog cache
      const publicOnlyRaw = collectedRaw.filter((r) => !r.private && r.visibility !== 'private');

      const previousReal = githubCache.lastStatus === 'fallback' ? [] : githubCache.repos;
      const diff = computeGithubRepoDiff(previousReal, publicOnlyRaw, nowIso);

      // Optional bounded README summaries (only when requested and quota permits)
      if (fetchReadmes && (githubCache.rateLimitRemaining === null || githubCache.rateLimitRemaining > 15)) {
        const candidates = diff.mergedRepos.filter((r) => !r.fork && !r.archived && !r.unavailable).slice(0, 6);
        for (const repo of candidates) {
          const summary = await fetchRepoReadmeSummary(repo.fullName, headers);
          if (summary) {
            repo.readmeSummary = summary;
          }
        }
      }

      githubCache.username = username;
      githubCache.repos = diff.mergedRepos.length > 0 ? diff.mergedRepos : FALLBACK_GITHUB_REPOS;
      githubCache.etag = firstPageEtag;
      githubCache.lastCheckedAtMs = startMs;
      githubCache.lastSyncedAt = nowIso;
      githubCache.pagesFetched = pagesFetched;
      githubCache.isComplete = isComplete;
      githubCache.incompleteReason = incompleteReason;
      githubCache.lastStatus = isComplete ? 'success' : 'partial';

      const durationMs = Date.now() - startMs;
      const message = isComplete
        ? `Complete sync: ${publicOnlyRaw.length} public repos across ${pagesFetched} page(s) (${diff.newRepos.length} new, ${diff.updatedRepos.length} updated, ${diff.unavailableRepos.length} absent).`
        : `Partial sync (${incompleteReason}) — ${publicOnlyRaw.length} repos refreshed; removal checks skipped safely.`;

      const logEntry: GithubSyncLogEntry = {
        id: `sync_${startMs}`,
        source: 'github',
        triggeredBy,
        status: isComplete ? 'success' : 'partial',
        totalRepos: publicOnlyRaw.length,
        pagesFetched,
        isComplete,
        ...(incompleteReason ? { incompleteReason } : {}),
        newRepos: diff.newRepos,
        updatedRepos: diff.updatedRepos,
        unavailableRepos: isComplete ? diff.unavailableRepos : [],
        rateLimitRemaining: githubCache.rateLimitRemaining,
        rateLimitLimit: githubCache.rateLimitLimit,
        rateLimitReset: githubCache.rateLimitReset,
        etag: githubCache.etag,
        durationMs,
        message,
        syncedAt: nowIso,
      };
      githubCache.history = [logEntry, ...githubCache.history].slice(0, 30);

      return {
        repos: githubCache.repos.filter((r) => r.visibility !== 'private'),
        cached: false,
        status: isComplete ? 'success' : 'partial',
        pagesFetched,
        isComplete,
        incompleteReason,
        rateLimitRemaining: githubCache.rateLimitRemaining,
        rateLimitLimit: githubCache.rateLimitLimit,
        rateLimitReset: githubCache.rateLimitReset,
        usingToken: githubCache.usingToken,
        lastSyncedAt: nowIso,
        durationMs,
        diff: {
          newRepos: diff.newRepos,
          updatedRepos: diff.updatedRepos,
          unavailableRepos: isComplete ? diff.unavailableRepos : [],
        },
        message,
        logEntry,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'GitHub network error';
      githubCache.lastCheckedAtMs = startMs;
      githubCache.lastStatus = 'error';
      githubCache.isComplete = false;
      githubCache.incompleteReason = errMsg;

      const logEntry: GithubSyncLogEntry = {
        id: `sync_${startMs}`,
        source: 'github',
        triggeredBy,
        status: 'error',
        totalRepos: githubCache.repos.length,
        pagesFetched,
        isComplete: false,
        incompleteReason: errMsg,
        newRepos: [],
        updatedRepos: [],
        unavailableRepos: [],
        rateLimitRemaining: githubCache.rateLimitRemaining,
        rateLimitLimit: githubCache.rateLimitLimit,
        rateLimitReset: githubCache.rateLimitReset,
        durationMs: Date.now() - startMs,
        message: `Sync failed (${errMsg}); preserving cached repository data without marking records missing.`,
        syncedAt: nowIso,
      };
      githubCache.history = [logEntry, ...githubCache.history].slice(0, 30);

      return {
        repos: githubCache.repos.filter((r) => r.visibility !== 'private'),
        cached: true,
        status: 'error',
        pagesFetched,
        isComplete: false,
        incompleteReason: errMsg,
        rateLimitRemaining: githubCache.rateLimitRemaining,
        rateLimitLimit: githubCache.rateLimitLimit,
        rateLimitReset: githubCache.rateLimitReset,
        usingToken: githubCache.usingToken,
        lastSyncedAt: githubCache.lastSyncedAt || nowIso,
        durationMs: logEntry.durationMs,
        diff: { newRepos: [], updatedRepos: [], unavailableRepos: [] },
        message: logEntry.message,
        logEntry,
      };
    }
  };

  activeSyncPromise = run().finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}
