import type {
  CmsCertification,
  CmsExperience,
  CmsProject,
  GithubSyncLogEntry,
  NormalizedGithubRepo,
  PortfolioSiteConfig,
} from '../types/cms.ts';
import { sanitizeHttpUrl } from './urlSanitizer.ts';

export type SyncSourceKind = 'github' | 'linkedin_oauth' | 'linkedin_export' | 'manual';

export type SyncLifecycleState =
  | 'DISCOVERED'
  | 'IMPORTED'
  | 'ACTIVE'
  | 'UPDATED'
  | 'PENDING_REMOVAL'
  | 'UNPUBLISHED'
  | 'ARCHIVED'
  | 'RESTORED'
  | 'UNVERIFIED'
  | 'SYNC_FAILED';

export type SyncScheduleInterval = 'manual' | '6h' | '12h' | 'daily';

export interface IntegrationSyncConfig {
  id: string;
  githubUsername: string;
  autoImportGithubProjects: boolean;
  autoPublishGithubProjects: boolean;
  autoUnpublishUnmatchedSourceRecords: boolean;
  includeForks: boolean;
  includeArchived: boolean;
  includeWithoutDescription: boolean;
  topicAllowlist: string[];
  excludedRepos: string[];
  featuredRepos: string[];
  scheduleInterval: SyncScheduleInterval;
  missingChecksThreshold: number;
  gracePeriodDays: number;
  retentionDays: number;
  fetchReadmeMetadata: boolean;
  lastGithubAutoCheckAt?: string;
  lastLinkedinCheckAt?: string;
  updatedAt?: string;
}

export const DEFAULT_INTEGRATION_SYNC_CONFIG: IntegrationSyncConfig = {
  id: 'main',
  githubUsername: 'SHUBHAMBANSAL58',
  autoImportGithubProjects: true,
  autoPublishGithubProjects: false,
  autoUnpublishUnmatchedSourceRecords: false,
  includeForks: false,
  includeArchived: false,
  includeWithoutDescription: true,
  topicAllowlist: [],
  excludedRepos: ['SHUBHAMBANSAL58'],
  featuredRepos: [
    'SKILLSYNC-AI',
    'AETHERGRID',
    'NEXORA-V3-AI-Multi-Vendor-Marketplace',
    'INKWAVE-NEXUS',
  ],
  scheduleInterval: 'daily',
  missingChecksThreshold: 3,
  gracePeriodDays: 7,
  retentionDays: 30,
  fetchReadmeMetadata: false,
};

export interface SourceFetchMetadata {
  source: 'github' | 'linkedin';
  isComplete: boolean;
  apiStatus: 'success' | 'not_modified' | 'rate_limited' | 'auth_failed' | 'network_failed' | 'permission_denied' | 'incomplete_pagination' | 'error';
  pagesFetched: number;
  totalFetched: number;
  incompleteReason?: string;
  fetchedAt: string;
}

export interface SyncNotificationItem {
  id: string;
  source: 'github' | 'linkedin' | 'system';
  severity: 'info' | 'warning' | 'error';
  category:
    | 'new_records'
    | 'pending_removal'
    | 'auto_archived'
    | 'rate_limit'
    | 'auth_expired'
    | 'permission_limited'
    | 'sync_failed'
    | 'import_completed';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SyncRecordTracking {
  sourceRecordId?: string;
  syncSource?: SyncSourceKind;
  sourceState?: SyncLifecycleState;
  lastVerifiedAt?: string;
  firstMissingAt?: string;
  missingCheckCount?: number;
  archivedAt?: string;
  removalReason?: string;
  ownerManagedFields?: string[];
  githubSyncedFields?: string[];
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}

export interface ReconcileItemInput extends SyncRecordTracking {
  id: string;
  title?: string;
  status?: string;
  ownership?: string;
}

export interface ReconcileDecision<T extends ReconcileItemInput> {
  id: string;
  previousState: SyncLifecycleState;
  nextState: SyncLifecycleState;
  action: 'keep' | 'reactivate' | 'restored' | 'mark_pending_removal' | 'auto_unpublish' | 'mark_unverified';
  missingCheckCount: number;
  firstMissingAt?: string;
  removalReason?: string;
  archivedAt?: string;
  lastVerifiedAt?: string;
  record: T;
}

export interface ReconciliationSummary<T extends ReconcileItemInput> {
  safeToEvaluateMissing: boolean;
  blockedReason?: string;
  decisions: ReconcileDecision<T>[];
  reactivatedIds: string[];
  restoredIds: string[];
  pendingRemovalIds: string[];
  autoUnpublishIds: string[];
  unverifiedIds: string[];
}

// ==================== STABLE SOURCE IDENTIFIERS ====================

export function buildGithubSourceRecordId(repoId: number | string): string {
  return `github:repository:${String(repoId).trim()}`;
}

export function buildLinkedinExperienceSourceId(rawKey: string): string {
  return `linkedin:experience:${slugifySourceKey(rawKey)}`;
}

export function buildLinkedinCertificationSourceId(rawKey: string): string {
  return `linkedin:certification:${slugifySourceKey(rawKey)}`;
}

export function slugifySourceKey(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return cleaned || 'record';
}

export function sourceIdToDocId(sourceRecordId: string): string {
  return sourceRecordId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110);
}

// ==================== GITHUB ELIGIBILITY ====================

export function evaluateGithubRepoEligibility(
  repo: Pick<
    NormalizedGithubRepo,
    'repoName' | 'description' | 'fork' | 'archived' | 'topics' | 'visibility' | 'unavailable'
  >,
  config: IntegrationSyncConfig
): EligibilityResult {
  const reasons: string[] = [];
  const lowerName = repo.repoName.toLowerCase();

  if (repo.visibility && repo.visibility.toLowerCase() === 'private') {
    reasons.push('Repository is private and excluded from public portfolio sync.');
  }
  if (repo.unavailable) {
    reasons.push('Repository is currently unavailable from GitHub.');
  }
  if (!config.includeForks && repo.fork) {
    reasons.push('Forked repositories are excluded by inclusion rules.');
  }
  if (!config.includeArchived && repo.archived) {
    reasons.push('Archived repositories are excluded by inclusion rules.');
  }
  const hasRealDescription =
    Boolean(repo.description && repo.description.trim().length > 0) &&
    repo.description.trim() !== 'Public software repository maintained by Shubham Bansal.';
  if (!config.includeWithoutDescription && !hasRealDescription) {
    reasons.push('Repository has no description and inclusion rule requires one.');
  }

  const excludedSet = new Set(config.excludedRepos.map((r) => r.trim().toLowerCase()).filter(Boolean));
  if (excludedSet.has(lowerName)) {
    reasons.push('Repository is listed in excluded repositories.');
  }

  const allowTopics = config.topicAllowlist.map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (allowTopics.length > 0) {
    const repoTopics = new Set((repo.topics || []).map((t) => t.trim().toLowerCase()));
    const matchesTopic = allowTopics.some((t) => repoTopics.has(t));
    if (!matchesTopic) {
      reasons.push(`Repository does not include any allowed topic (${allowTopics.join(', ')}).`);
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

// ==================== OWNERSHIP-AWARE PROJECT MERGE ====================

export const DEFAULT_GITHUB_SYNCED_FIELDS = [
  'githubUrl',
  'liveUrl',
  'githubRepoName',
  'githubStars',
  'githubForks',
  'githubLanguage',
  'githubPushedAt',
  'githubUnavailable',
  'license',
  'visibility',
  'readmeSummary',
];

export const DEFAULT_OWNER_MANAGED_FIELDS = [
  'title',
  'tagline',
  'image',
  'galleryImages',
  'caseStudy',
  'solution',
  'myContribution',
  'featured',
  'displayOrder',
  'primaryTechnologies',
  'seoTitle',
  'seoDescription',
];

export function mergeGithubRepoIntoProject(
  project: CmsProject & SyncRecordTracking,
  repo: NormalizedGithubRepo,
  nowIso: string
): CmsProject & SyncRecordTracking {
  const sourceRecordId = project.sourceRecordId || buildGithubSourceRecordId(repo.id);

  // Manual projects are never overwritten by external sync
  if (project.ownership === 'manual') {
    return project;
  }

  const ownerManaged = new Set(project.ownerManagedFields || DEFAULT_OWNER_MANAGED_FIELDS);
  const canUpdateField = (field: string) => !ownerManaged.has(field);

  const nextBase: CmsProject & SyncRecordTracking = {
    ...project,
    sourceRecordId,
    syncSource: 'github',
    sourceState:
      project.sourceState === 'ARCHIVED' || project.sourceState === 'UNPUBLISHED'
        ? 'RESTORED'
        : 'UPDATED',
    lastVerifiedAt: nowIso,
    firstMissingAt: undefined,
    missingCheckCount: 0,
    removalReason: undefined,
    archivedAt: undefined,
    githubRepoName: repo.repoName,
    githubStars: repo.stars,
    githubForks: repo.forks,
    githubLanguage: repo.language,
    githubPushedAt: repo.pushedAt,
    githubUnavailable: false,
    ownerManagedFields: Array.from(ownerManaged),
    githubSyncedFields: [...DEFAULT_GITHUB_SYNCED_FIELDS],
    updatedAt: nowIso,
  };

  if (project.ownership === 'hybrid') {
    // Hybrid preserves owner-written copy/images/case study; refreshes GitHub metrics & optional live URL if empty
    if (!project.liveUrl && repo.homepageUrl && canUpdateField('liveUrl')) {
      nextBase.liveUrl = repo.homepageUrl;
    }
    return nextBase;
  }

  // github_synced updates synced metadata without overwriting ownerManagedFields
  if (canUpdateField('description') && repo.description) {
    nextBase.description = repo.description;
  }
  if (canUpdateField('githubUrl') && repo.htmlUrl) {
    nextBase.githubUrl = repo.htmlUrl;
  }
  if (canUpdateField('liveUrl') && repo.homepageUrl) {
    nextBase.liveUrl = repo.homepageUrl;
  }
  if (canUpdateField('technologies')) {
    const combinedTech = Array.from(
      new Set([repo.language, ...(repo.topics || []).map((t) => t.trim())].filter((t) => Boolean(t) && t !== 'Full Stack'))
    );
    if (combinedTech.length > 0) {
      nextBase.technologies = combinedTech.slice(0, 12);
    }
  }
  return nextBase;
}

// ==================== SAFE DELETION & CLEANUP RECONCILIATION ====================

export function canSafelyEvaluateMissingRecords(meta: SourceFetchMetadata): {
  safe: boolean;
  reason?: string;
} {
  if (!meta.isComplete) {
    return {
      safe: false,
      reason: meta.incompleteReason || 'Source fetch was incomplete; skipping removal evaluation to prevent false deletions.',
    };
  }
  if (meta.apiStatus !== 'success' && meta.apiStatus !== 'not_modified') {
    return {
      safe: false,
      reason: `Source API status was "${meta.apiStatus}"; preserving existing records as UNVERIFIED.`,
    };
  }
  return { safe: true };
}

export function reconcileSourceRecords<T extends ReconcileItemInput>(params: {
  existingRecords: T[];
  seenSourceIds: Set<string>;
  fetchMeta: SourceFetchMetadata;
  config: Pick<
    IntegrationSyncConfig,
    'missingChecksThreshold' | 'gracePeriodDays' | 'autoUnpublishUnmatchedSourceRecords'
  >;
  managedSourceFilter: (record: T) => boolean;
  nowIso?: string;
}): ReconciliationSummary<T> {
  const nowIso = params.nowIso || new Date().toISOString();
  const nowMs = Date.parse(nowIso);
  const threshold = Math.max(1, Math.min(20, Math.floor(params.config.missingChecksThreshold || 3)));
  const graceMs = Math.max(0, Math.min(90, Number(params.config.gracePeriodDays || 7))) * 86_400_000;

  const safety = canSafelyEvaluateMissingRecords(params.fetchMeta);
  const decisions: ReconcileDecision<T>[] = [];
  const reactivatedIds: string[] = [];
  const restoredIds: string[] = [];
  const pendingRemovalIds: string[] = [];
  const autoUnpublishIds: string[] = [];
  const unverifiedIds: string[] = [];

  for (const rec of params.existingRecords) {
    if (!params.managedSourceFilter(rec)) {
      decisions.push({
        id: rec.id,
        previousState: rec.sourceState || 'ACTIVE',
        nextState: rec.sourceState || 'ACTIVE',
        action: 'keep',
        missingCheckCount: rec.missingCheckCount || 0,
        firstMissingAt: rec.firstMissingAt,
        removalReason: rec.removalReason,
        archivedAt: rec.archivedAt,
        lastVerifiedAt: rec.lastVerifiedAt,
        record: rec,
      });
      continue;
    }

    const prevState: SyncLifecycleState = rec.sourceState || 'ACTIVE';

    // CRITICAL SAFETY RULE: Never mark missing on rate limits, auth failures, network errors, permissions, or incomplete pagination
    if (!safety.safe) {
      unverifiedIds.push(rec.id);
      decisions.push({
        id: rec.id,
        previousState: prevState,
        nextState: 'UNVERIFIED',
        action: 'mark_unverified',
        missingCheckCount: rec.missingCheckCount || 0,
        firstMissingAt: rec.firstMissingAt,
        removalReason: safety.reason,
        archivedAt: rec.archivedAt,
        lastVerifiedAt: rec.lastVerifiedAt,
        record: rec,
      });
      continue;
    }

    const sourceId = rec.sourceRecordId || '';
    const isSeen = sourceId.length > 0 && params.seenSourceIds.has(sourceId);

    if (isSeen) {
      const wasRemovedOrArchived =
        prevState === 'ARCHIVED' || prevState === 'UNPUBLISHED' || rec.status === 'archived';
      const wasPending = prevState === 'PENDING_REMOVAL' || (rec.missingCheckCount || 0) > 0;
      const nextState: SyncLifecycleState = wasRemovedOrArchived ? 'RESTORED' : 'ACTIVE';
      const action = wasRemovedOrArchived ? 'restored' : wasPending ? 'reactivate' : 'keep';

      if (action === 'restored') restoredIds.push(rec.id);
      if (action === 'reactivate') reactivatedIds.push(rec.id);

      decisions.push({
        id: rec.id,
        previousState: prevState,
        nextState,
        action,
        missingCheckCount: 0,
        firstMissingAt: undefined,
        removalReason: undefined,
        archivedAt: undefined,
        lastVerifiedAt: nowIso,
        record: rec,
      });
      continue;
    }

    // Complete verified fetch & record is missing from source
    const firstMissingAt = rec.firstMissingAt || nowIso;
    const firstMissingMs = Date.parse(firstMissingAt);
    const nextMissingCount = (rec.missingCheckCount || 0) + 1;
    const elapsedMs = Number.isNaN(firstMissingMs) ? 0 : Math.max(0, nowMs - firstMissingMs);
    const meetsThreshold = nextMissingCount >= threshold;
    const meetsGrace = elapsedMs >= graceMs;

    if (meetsThreshold && meetsGrace && params.config.autoUnpublishUnmatchedSourceRecords) {
      autoUnpublishIds.push(rec.id);
      decisions.push({
        id: rec.id,
        previousState: prevState,
        nextState: 'UNPUBLISHED',
        action: 'auto_unpublish',
        missingCheckCount: nextMissingCount,
        firstMissingAt,
        archivedAt: nowIso,
        removalReason: `Source record absent across ${nextMissingCount} consecutive complete sync checks and ${Math.floor(elapsedMs / 86_400_000)}d grace period.`,
        lastVerifiedAt: rec.lastVerifiedAt,
        record: rec,
      });
    } else {
      pendingRemovalIds.push(rec.id);
      const remainingDays = Math.max(0, Math.ceil((graceMs - elapsedMs) / 86_400_000));
      decisions.push({
        id: rec.id,
        previousState: prevState,
        nextState: 'PENDING_REMOVAL',
        action: 'mark_pending_removal',
        missingCheckCount: nextMissingCount,
        firstMissingAt,
        removalReason: `Missing from complete sync (${nextMissingCount}/${threshold} checks; ${remainingDays}d grace remaining).`,
        lastVerifiedAt: rec.lastVerifiedAt,
        record: rec,
      });
    }
  }

  return {
    safeToEvaluateMissing: safety.safe,
    blockedReason: safety.reason,
    decisions,
    reactivatedIds,
    restoredIds,
    pendingRemovalIds,
    autoUnpublishIds,
    unverifiedIds,
  };
}

// ==================== SCHEDULER CHECK ====================

export function getIntervalMs(interval: SyncScheduleInterval): number | null {
  switch (interval) {
    case '6h':
      return 6 * 60 * 60 * 1000;
    case '12h':
      return 12 * 60 * 60 * 1000;
    case 'daily':
      return 24 * 60 * 60 * 1000;
    case 'manual':
    default:
      return null;
  }
}

export function shouldRunScheduledSync(
  interval: SyncScheduleInterval,
  lastRunIso: string | undefined,
  nowMs: number = Date.now()
): boolean {
  const intervalMs = getIntervalMs(interval);
  if (intervalMs === null) return false;
  if (!lastRunIso) return true;
  const lastMs = Date.parse(lastRunIso);
  if (Number.isNaN(lastMs)) return true;
  return nowMs - lastMs >= intervalMs;
}

// ==================== LINKEDIN OFFICIAL EXPORT PARSER (CSV & JSON) ====================

export const MAX_LINKEDIN_EXPORT_BYTES = 2 * 1024 * 1024; // 2 MB strict cap

export interface ParsedLinkedinExperiencePreview {
  sourceRecordId: string;
  docId: string;
  organization: string;
  role: string;
  period: string;
  description: string;
  type: CmsExperience['type'];
  location?: string;
  isDuplicate: boolean;
  duplicateMatchId?: string;
  action: 'create' | 'update' | 'skip_duplicate';
}

export interface ParsedLinkedinCertificationPreview {
  sourceRecordId: string;
  docId: string;
  title: string;
  issuer: string;
  date?: string;
  credentialId?: string;
  verificationUrl?: string;
  description: string;
  isDuplicate: boolean;
  duplicateMatchId?: string;
  action: 'create' | 'update' | 'skip_duplicate';
}

export interface LinkedinExportParseResult {
  format: 'csv' | 'json' | 'unknown';
  detectedEntity: 'experiences' | 'certifications' | 'mixed' | 'unknown';
  experiences: ParsedLinkedinExperiencePreview[];
  certifications: ParsedLinkedinCertificationPreview[];
  errors: string[];
  warnings: string[];
  totalRowsScanned: number;
}

/**
 * RFC-4180 compatible CSV parser supporting quoted fields, escaped quotes, and multiline descriptions.
 */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  currentRow.push(currentField.trim());
  if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
  return rows;
}

function getField(row: Record<string, unknown>, candidates: string[]): string {
  const lowered = new Map<string, string>();
  for (const [k, v] of Object.entries(row)) {
    if (v !== null && v !== undefined) {
      lowered.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), String(v).trim());
    }
  }
  for (const cand of candidates) {
    const normalized = cand.toLowerCase().replace(/[^a-z0-9]/g, '');
    const hit = lowered.get(normalized);
    if (hit) return hit;
  }
  return '';
}

function inferExperienceType(role: string): CmsExperience['type'] {
  const lower = role.toLowerCase();
  if (lower.includes('intern')) return 'Internship';
  if (lower.includes('ambassador') || lower.includes('evangelist')) return 'Ambassadorship';
  if (lower.includes('lead') || lower.includes('head') || lower.includes('president') || lower.includes('coordinator')) {
    return 'Leadership';
  }
  if (lower.includes('contract') || lower.includes('freelance')) return 'Contract';
  return 'Full-Time';
}

function normalizeRecordSignature(a: string, b: string): string {
  return `${a.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}::${b.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
}

function buildObjectsFromCsv(csvText: string): Record<string, unknown>[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];
  const headers = rows[0];
  const objects: Record<string, unknown>[] = [];
  for (let i = 1; i < Math.min(rows.length, 501); i++) {
    const row = rows[i];
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) obj[headers[c]] = row[c] ?? '';
    }
    objects.push(obj);
  }
  return objects;
}

export function parseLinkedinExport(params: {
  filename: string;
  content: string;
  existingExperiences: Array<CmsExperience & SyncRecordTracking>;
  existingCertifications: Array<CmsCertification & SyncRecordTracking>;
}): LinkedinExportParseResult {
  const { filename, content, existingExperiences, existingCertifications } = params;
  const errors: string[] = [];
  const warnings: string[] = [];
  const experiences: ParsedLinkedinExperiencePreview[] = [];
  const certifications: ParsedLinkedinCertificationPreview[] = [];

  if (!content || !content.trim()) {
    return {
      format: 'unknown',
      detectedEntity: 'unknown',
      experiences,
      certifications,
      errors: ['Uploaded file is empty.'],
      warnings,
      totalRowsScanned: 0,
    };
  }

  if (content.length > MAX_LINKEDIN_EXPORT_BYTES) {
    return {
      format: 'unknown',
      detectedEntity: 'unknown',
      experiences,
      certifications,
      errors: ['Export exceeds the 2 MB safe size limit.'],
      warnings,
      totalRowsScanned: 0,
    };
  }

  const lowerFile = filename.toLowerCase();
  const isJson = lowerFile.endsWith('.json') || content.trim().startsWith('{') || content.trim().startsWith('[');
  const isCsv = lowerFile.endsWith('.csv') || (!isJson && content.includes(','));

  if (!isJson && !isCsv) {
    return {
      format: 'unknown',
      detectedEntity: 'unknown',
      experiences,
      certifications,
      errors: ['Only official LinkedIn CSV or JSON export files are supported.'],
      warnings,
      totalRowsScanned: 0,
    };
  }

  let expRows: Record<string, unknown>[] = [];
  let certRows: Record<string, unknown>[] = [];

  if (isJson) {
    try {
      const parsed = JSON.parse(content) as unknown;
      if (Array.isArray(parsed)) {
        const objs = parsed.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x)).slice(0, 500);
        if (lowerFile.includes('cert')) {
          certRows = objs;
        } else if (lowerFile.includes('position') || lowerFile.includes('exp')) {
          expRows = objs;
        } else {
          for (const obj of objs) {
            if (getField(obj, ['authority', 'issuer', 'licenseNumber', 'credentialId'])) {
              certRows.push(obj);
            } else if (getField(obj, ['companyName', 'organization', 'company', 'role', 'title'])) {
              expRows.push(obj);
            }
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        const root = parsed as Record<string, unknown>;
        if (Array.isArray(root.positions)) expRows.push(...(root.positions as Record<string, unknown>[]));
        if (Array.isArray(root.experiences)) expRows.push(...(root.experiences as Record<string, unknown>[]));
        if (Array.isArray(root.certifications)) certRows.push(...(root.certifications as Record<string, unknown>[]));
        if (Array.isArray(root.licenses)) certRows.push(...(root.licenses as Record<string, unknown>[]));
      }
    } catch {
      return {
        format: 'json',
        detectedEntity: 'unknown',
        experiences,
        certifications,
        errors: ['Invalid JSON syntax in uploaded LinkedIn export.'],
        warnings,
        totalRowsScanned: 0,
      };
    }
  } else {
    const rows = buildObjectsFromCsv(content);
    if (rows.length === 0) {
      return {
        format: 'csv',
        detectedEntity: 'unknown',
        experiences,
        certifications,
        errors: ['CSV file must contain a header row and at least one data row.'],
        warnings,
        totalRowsScanned: 0,
      };
    }
    const headerStr = Object.keys(rows[0]).join(' ').toLowerCase();
    if (lowerFile.includes('cert') || headerStr.includes('authority') || headerStr.includes('license') || headerStr.includes('issuer')) {
      certRows = rows;
    } else if (lowerFile.includes('position') || lowerFile.includes('exp') || headerStr.includes('company')) {
      expRows = rows;
    } else {
      warnings.push('Could not determine CSV type from headers; attempting field auto-mapping.');
      for (const row of rows) {
        if (getField(row, ['authority', 'issuer', 'licenseNumber', 'credentialId'])) {
          certRows.push(row);
        } else {
          expRows.push(row);
        }
      }
    }
  }

  // Build existing lookup indexes for duplicate prevention
  const expBySourceId = new Map<string, string>();
  const expBySig = new Map<string, string>();
  for (const e of existingExperiences) {
    const tracking = e as CmsExperience & SyncRecordTracking;
    if (tracking.sourceRecordId) expBySourceId.set(tracking.sourceRecordId, e.id);
    expBySig.set(normalizeRecordSignature(e.organization, e.role), e.id);
  }

  const certBySourceId = new Map<string, string>();
  const certBySig = new Map<string, string>();
  for (const c of existingCertifications) {
    const tracking = c as CmsCertification & SyncRecordTracking;
    if (tracking.sourceRecordId) certBySourceId.set(tracking.sourceRecordId, c.id);
    certBySig.set(normalizeRecordSignature(c.issuer, c.title), c.id);
  }

  const seenExpKeys = new Set<string>();
  for (const row of expRows) {
    const organization = getField(row, ['Company Name', 'Organization', 'Company', 'Employer']).slice(0, 160);
    const role = getField(row, ['Title', 'Role', 'Position']).slice(0, 160);
    if (!organization || !role) {
      warnings.push('Skipped experience row missing Company Name or Title.');
      continue;
    }
    const started = getField(row, ['Started On', 'Start Date', 'From']);
    const finished = getField(row, ['Finished On', 'End Date', 'To']);
    const explicitPeriod = getField(row, ['Period', 'Duration']);
    const period = (explicitPeriod || (started ? `${started} - ${finished || 'Present'}` : 'Dates not specified')).slice(0, 100);
    const description = (
      getField(row, ['Description', 'Summary', 'Details']) ||
      `${role} at ${organization} (imported from official LinkedIn data export).`
    ).slice(0, 2000);
    const location = getField(row, ['Location']) || undefined;
    const sourceRecordId = buildLinkedinExperienceSourceId(`${organization}-${role}-${started || period}`);
    if (seenExpKeys.has(sourceRecordId)) continue;
    seenExpKeys.add(sourceRecordId);

    const sigMatch = expBySourceId.get(sourceRecordId) || expBySig.get(normalizeRecordSignature(organization, role));
    experiences.push({
      sourceRecordId,
      docId: sigMatch || sourceIdToDocId(sourceRecordId),
      organization,
      role,
      period,
      description,
      type: inferExperienceType(role),
      location,
      isDuplicate: Boolean(sigMatch),
      duplicateMatchId: sigMatch,
      action: sigMatch ? 'update' : 'create',
    });
  }

  const seenCertKeys = new Set<string>();
  for (const row of certRows) {
    const title = getField(row, ['Name', 'Title', 'Certification', 'Certificate']).slice(0, 200);
    const issuer = getField(row, ['Authority', 'Issuer', 'Organization', 'Provider']).slice(0, 160);
    if (!title || !issuer) {
      warnings.push('Skipped certification row missing Name or Authority/Issuer.');
      continue;
    }
    const started = getField(row, ['Started On', 'Issue Date', 'Date', 'Issued']);
    const credentialId = getField(row, ['License Number', 'Credential ID', 'Id']).slice(0, 160) || undefined;
    const rawUrl = getField(row, ['Url', 'URL', 'Verification Url', 'VerificationUrl', 'Link']);
    const verificationUrl = sanitizeHttpUrl(rawUrl) || undefined;
    const description = (
      getField(row, ['Description', 'Summary']) ||
      `Verified credential issued by ${issuer} (imported from official LinkedIn data export).`
    ).slice(0, 1200);

    const sourceRecordId = buildLinkedinCertificationSourceId(`${issuer}-${title}-${credentialId || started}`);
    if (seenCertKeys.has(sourceRecordId)) continue;
    seenCertKeys.add(sourceRecordId);

    const sigMatch = certBySourceId.get(sourceRecordId) || certBySig.get(normalizeRecordSignature(issuer, title));
    certifications.push({
      sourceRecordId,
      docId: sigMatch || sourceIdToDocId(sourceRecordId),
      title,
      issuer,
      ...(started ? { date: started.slice(0, 60) } : {}),
      ...(credentialId ? { credentialId } : {}),
      ...(verificationUrl ? { verificationUrl } : {}),
      description,
      isDuplicate: Boolean(sigMatch),
      duplicateMatchId: sigMatch,
      action: sigMatch ? 'update' : 'create',
    });
  }

  const detectedEntity: LinkedinExportParseResult['detectedEntity'] =
    experiences.length > 0 && certifications.length > 0
      ? 'mixed'
      : experiences.length > 0
      ? 'experiences'
      : certifications.length > 0
      ? 'certifications'
      : 'unknown';

  if (detectedEntity === 'unknown' && errors.length === 0) {
    errors.push('No valid LinkedIn experience or certification entries found in this file.');
  }

  return {
    format: isJson ? 'json' : 'csv',
    detectedEntity,
    experiences,
    certifications,
    errors,
    warnings: warnings.slice(0, 10),
    totalRowsScanned: expRows.length + certRows.length,
  };
}

// ==================== OWNER NOTIFICATION FACTORY ====================

export function buildSyncNotification(params: {
  source: SyncNotificationItem['source'];
  severity: SyncNotificationItem['severity'];
  category: SyncNotificationItem['category'];
  title: string;
  message: string;
  nowIso?: string;
}): SyncNotificationItem {
  const nowIso = params.nowIso || new Date().toISOString();
  const safeId = `notif_${Date.parse(nowIso) || Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  return {
    id: safeId,
    source: params.source,
    severity: params.severity,
    category: params.category,
    title: params.title.slice(0, 160),
    message: params.message.slice(0, 600),
    read: false,
    createdAt: nowIso,
  };
}

// ==================== FIRESTORE PAYLOAD SANITIZERS & ERROR FORMATTER ====================

const ALLOWED_PROJECT_KEYS = new Set([
  'id', 'title', 'tagline', 'description', 'image', 'logoUrl', 'galleryImages',
  'solution', 'myContribution', 'seoTitle', 'seoDescription',
  'githubUrl', 'liveUrl', 'technologies', 'primaryTechnologies', 'features', 'highlights', 'category',
  'projectTypes', 'dateCompleted', 'timeline', 'caseStudy', 'stackMetrics', 'previewSnippets',
  'status', 'ownership', 'displayOrder', 'featured',
  'githubRepoName', 'githubStars', 'githubForks', 'githubLanguage', 'githubPushedAt', 'githubUnavailable',
  'sourceRecordId', 'syncSource', 'sourceState', 'lastVerifiedAt', 'firstMissingAt',
  'missingCheckCount', 'archivedAt', 'removalReason', 'ownerManagedFields', 'githubSyncedFields',
  'license', 'readmeSummary',
  'isBaseline', 'updatedAt',
]);

const ALLOWED_SITE_CONFIG_KEYS = new Set([
  'name', 'tagline', 'role', 'bio',
  'heroHeadlinePrefix', 'heroFocusLabel', 'heroFocusBadge', 'heroFocusStack', 'heroShowThreeBg', 'heroCtas', 'announcementBanner',
  'aboutDetailed', 'aboutHighlights',
  'location', 'email', 'github', 'linkedin', 'googleSkills', 'socialLinks',
  'contactIntro', 'contactAvailabilityNote',
  'footerDescription', 'footerCopyright', 'footerVisible', 'footerShowSocials', 'footerShowBackToTop',
  'heroImage', 'stats', 'visibleSections', 'seededCollections', 'suppressedIds',
  'seoTitle', 'seoDescription', 'resumeUrl', 'resumeFilename', 'resumeUpdatedAt',
  'resumeSizeBytes', 'resumeVisible', 'resumeAssetId', 'resumeVersions', 'updatedAt',
]);

function isPlainObject(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object') return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively removes object properties whose value is `undefined` (and filters
 * `undefined` elements from arrays) so Firestore setDoc/batch.set never fail with
 * "Unsupported field value: undefined". Leaves null, primitives, Dates, and
 * Firestore FieldValue sentinels untouched.
 */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function stripToAllowedKeys(
  raw: Record<string, unknown>,
  allowed: Set<string>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v !== undefined && allowed.has(k)) {
      out[k] = v;
    }
  }
  return out;
}

function clampStr(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  return val.slice(0, maxLen);
}

function clampStrList(val: unknown, maxItems: number, maxItemLen = 600): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

function toFiniteNonNegInt(val: unknown): number | undefined {
  if (val === null || val === undefined || val === '' || typeof val === 'boolean') return undefined;
  const n = Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(0, Math.floor(n));
}

export function sanitizeGithubRepoForFirestore(
  repo: NormalizedGithubRepo,
  nowIso: string = new Date().toISOString()
): Record<string, unknown> {
  const safeId = toFiniteNonNegInt(repo.id) ?? 0;
  const repoName = (clampStr(repo.repoName, 150)?.trim() || 'repository').slice(0, 150);
  const fullName = (clampStr(repo.fullName, 220)?.trim() || repoName).slice(0, 220);
  const htmlUrl = (clampStr(repo.htmlUrl, 500)?.trim() || 'https://github.com/SHUBHAMBANSAL58').slice(0, 500);
  const lastSyncedAt = (clampStr(repo.lastSyncedAt, 64)?.trim() || nowIso).slice(0, 64);

  const out: Record<string, unknown> = {
    id: safeId,
    repoName,
    fullName,
    description: clampStr(repo.description, 1000) ?? '',
    htmlUrl,
    language: clampStr(repo.language, 80) ?? '',
    topics: clampStrList(repo.topics, 25, 100),
    stars: toFiniteNonNegInt(repo.stars) ?? 0,
    forks: toFiniteNonNegInt(repo.forks) ?? 0,
    featured: Boolean(repo.featured),
    hidden: Boolean(repo.hidden),
    unavailable: Boolean(repo.unavailable),
    isLinkedToProject: Boolean(repo.isLinkedToProject),
    lastSyncedAt,
  };

  const optionalStrings: Array<[keyof NormalizedGithubRepo, number]> = [
    ['homepageUrl', 500],
    ['pushedAt', 64],
    ['updatedAt', 64],
    ['createdAt', 64],
    ['linkedProjectId', 128],
    ['visibility', 30],
    ['license', 60],
    ['readmeSummary', 600],
    ['sourceRecordId', 160],
    ['sourceState', 40],
  ];
  for (const [key, maxLen] of optionalStrings) {
    const val = repo[key];
    if (typeof val === 'string' && val.length > 0) {
      out[key] = val.slice(0, maxLen);
    }
  }
  if (repo.archived !== undefined) out.archived = Boolean(repo.archived);
  if (repo.fork !== undefined) out.fork = Boolean(repo.fork);

  return stripUndefinedDeep(out);
}

export function sanitizeProjectForFirestore(
  proj: CmsProject,
  safeId: string,
  nowIso: string = new Date().toISOString()
): Record<string, unknown> {
  const base = stripToAllowedKeys(
    { ...proj, id: safeId, updatedAt: nowIso } as unknown as Record<string, unknown>,
    ALLOWED_PROJECT_KEYS
  );
  const status = ['draft', 'published', 'hidden', 'archived'].includes(String(proj.status))
    ? proj.status
    : 'draft';
  const ownership = ['manual', 'github_synced', 'hybrid'].includes(String(proj.ownership))
    ? proj.ownership
    : 'github_synced';

  const result: Record<string, unknown> = {
    ...base,
    id: safeId.slice(0, 128),
    title: (clampStr(proj.title, 160)?.trim() || safeId).slice(0, 160),
    tagline: (clampStr(proj.tagline, 240)?.trim() || 'Synced repository').slice(0, 240),
    description: (clampStr(proj.description, 4000)?.trim() || 'Repository synced from GitHub.').slice(0, 4000),
    githubUrl: (clampStr(proj.githubUrl, 500)?.trim() || 'https://github.com/SHUBHAMBANSAL58').slice(0, 500),
    category: (clampStr(proj.category, 60)?.trim() || 'Full Stack').slice(0, 60),
    status,
    ownership,
    displayOrder: Number.isFinite(Number(proj.displayOrder)) ? Number(proj.displayOrder) : 99,
    featured: Boolean(proj.featured),
    updatedAt: nowIso.slice(0, 64),
  };

  const optionalStrings: Array<[string, number]> = [
    ['image', 1000],
    ['logoUrl', 1000],
    ['liveUrl', 500],
    ['solution', 2500],
    ['myContribution', 2500],
    ['seoTitle', 200],
    ['seoDescription', 500],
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
  ];
  for (const [key, maxLen] of optionalStrings) {
    if (key in result) {
      const val = clampStr(result[key], maxLen);
      if (val === undefined) delete result[key];
      else result[key] = val;
    }
  }

  for (const numKey of ['githubStars', 'githubForks', 'missingCheckCount']) {
    if (numKey in result) {
      const n = Number(result[numKey]);
      if (result[numKey] === null || typeof result[numKey] === 'boolean' || !Number.isFinite(n)) {
        delete result[numKey];
      } else {
        result[numKey] = n;
      }
    }
  }

  for (const boolKey of ['githubUnavailable', 'isBaseline']) {
    if (boolKey in result) {
      if (typeof result[boolKey] !== 'boolean') delete result[boolKey];
    }
  }

  if ('caseStudy' in result && !isPlainObject(result.caseStudy)) delete result.caseStudy;
  if ('stackMetrics' in result && !isPlainObject(result.stackMetrics)) delete result.stackMetrics;

  if (result.galleryImages !== undefined) result.galleryImages = clampStrList(result.galleryImages, 15);
  if (result.technologies !== undefined) result.technologies = clampStrList(result.technologies, 30, 80);
  if (result.primaryTechnologies !== undefined) result.primaryTechnologies = clampStrList(result.primaryTechnologies, 10, 80);
  if (result.features !== undefined) result.features = clampStrList(result.features, 20);
  if (result.highlights !== undefined) result.highlights = clampStrList(result.highlights, 15);
  if (result.projectTypes !== undefined) result.projectTypes = clampStrList(result.projectTypes, 5, 60);
  if (result.ownerManagedFields !== undefined) result.ownerManagedFields = clampStrList(result.ownerManagedFields, 30, 80);
  if (result.githubSyncedFields !== undefined) result.githubSyncedFields = clampStrList(result.githubSyncedFields, 30, 80);
  if (Array.isArray(result.previewSnippets)) result.previewSnippets = result.previewSnippets.slice(0, 10);
  else if ('previewSnippets' in result) delete result.previewSnippets;

  if (
    result.syncSource !== undefined &&
    !['github', 'linkedin_oauth', 'linkedin_export', 'manual'].includes(String(result.syncSource))
  ) {
    result.syncSource = 'github';
  }
  return stripUndefinedDeep(result);
}

export function sanitizeSyncLogForFirestore(
  log: GithubSyncLogEntry,
  safeId: string,
  nowIso: string = new Date().toISOString()
): Record<string, unknown> {
  const status = ['success', 'not_modified', 'rate_limited', 'error', 'partial'].includes(String(log.status))
    ? log.status
    : 'success';
  const source = ['github', 'linkedin', 'system'].includes(String(log.source || 'github'))
    ? (log.source || 'github')
    : 'github';

  const out: Record<string, unknown> = {
    id: safeId.slice(0, 128),
    source,
    triggeredBy: (clampStr(log.triggeredBy, 160)?.trim() || 'owner-admin').slice(0, 160),
    status,
    totalRepos: toFiniteNonNegInt(log.totalRepos) ?? 0,
    newRepos: clampStrList(log.newRepos, 100, 160),
    updatedRepos: clampStrList(log.updatedRepos, 100, 160),
    unavailableRepos: clampStrList(log.unavailableRepos, 100, 160),
    message: (clampStr(log.message, 500)?.trim() || 'Synchronization completed.').slice(0, 500),
    syncedAt: (clampStr(log.syncedAt, 64)?.trim() || nowIso).slice(0, 64),
  };

  // Validate optional numeric/boolean fields strictly; omit null/invalid values so rules pass under both nullable and strict checks.
  const pagesFetched = toFiniteNonNegInt(log.pagesFetched);
  if (pagesFetched !== undefined) out.pagesFetched = pagesFetched;

  if (typeof log.isComplete === 'boolean') out.isComplete = log.isComplete;

  if (typeof log.incompleteReason === 'string' && log.incompleteReason.length > 0) {
    out.incompleteReason = log.incompleteReason.slice(0, 500);
  }

  for (const countKey of ['importedCount', 'archivedCount', 'rejectedCount', 'durationMs'] as const) {
    const n = toFiniteNonNegInt(log[countKey]);
    if (n !== undefined) out[countKey] = n;
  }

  const rlRemaining = toFiniteNonNegInt(log.rateLimitRemaining);
  if (rlRemaining !== undefined) out.rateLimitRemaining = rlRemaining;

  const rlLimit = toFiniteNonNegInt(log.rateLimitLimit);
  if (rlLimit !== undefined) out.rateLimitLimit = rlLimit;

  if (typeof log.rateLimitReset === 'string' && log.rateLimitReset.length > 0) {
    out.rateLimitReset = log.rateLimitReset.slice(0, 64);
  }

  if (typeof log.etag === 'string' && log.etag.length > 0) {
    out.etag = log.etag.slice(0, 200);
  }

  return stripUndefinedDeep(out);
}

export function sanitizeSyncNotificationForFirestore(
  notif: SyncNotificationItem,
  safeId: string,
  nowIso: string = new Date().toISOString()
): Record<string, unknown> {
  return stripUndefinedDeep({
    id: (clampStr(safeId, 128)?.trim() || `notif_${Date.now()}`).slice(0, 128),
    source: ['github', 'linkedin', 'system'].includes(notif.source) ? notif.source : 'system',
    severity: ['info', 'warning', 'error'].includes(notif.severity) ? notif.severity : 'info',
    category: (clampStr(notif.category, 60)?.trim() || 'sync').slice(0, 60),
    title: (clampStr(notif.title, 160)?.trim() || 'Sync Update').slice(0, 160),
    message: (clampStr(notif.message, 600)?.trim() || 'Synchronization status updated.').slice(0, 600),
    read: Boolean(notif.read),
    createdAt: (clampStr(notif.createdAt, 64)?.trim() || nowIso).slice(0, 64),
  });
}

export function sanitizeSiteConfigForFirestore(
  config: PortfolioSiteConfig,
  nowIso: string = new Date().toISOString()
): Record<string, unknown> {
  const base = stripToAllowedKeys(
    { ...config, updatedAt: nowIso } as unknown as Record<string, unknown>,
    ALLOWED_SITE_CONFIG_KEYS
  );

  const requiredStrings: Array<[string, number, string]> = [
    ['name', 120, 'Shubham Bansal'],
    ['tagline', 200, 'Full Stack Developer'],
    ['role', 180, 'Developer'],
    ['bio', 1500, 'Software engineering portfolio.'],
    ['location', 160, 'India'],
    ['email', 255, 'bansalshubham182@gmail.com'],
    ['github', 500, 'https://github.com/SHUBHAMBANSAL58'],
    ['linkedin', 500, 'https://www.linkedin.com'],
  ];
  for (const [key, maxLen, fallback] of requiredStrings) {
    const val = clampStr(base[key], maxLen);
    base[key] = val && val.trim().length > 0 ? val : fallback.slice(0, maxLen);
  }
  if ((base.email as string).length < 3) {
    base.email = 'bansalshubham182@gmail.com';
  }

  if (!isPlainObject(base.visibleSections)) {
    base.visibleSections = {};
  }
  for (const mapKey of ['announcementBanner', 'suppressedIds']) {
    if (mapKey in base && !isPlainObject(base[mapKey])) {
      delete base[mapKey];
    }
  }
  for (const boolKey of [
    'heroShowThreeBg',
    'footerVisible',
    'footerShowSocials',
    'footerShowBackToTop',
    'resumeVisible',
  ]) {
    if (boolKey in base && typeof base[boolKey] !== 'boolean') {
      delete base[boolKey];
    }
  }

  const optionalStrings: Array<[string, number]> = [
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
  for (const [key, maxLen] of optionalStrings) {
    if (key in base) {
      const val = clampStr(base[key], maxLen);
      if (val === undefined) delete base[key];
      else base[key] = val;
    }
  }
  if ('resumeSizeBytes' in base) {
    const n = Number(base.resumeSizeBytes);
    if (base.resumeSizeBytes === null || !Number.isFinite(n)) delete base.resumeSizeBytes;
    else base.resumeSizeBytes = n;
  }

  for (const [listKey, maxItems] of [
    ['heroFocusStack', 12],
    ['aboutDetailed', 15],
    ['aboutHighlights', 15],
  ] as Array<[string, number]>) {
    if (listKey in base) {
      base[listKey] = clampStrList(base[listKey], maxItems, 600);
    }
  }
  for (const [listKey, maxItems] of [
    ['heroCtas', 8],
    ['socialLinks', 20],
    ['stats', 8],
    ['resumeVersions', 20],
  ] as Array<[string, number]>) {
    if (listKey in base) {
      if (Array.isArray(base[listKey])) {
        base[listKey] = (base[listKey] as unknown[]).slice(0, maxItems);
      } else {
        delete base[listKey];
      }
    }
  }
  if ('seededCollections' in base) {
    if (Array.isArray(base.seededCollections)) {
      base.seededCollections = Array.from(
        new Set(
          (base.seededCollections as unknown[])
            .filter((x): x is string => typeof x === 'string')
            .map((x) => x.slice(0, 600))
        )
      ).slice(0, 25);
    } else {
      delete base.seededCollections;
    }
  }
  return stripUndefinedDeep(base);
}

/**
 * Turns raw structured FirestoreErrorInfo JSON strings into concise, readable owner messages
 * while leaving normal errors untouched.
 */
export function formatAdminSyncError(error: unknown, fallback = 'Operation failed.'): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (!raw) return fallback;

  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string | null;
        authInfo?: { email?: string | null; emailVerified?: boolean | null };
      };
      if (parsed && typeof parsed.error === 'string') {
        const lower = parsed.error.toLowerCase();
        const op = parsed.operationType ? `${parsed.operationType}` : 'access';
        const target = parsed.path ? ` (${parsed.path})` : '';
        if (lower.includes('insufficient permissions') || lower.includes('permission')) {
          const emailNote = parsed.authInfo?.email
            ? ` Signed in as ${parsed.authInfo.email}${parsed.authInfo.emailVerified === false ? ' (email unverified)' : ''}.`
            : '';
          return `Firestore denied ${op} permission${target}.${emailNote} Please verify the latest Firestore security rules are deployed and refresh.`;
        }
        return `${parsed.error}${target}`;
      }
    } catch {
      // Fall through to plain message
    }
  }

  return raw.slice(0, 420);
}

