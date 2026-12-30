import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Github,
  Linkedin,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Upload,
  RotateCcw,
  Bell,
  History,
  Settings2,
  Download,
  ExternalLink,
  Unlink,
  Link2,
  Check,
  Trash2,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import { buildProjectFromGithubRepo, type GithubSyncResult } from '../../lib/githubSync';
import {
  fetchIntegrationSyncConfig,
  saveIntegrationSyncConfig,
  fetchSyncNotifications,
  markSyncNotificationRead,
  deleteSyncNotification,
  persistReconciledSyncBatch,
  commitLinkedinExportRecords,
  softDeleteToRecycleBin,
  restoreFromRecycleBin,
  upsertCmsDoc,
  PERMANENTLY_REMOVED_PROJECT_IDS,
  type AdminCmsDataset,
} from '../../services/portfolioCms';
import {
  DEFAULT_INTEGRATION_SYNC_CONFIG,
  buildGithubSourceRecordId,
  buildSyncNotification,
  evaluateGithubRepoEligibility,
  formatAdminSyncError,
  mergeGithubRepoIntoProject,
  reconcileSourceRecords,
  shouldRunScheduledSync,
  type IntegrationSyncConfig,
  type LinkedinExportParseResult,
  type SyncNotificationItem,
  type SyncScheduleInterval,
} from '../../utils/syncEngine';
import { buildReconciliationReport } from '../../utils/reconciliationReport';
import { SKILL_CATEGORIES } from '../../data/portfolioData';
import type { CmsCertification, CmsExperience, CmsProject, NormalizedGithubRepo } from '../../types/cms';

interface AdminIntegrationsPageProps {
  dataset: AdminCmsDataset;
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onOpenSectionTab?: (tab: 'projects' | 'experience' | 'certifications' | 'linkedin' | 'recycle_bin') => void;
}

interface EnvDefaultsResponse {
  githubTokenConfigured: boolean;
  linkedinClientConfigured: boolean;
  linkedinTokenConfigured: boolean;
  autoImportGithubProjects: boolean;
  autoPublishGithubProjects: boolean;
  autoUnpublishUnmatchedSourceRecords: boolean;
  scheduleInterval: SyncScheduleInterval;
  freeTierNote: string;
}

interface LinkedinStatusResponse {
  mode: 'oauth_connected' | 'env_token_configured' | 'oauth_ready_not_connected' | 'export_and_manual_only';
  connected: boolean;
  oauthAppConfigured: boolean;
  envTokenConfigured: boolean;
  callbackUrl: string;
  profileUrl: string;
  scrapingDisabled: boolean;
  tokenSource: string;
  connectedAt: string | null;
  expiresAt: string | null;
  profile: { sub: string; name?: string; email?: string } | null;
  grantedScopes: string[];
  permissions: {
    basicProfile: { granted: boolean; label: string; note: string };
    email: { granted: boolean; label: string; note: string };
    experienceApi: { granted: boolean; label: string; note: string };
    certificationsApi: { granted: boolean; label: string; note: string };
  };
  alternatives: {
    officialApi: string;
    accountDataExport: string;
    manualSourceLinking: string;
  };
  explanation: string;
}

async function getAdminHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export const AdminIntegrationsPage: React.FC<AdminIntegrationsPageProps> = ({
  dataset,
  onReload,
  onNotify,
  onOpenSectionTab,
}) => {
  const [config, setConfig] = useState<IntegrationSyncConfig>(DEFAULT_INTEGRATION_SYNC_CONFIG);
  const [envDefaults, setEnvDefaults] = useState<EnvDefaultsResponse | null>(null);
  const [linkedinStatus, setLinkedinStatus] = useState<LinkedinStatusResponse | null>(null);
  const [notifications, setNotifications] = useState<SyncNotificationItem[]>([]);
  const [ghDiag, setGhDiag] = useState<{
    usingToken: boolean;
    lastSyncedAt: string | null;
    lastStatus: string;
    pagesFetched: number;
    isComplete: boolean;
    incompleteReason: string | null;
    rateLimitRemaining: number | null;
    rateLimitLimit: number | null;
    rateLimitReset: string | null;
  } | null>(null);

  const [savingConfig, setSavingConfig] = useState(false);
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [syncingLinkedin, setSyncingLinkedin] = useState(false);
  const [connectingLinkedin, setConnectingLinkedin] = useState(false);
  const [lastSyncBanner, setLastSyncBanner] = useState<string | null>(null);
  const [lastSyncIsError, setLastSyncIsError] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [excludedInput, setExcludedInput] = useState('');
  const [featuredInput, setFeaturedInput] = useState('');

  // LinkedIn CSV/JSON Export Import state
  const [importPreview, setImportPreview] = useState<LinkedinExportParseResult | null>(null);
  const [importFileName, setImportFileName] = useState('');
  const [uploadingExport, setUploadingExport] = useState(false);
  const [committingExport, setCommittingExport] = useState(false);
  const [selectedExpIds, setSelectedExpIds] = useState<Set<string>>(new Set());
  const [selectedCertIds, setSelectedCertIds] = useState<Set<string>>(new Set());
  const [historyFilter, setHistoryFilter] = useState<'all' | 'github' | 'linkedin'>('all');

  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);
  const autoCheckedRef = useRef(false);
  const syncInFlightRef = useRef(false);

  const loadAllStatus = useCallback(async () => {
    const [cfg, notifs, headers] = await Promise.all([
      fetchIntegrationSyncConfig(),
      fetchSyncNotifications(),
      getAdminHeaders(),
    ]);
    setConfig(cfg);
    setTopicInput((cfg.topicAllowlist || []).join(', '));
    setExcludedInput((cfg.excludedRepos || []).join(', '));
    setFeaturedInput((cfg.featuredRepos || []).join(', '));
    setNotifications(notifs);

    const [envRes, diagRes, liRes] = await Promise.allSettled([
      fetch('/api/admin/integrations/env-defaults', { headers }),
      fetch('/api/admin/github/diagnostics', { headers }),
      fetch('/api/admin/linkedin/status', { headers, credentials: 'include' }),
    ]);

    if (envRes.status === 'fulfilled' && envRes.value.ok) {
      setEnvDefaults((await envRes.value.json()) as EnvDefaultsResponse);
    }
    if (diagRes.status === 'fulfilled' && diagRes.value.ok) {
      setGhDiag(await diagRes.value.json());
    }
    if (liRes.status === 'fulfilled' && liRes.value.ok) {
      setLinkedinStatus((await liRes.value.json()) as LinkedinStatusResponse);
    }
  }, []);

  useEffect(() => {
    void loadAllStatus();
  }, [loadAllStatus]);

  // Listen for same-origin LinkedIn OAuth popup message
  useEffect(() => {
    const handleMsg = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        if (pollRef.current !== null) window.clearInterval(pollRef.current);
        popupRef.current = null;
        setConnectingLinkedin(false);
        onNotify('success', 'LinkedIn OAuth connected. Inspecting granted permissions...');
        void loadAllStatus();
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        if (pollRef.current !== null) window.clearInterval(pollRef.current);
        popupRef.current = null;
        setConnectingLinkedin(false);
        onNotify('error', event.data?.error || 'LinkedIn OAuth authorization failed.');
      }
    };
    window.addEventListener('message', handleMsg);
    return () => {
      window.removeEventListener('message', handleMsg);
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
    };
  }, [loadAllStatus, onNotify]);

  // Full GitHub discovery + ownership-aware merge + safe reconciliation + Recycle Bin cleanup
  const runFullGithubReconciliation = useCallback(
    async (opts?: { forceImportAll?: boolean; silentIfAuto?: boolean }) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      setSyncingGithub(true);
      setLastSyncBanner(null);
      try {
        const headers = await getAdminHeaders();
        const res = await fetch('/api/admin/github/sync', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            username: config.githubUsername || 'SHUBHAMBANSAL58',
            fetchReadmes: config.fetchReadmeMetadata,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(errBody.error || `GitHub sync HTTP ${res.status}`);
        }
        const syncRes = (await res.json()) as GithubSyncResult;
        const nowIso = new Date().toISOString();

        const effectiveRepos: NormalizedGithubRepo[] = Array.isArray(syncRes.repos) ? syncRes.repos : [];
        const seenSourceIds = new Set<string>(
          effectiveRepos.map((r) => r.sourceRecordId || buildGithubSourceRecordId(r.id))
        );

        const existingBySourceId = new Map<string, CmsProject>();
        const existingByRepoName = new Map<string, CmsProject>();
        for (const p of dataset.projects) {
          if (p.sourceRecordId) existingBySourceId.set(p.sourceRecordId, p);
          if (p.githubRepoName) existingByRepoName.set(p.githubRepoName.toLowerCase(), p);
        }

        const projectUpserts: CmsProject[] = [];
        const newNotifications: SyncNotificationItem[] = [];
        let importedCount = 0;
        let updatedCount = 0;
        let rejectedCount = 0;

        // 1. Discover & upsert eligible repositories
        const shouldImport = Boolean(opts?.forceImportAll || config.autoImportGithubProjects);
        const featuredSet = new Set(
          (config.featuredRepos || []).map((n) => n.trim().toLowerCase()).filter(Boolean)
        );

        const suppressedProjectIds = new Set([
          ...(Array.isArray(dataset.siteConfig.suppressedIds?.projects)
            ? dataset.siteConfig.suppressedIds.projects
            : []),
          ...PERMANENTLY_REMOVED_PROJECT_IDS,
        ]);
        const recycledProjectIds = new Set(
          dataset.recycleBin
            .filter((b) => b.originalCollection === 'cmsProjects' || b.collectionKey === 'projects')
            .map((b) => b.originalId)
        );
        const isSuppressedRepo = (repoName: string) => {
          const slugId = `gh_${repoName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80)}`;
          const lower = repoName.toLowerCase();
          return (
            suppressedProjectIds.has(slugId) ||
            suppressedProjectIds.has(lower) ||
            recycledProjectIds.has(slugId) ||
            recycledProjectIds.has(lower)
          );
        };

        if (syncRes.status === 'success' || syncRes.status === 'partial' || syncRes.status === 'not_modified') {
          let nextOrder = dataset.projects.reduce((max, p) => Math.max(max, p.displayOrder || 0), 0) + 1;

          for (const repo of effectiveRepos) {
            const sourceId = repo.sourceRecordId || buildGithubSourceRecordId(repo.id);
            const matched =
              existingBySourceId.get(sourceId) ||
              existingByRepoName.get(repo.repoName.toLowerCase());

            if (matched) {
              // Never overwrite owner-hidden or suppressed projects during automated sync
              const isOwnerHidden =
                matched.status === 'hidden' ||
                suppressedProjectIds.has(matched.id) ||
                recycledProjectIds.has(matched.id);
              if (matched.ownership !== 'manual' && !isOwnerHidden) {
                const merged = mergeGithubRepoIntoProject(matched, repo, nowIso);
                projectUpserts.push(merged);
                updatedCount++;
              }
              repo.isLinkedToProject = true;
              repo.linkedProjectId = matched.id;
              continue;
            }

            if (isSuppressedRepo(repo.repoName)) {
              rejectedCount++;
              continue;
            }

            const elig = evaluateGithubRepoEligibility(repo, config);
            if (!elig.eligible) {
              rejectedCount++;
              continue;
            }

            if (shouldImport) {
              const draft = buildProjectFromGithubRepo(repo, nextOrder++, nowIso);
              draft.status = config.autoPublishGithubProjects ? 'published' : 'draft';
              draft.ownership = 'github_synced';
              draft.sourceRecordId = sourceId;
              draft.syncSource = 'github';
              draft.sourceState = 'IMPORTED';
              draft.featured = featuredSet.has(repo.repoName.toLowerCase());
              projectUpserts.push(draft);
              repo.isLinkedToProject = true;
              repo.linkedProjectId = draft.id;
              importedCount++;
            }
          }
        }

        // 2. Safe Deletion & Grace-Period Reconciliation
        const recon = reconcileSourceRecords({
          existingRecords: dataset.projects.map((p) => ({ ...p })),
          seenSourceIds,
          fetchMeta: {
            source: 'github',
            isComplete: Boolean(syncRes.isComplete),
            apiStatus:
              syncRes.status === 'success'
                ? 'success'
                : syncRes.status === 'not_modified'
                ? 'not_modified'
                : syncRes.status === 'rate_limited'
                ? 'rate_limited'
                : syncRes.status === 'partial'
                ? 'incomplete_pagination'
                : 'error',
            pagesFetched: syncRes.pagesFetched || 0,
            totalFetched: effectiveRepos.length,
            incompleteReason: syncRes.incompleteReason,
            fetchedAt: nowIso,
          },
          config,
          managedSourceFilter: (p) =>
            (p.ownership === 'github_synced' || p.syncSource === 'github') &&
            p.status !== 'hidden' &&
            !suppressedProjectIds.has(p.id),
          nowIso,
        });

        let archivedCount = 0;
        for (const dec of recon.decisions) {
          if (dec.action === 'keep') continue;
          const base = projectUpserts.find((p) => p.id === dec.id) || dec.record;
          if (dec.action === 'auto_unpublish') {
            const archivedProj: CmsProject = {
              ...base,
              status: 'archived',
              sourceState: 'UNPUBLISHED',
              missingCheckCount: dec.missingCheckCount,
              firstMissingAt: dec.firstMissingAt,
              archivedAt: dec.archivedAt,
              removalReason: dec.removalReason,
              githubUnavailable: true,
              updatedAt: nowIso,
            };
            // Save into recoverable Recycle Bin as well as updating archive status
            await softDeleteToRecycleBin({
              colName: 'cmsProjects',
              docId: archivedProj.id,
              collectionKey: 'projects',
              title: archivedProj.title,
              summary: archivedProj.removalReason || 'Auto-unpublished by Autonomous Sync Engine.',
              payload: archivedProj as unknown as Record<string, unknown>,
              currentConfig: dataset.siteConfig,
            });
            archivedCount++;
          } else {
            const idx = projectUpserts.findIndex((p) => p.id === dec.id);
            const canAutoRestore =
              dec.action === 'restored' &&
              base.status === 'archived' &&
              base.sourceState === 'UNPUBLISHED' &&
              !suppressedProjectIds.has(base.id) &&
              !recycledProjectIds.has(base.id);
            const updatedRec: CmsProject = {
              ...base,
              sourceState: dec.nextState,
              missingCheckCount: dec.missingCheckCount,
              firstMissingAt: dec.firstMissingAt,
              removalReason: dec.removalReason,
              lastVerifiedAt: dec.lastVerifiedAt,
              ...(canAutoRestore
                ? { status: config.autoPublishGithubProjects ? 'published' : 'draft' }
                : {}),
              updatedAt: nowIso,
            };
            if (idx >= 0) projectUpserts[idx] = updatedRec;
            else projectUpserts.push(updatedRec);
          }
        }

        // 3. Build honest Owner Notifications
        if (importedCount > 0) {
          newNotifications.push(
            buildSyncNotification({
              source: 'github',
              severity: 'info',
              category: 'new_records',
              title: `Imported ${importedCount} new GitHub repositor${importedCount === 1 ? 'y' : 'ies'}`,
              message: config.autoPublishGithubProjects
                ? 'Eligible repositories were auto-published to your live portfolio.'
                : 'New repositories were saved as Drafts awaiting your review before publishing.',
              nowIso,
            })
          );
        }
        if (recon.pendingRemovalIds.length > 0) {
          newNotifications.push(
            buildSyncNotification({
              source: 'github',
              severity: 'warning',
              category: 'pending_removal',
              title: `${recon.pendingRemovalIds.length} GitHub project(s) pending removal check`,
              message: `Complete sync verified these records are missing from GitHub. Waiting for ${config.missingChecksThreshold} checks and ${config.gracePeriodDays}-day grace period.`,
              nowIso,
            })
          );
        }
        if (archivedCount > 0) {
          newNotifications.push(
            buildSyncNotification({
              source: 'github',
              severity: 'warning',
              category: 'auto_archived',
              title: `Auto-unpublished ${archivedCount} missing GitHub project(s)`,
              message: 'Moved safely to the Recycle Bin where you can restore them anytime.',
              nowIso,
            })
          );
        }
        if (syncRes.status === 'rate_limited') {
          newNotifications.push(
            buildSyncNotification({
              source: 'github',
              severity: 'warning',
              category: 'rate_limit',
              title: 'GitHub API rate limit reached',
              message: 'Cached repository data was preserved. No records were flagged missing.',
              nowIso,
            })
          );
        } else if (syncRes.status === 'error' || syncRes.status === 'partial') {
          newNotifications.push(
            buildSyncNotification({
              source: 'github',
              severity: 'error',
              category: 'sync_failed',
              title: syncRes.status === 'partial' ? 'Partial GitHub sync completed' : 'GitHub sync failed',
              message: syncRes.incompleteReason || syncRes.message,
              nowIso,
            })
          );
        }

        const logEntry = syncRes.logEntry
          ? {
              ...syncRes.logEntry,
              importedCount,
              archivedCount,
              rejectedCount,
              message: `${syncRes.logEntry.message} · Imported: ${importedCount}, Updated: ${updatedCount}, Pending: ${recon.pendingRemovalIds.length}, Archived: ${archivedCount}, Filtered out: ${rejectedCount}.`.slice(
                0,
                500
              ),
            }
          : undefined;

        await persistReconciledSyncBatch({
          repos: effectiveRepos,
          logEntry,
          projectUpserts,
          notifications: newNotifications,
          currentConfig: dataset.siteConfig,
        });

        await saveIntegrationSyncConfig({ ...config, lastGithubAutoCheckAt: nowIso });
        const summaryMsg =
          logEntry?.message ||
          `GitHub sync finished (${effectiveRepos.length} public repos, ${importedCount} imported, ${updatedCount} updated, ${archivedCount} archived).`;
        setLastSyncIsError(syncRes.status === 'error');
        setLastSyncBanner(summaryMsg);
        if (!opts?.silentIfAuto) {
          onNotify(syncRes.status === 'error' ? 'error' : 'success', summaryMsg);
        }
        await Promise.all([onReload(), loadAllStatus()]);
      } catch (err) {
        const msg = formatAdminSyncError(err, 'GitHub sync failed.');
        setLastSyncIsError(true);
        setLastSyncBanner(msg);
        onNotify('error', msg);
      } finally {
        syncInFlightRef.current = false;
        setSyncingGithub(false);
      }
    },
    [config, dataset.projects, dataset.siteConfig, loadAllStatus, onNotify, onReload]
  );

  // Free-tier automatic sync check when owner opens Integrations Hub (honors configured interval)
  useEffect(() => {
    if (autoCheckedRef.current) return;
    if (!config.updatedAt) return;
    autoCheckedRef.current = true;
    if (shouldRunScheduledSync(config.scheduleInterval, config.lastGithubAutoCheckAt)) {
      void runFullGithubReconciliation({ silentIfAuto: true });
    }
  }, [config.lastGithubAutoCheckAt, config.scheduleInterval, config.updatedAt, runFullGithubReconciliation]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const next: IntegrationSyncConfig = {
        ...config,
        topicAllowlist: topicInput.split(',').map((s) => s.trim()).filter(Boolean),
        excludedRepos: excludedInput.split(',').map((s) => s.trim()).filter(Boolean),
        featuredRepos: featuredInput.split(',').map((s) => s.trim()).filter(Boolean),
      };
      await saveIntegrationSyncConfig(next);
      setConfig(next);
      onNotify('success', 'Saved Autonomous Sync policy configuration.');
    } catch (err) {
      onNotify('error', formatAdminSyncError(err, 'Failed to save sync configuration.'));
    } finally {
      setSavingConfig(false);
    }
  };

  const handleConnectLinkedinOAuth = async () => {
    setConnectingLinkedin(true);
    try {
      const headers = await getAdminHeaders();
      const res = await fetch('/api/admin/linkedin/oauth/url', { headers, credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'LinkedIn OAuth credentials are not configured on the server.');
      }
      const popup = window.open(data.url, 'linkedin_oauth_popup', 'width=600,height=720');
      if (!popup) {
        setConnectingLinkedin(false);
        onNotify('error', 'Popup blocked. Please allow popups to connect LinkedIn OAuth.');
        return;
      }
      popupRef.current = popup;
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
      pollRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        if (pollRef.current !== null) window.clearInterval(pollRef.current);
        popupRef.current = null;
        setConnectingLinkedin(false);
        void loadAllStatus();
      }, 600);
    } catch (err) {
      setConnectingLinkedin(false);
      onNotify('error', err instanceof Error ? err.message : 'LinkedIn OAuth error.');
    }
  };

  const handleDisconnectLinkedin = async () => {
    try {
      const headers = await getAdminHeaders();
      const res = await fetch('/api/admin/linkedin/disconnect', {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Disconnect request failed.');
      onNotify('success', 'Disconnected LinkedIn OAuth session.');
      await loadAllStatus();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to disconnect LinkedIn.');
    }
  };

  const handleSyncLinkedin = async () => {
    setSyncingLinkedin(true);
    try {
      const headers = await getAdminHeaders();
      const res = await fetch('/api/admin/linkedin/sync', {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      const data = await res.json();
      await saveIntegrationSyncConfig({ ...config, lastLinkedinCheckAt: new Date().toISOString() });
      onNotify(data.ok ? 'success' : 'error', data.message || 'LinkedIn check complete.');
      await loadAllStatus();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'LinkedIn sync check failed.');
    } finally {
      setSyncingLinkedin(false);
    }
  };

  const handleLinkedinFileUpload = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      onNotify('error', 'LinkedIn export file exceeds 2 MB limit.');
      return;
    }
    setUploadingExport(true);
    setImportFileName(file.name);
    try {
      const content = await file.text();
      const headers = await getAdminHeaders();
      const res = await fetch('/api/admin/linkedin/import/preview', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          filename: file.name,
          content,
          existingExperiences: dataset.experiences,
          existingCertifications: dataset.certifications,
        }),
      });
      const preview = (await res.json()) as LinkedinExportParseResult;
      if (!res.ok) {
        throw new Error((preview as unknown as { error?: string }).error || 'Failed to parse LinkedIn export.');
      }
      setImportPreview(preview);
      setSelectedExpIds(new Set(preview.experiences.map((e) => e.docId)));
      setSelectedCertIds(new Set(preview.certifications.map((c) => c.docId)));
      if (preview.errors.length > 0) {
        onNotify('error', preview.errors[0]);
      } else {
        onNotify(
          'success',
          `Parsed ${preview.experiences.length} experience(s) and ${preview.certifications.length} certification(s) from ${file.name}. Review before importing.`
        );
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to parse LinkedIn file.');
    } finally {
      setUploadingExport(false);
    }
  };

  const handleCommitLinkedinImport = async () => {
    if (!importPreview) return;
    setCommittingExport(true);
    try {
      const nowIso = new Date().toISOString();
      const maxExpOrder = dataset.experiences.reduce((m, e) => Math.max(m, e.displayOrder || 0), 0);
      const maxCertOrder = dataset.certifications.reduce((m, c) => Math.max(m, c.displayOrder || 0), 0);

      const expsToWrite: CmsExperience[] = importPreview.experiences
        .filter((e) => selectedExpIds.has(e.docId))
        .map((e, idx) => {
          const existing = dataset.experiences.find((x) => x.id === e.docId);
          return {
            ...(existing || {}),
            id: e.docId,
            organization: e.organization,
            role: e.role,
            period: e.period,
            type: e.type,
            description: existing?.description && e.isDuplicate ? existing.description : e.description,
            responsibilities: existing?.responsibilities || [],
            technologies: existing?.technologies || [],
            verifiedStatus: 'LinkedIn Export Import',
            displayOrder: existing?.displayOrder ?? maxExpOrder + idx + 1,
            status: existing?.status || 'draft',
            sourceRecordId: e.sourceRecordId,
            syncSource: 'linkedin_export',
            sourceState: 'IMPORTED',
            lastVerifiedAt: nowIso,
            missingCheckCount: 0,
            updatedAt: nowIso,
          };
        });

      const certsToWrite: CmsCertification[] = importPreview.certifications
        .filter((c) => selectedCertIds.has(c.docId))
        .map((c, idx) => {
          const existing = dataset.certifications.find((x) => x.id === c.docId);
          return {
            ...(existing || {}),
            id: c.docId,
            title: c.title,
            issuer: c.issuer,
            ...(c.date ? { date: c.date } : {}),
            ...(c.credentialId ? { credentialId: c.credentialId } : {}),
            ...(c.verificationUrl ? { verificationUrl: c.verificationUrl } : existing?.verificationUrl ? { verificationUrl: existing.verificationUrl } : {}),
            description: existing?.description && c.isDuplicate ? existing.description : c.description,
            skillsGained: existing?.skillsGained || [],
            featured: existing?.featured ?? false,
            displayOrder: existing?.displayOrder ?? maxCertOrder + idx + 1,
            status: existing?.status || 'draft',
            sourceRecordId: c.sourceRecordId,
            syncSource: 'linkedin_export',
            sourceState: 'IMPORTED',
            lastVerifiedAt: nowIso,
            missingCheckCount: 0,
            updatedAt: nowIso,
          };
        });

      const written = await commitLinkedinExportRecords({
        experiences: expsToWrite,
        certifications: certsToWrite,
        currentConfig: dataset.siteConfig,
        logMessage: `LinkedIn export import (${importFileName}): ${expsToWrite.length} experience(s), ${certsToWrite.length} certification(s) saved for review.`,
      });

      setImportPreview(null);
      setImportFileName('');
      onNotify('success', `Imported ${written} LinkedIn record(s) with source badge "LinkedIn Export Import".`);
      await Promise.all([onReload(), loadAllStatus()]);
    } catch (err) {
      onNotify('error', formatAdminSyncError(err, 'Failed to commit LinkedIn import.'));
    } finally {
      setCommittingExport(false);
    }
  };

  const handleDownloadWorkflowYaml = () => {
    const yaml = `name: Portfolio GitHub Sync (Free Tier)
on:
  schedule:
    - cron: '0 6 * * *'
  workflow_dispatch:
jobs:
  ping-public-cache:
    runs-on: ubuntu-latest
    steps:
      - name: Refresh public GitHub REST cache
        run: curl -fsS "${window.location.origin}/api/github/repos" > /dev/null
`;
    const blob = new Blob([yaml], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-sync.yml';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Derived counters for GitHub panel
  const eligibleCount = dataset.githubRepos.filter(
    (r) => evaluateGithubRepoEligibility(r, config).eligible
  ).length;
  const importedGithubProjects = dataset.projects.filter(
    (p) => p.ownership === 'github_synced' || p.syncSource === 'github'
  );
  const pendingRemovalProjects = dataset.projects.filter(
    (p) => p.sourceState === 'PENDING_REMOVAL'
  );
  const archivedFromSyncProjects = dataset.projects.filter(
    (p) => p.status === 'archived' && (p.syncSource === 'github' || p.ownership === 'github_synced')
  );
  const recycleSyncProjects = dataset.recycleBin.filter(
    (item) => item.originalCollection === 'cmsProjects'
  );
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const filteredLogs = dataset.githubSyncLogs.filter((l) => {
    if (historyFilter === 'all') return true;
    return (l.source || 'github') === historyFilter;
  });

  const reconciliationAudit = buildReconciliationReport({
    githubRepos: dataset.githubRepos,
    projects: dataset.projects,
    experiences: dataset.experiences,
    certifications: dataset.certifications,
    skillCategories:
      dataset.skills.length > 0
        ? Object.entries(
            dataset.skills.reduce<Record<string, { name: string; level?: string; description: string }[]>>(
              (acc, s) => {
                const cat = s.categoryTitle || 'General';
                if (!acc[cat]) acc[cat] = [];
                acc[cat].push({ name: s.name, level: s.level, description: s.description });
                return acc;
              },
              {}
            )
          ).map(([title, skills]) => ({ title, skills }))
        : SKILL_CATEGORIES,
  });

  const renderPermissionBadge = (perm: { granted: boolean; label: string; note: string }) => (
    <div
      key={perm.label}
      className={`p-3 rounded-xl border text-xs ${
        perm.granted
          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300/70 dark:border-emerald-800/70'
          : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300/70 dark:border-amber-800/70'
      }`}
    >
      <div className="flex flex-col gap-1.5">
        <span className="font-semibold text-slate-900 dark:text-white leading-snug">
          {perm.label}
        </span>
        <span
          className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold whitespace-nowrap w-fit ${
            perm.granted ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-300'
          }`}
        >
          {perm.granted ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
          {perm.granted ? 'Granted' : 'Not Granted'}
        </span>
      </div>
      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{perm.note}</p>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-semibold">
            Autonomous Portfolio Synchronization Engine
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            Integrations &amp; Source-of-Truth Hub
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Manage automated GitHub repository discovery, honest LinkedIn OAuth &amp; official data export imports, ownership-safe merges, grace-period cleanup, and sync history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingGithub}
            onClick={() => void runFullGithubReconciliation()}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-xl gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncingGithub ? 'animate-spin' : ''}`} />
            <span>{syncingGithub ? 'Synchronizing...' : 'Sync GitHub Now'}</span>
          </button>
          <button
            type="button"
            disabled={syncingGithub}
            onClick={() => void runFullGithubReconciliation({ forceImportAll: true })}
            className="theme-btn-cyan px-3.5 py-2 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Import All Eligible</span>
          </button>
        </div>
      </div>

      {lastSyncBanner && (
        <div
          role={lastSyncIsError ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border text-xs font-mono break-words overflow-x-auto leading-relaxed ${
            lastSyncIsError
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
              : 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200'
          }`}
        >
          {lastSyncBanner}
        </div>
      )}

      {/* ==================== IDENTITY RECONCILIATION AUDIT ==================== */}
      <section className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Identity &amp; Source Reconciliation Audit</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Compares live GitHub repositories, CMS records, skill uniqueness, verification URLs, and owner-mentioned LinkedIn issuers without fabricating unverified entries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-700 dark:text-slate-300">
            <span>{reconciliationAudit.githubRepoCount} repos</span>
            <span aria-hidden="true">·</span>
            <span>{reconciliationAudit.liveDemoRepoCount} live demos</span>
            <span aria-hidden="true">·</span>
            <span>{reconciliationAudit.certificationsWithUrl} public cert links</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {reconciliationAudit.issues.map((issue) => (
            <div
              key={issue.id}
              className={`p-3.5 rounded-xl border text-xs ${
                issue.severity === 'verified'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60'
                  : issue.severity === 'review'
                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/60'
                  : 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-slate-900 dark:text-white">
                <span>{issue.title}</span>
                <span className="font-mono text-[10px] uppercase text-slate-500 dark:text-slate-400 shrink-0">
                  {issue.area}
                </span>
              </div>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                {issue.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== GITHUB AUTOMATION PANEL ==================== */}
      <section className="theme-card-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 flex items-center justify-center">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                GitHub → Portfolio Automation (@{config.githubUsername})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Official REST API with full Link-header pagination, ETag caching, retry backoff, and execution lock.
              </p>
            </div>
          </div>
          <a
            href={`https://github.com/${config.githubUsername}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
          >
            <span>github.com/{config.githubUsername}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Connection</span>
            <span className="font-bold mt-0.5 block">
              {ghDiag?.usingToken ? 'PAT Active (5k/hr)' : 'Public API (60/hr)'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Quota Left</span>
            <span className="font-bold font-mono tabular-nums mt-0.5 block">
              {ghDiag?.rateLimitRemaining ?? '—'} / {ghDiag?.rateLimitLimit ?? '—'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Discovered / Eligible</span>
            <span className="font-bold font-mono tabular-nums mt-0.5 block">
              {dataset.githubRepos.length} / {eligibleCount}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Synced Projects</span>
            <span className="font-bold font-mono tabular-nums mt-0.5 block">{importedGithubProjects.length}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Pending Removal</span>
            <span className="font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-0.5 block">
              {pendingRemovalProjects.length}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="font-mono text-[10px] uppercase text-slate-500 block">Last Sync</span>
            <span className="font-mono text-[11px] mt-0.5 block truncate">
              {ghDiag?.lastSyncedAt ? ghDiag.lastSyncedAt.slice(0, 16).replace('T', ' ') : 'Ready'}
            </span>
            <span className="text-[10px] font-mono text-slate-500 block">
              {ghDiag?.isComplete ? `Complete (${ghDiag.pagesFetched}p)` : ghDiag?.lastStatus || 'idle'}
            </span>
          </div>
        </div>

        {/* Restore Archived GitHub Projects */}
        {(archivedFromSyncProjects.length > 0 || recycleSyncProjects.length > 0) && (
          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Recoverable Archived / Unpublished Projects ({archivedFromSyncProjects.length + recycleSyncProjects.length})
              </span>
              {onOpenSectionTab && (
                <button
                  type="button"
                  onClick={() => onOpenSectionTab('recycle_bin')}
                  className="text-xs font-mono text-indigo-700 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Open Recycle Bin
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {archivedFromSyncProjects.map((proj) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={async () => {
                    await upsertCmsDoc(
                      'cmsProjects',
                      proj.id,
                      { ...proj, status: 'draft', sourceState: 'RESTORED', missingCheckCount: 0 },
                      'projects',
                      dataset.siteConfig
                    );
                    onNotify('success', `Restored "${proj.title}" as Draft.`);
                    await onReload();
                  }}
                  className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore {proj.title}</span>
                </button>
              ))}
              {recycleSyncProjects.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={async () => {
                    await restoreFromRecycleBin(item, dataset.siteConfig);
                    onNotify('success', `Restored "${item.title}" from Recycle Bin.`);
                    await onReload();
                  }}
                  className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore {item.title} (Bin)</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ==================== LINKEDIN INTEGRATION PANEL ==================== */}
      <section className="theme-card-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center">
              <Linkedin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                LinkedIn → Portfolio Integration (Honest Permission Mode)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No scraping or unauthorized endpoints. Missing scopes never trigger deletions or fake green states.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {linkedinStatus?.connected ? (
              <>
                <button
                  type="button"
                  disabled={syncingLinkedin}
                  onClick={handleSyncLinkedin}
                  className="theme-btn-primary px-3.5 py-2 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingLinkedin ? 'animate-spin' : ''}`} />
                  <span>Verify Permitted Scope Sync</span>
                </button>
                <button
                  type="button"
                  onClick={handleDisconnectLinkedin}
                  className="theme-btn-secondary px-3 py-2 text-xs rounded-xl gap-1.5 cursor-pointer"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={connectingLinkedin}
                onClick={handleConnectLinkedinOAuth}
                className="theme-btn-secondary px-3.5 py-2 text-xs font-semibold rounded-xl gap-1.5 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>
                  {connectingLinkedin
                    ? 'Connecting...'
                    : linkedinStatus?.oauthAppConfigured
                    ? 'Connect LinkedIn OAuth'
                    : 'Connect OAuth (Needs Env Keys)'}
                </span>
              </button>
            )}
          </div>
        </div>

        <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/70 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
          {linkedinStatus?.explanation || 'Inspecting LinkedIn API capabilities...'}
        </p>

        {/* Honest Permission Matrix */}
        {linkedinStatus && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {renderPermissionBadge(linkedinStatus.permissions.basicProfile)}
            {renderPermissionBadge(linkedinStatus.permissions.email)}
            {renderPermissionBadge(linkedinStatus.permissions.experienceApi)}
            {renderPermissionBadge(linkedinStatus.permissions.certificationsApi)}
          </div>
        )}

        {/* Alternative B: Official LinkedIn Account Data Export (CSV / JSON) */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Alternative B (Recommended Free Method): Official LinkedIn Data Export Import</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Upload <code className="font-mono">Positions.csv</code>, <code className="font-mono">Certifications.csv</code>, or official JSON exports from LinkedIn Settings → Data Privacy. Max 2 MB. Duplicate detection &amp; field preview run before saving.
              </p>
            </div>
            <label className="theme-btn-cyan px-4 py-2 text-xs font-semibold rounded-xl gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingExport ? 'Parsing...' : 'Upload CSV / JSON Export'}</span>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleLinkedinFileUpload(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {importPreview && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono">
                  <strong>{importFileName}</strong> · {importPreview.format.toUpperCase()} · {importPreview.totalRowsScanned} row(s) scanned
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setImportPreview(null);
                      setImportFileName('');
                    }}
                    className="theme-btn-secondary px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={committingExport || (selectedExpIds.size === 0 && selectedCertIds.size === 0)}
                    onClick={() => void handleCommitLinkedinImport()}
                    className="theme-btn-primary px-4 py-1.5 rounded-lg font-semibold gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {committingExport
                        ? 'Importing...'
                        : `Confirm Import (${selectedExpIds.size + selectedCertIds.size})`}
                    </span>
                  </button>
                </div>
              </div>

              {importPreview.errors.map((err, i) => (
                <div key={i} className="text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>{err}</span>
                </div>
              ))}
              {importPreview.warnings.map((w, i) => (
                <div key={i} className="text-amber-700 dark:text-amber-300">Note: {w}</div>
              ))}

              {importPreview.experiences.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold">Experiences ({importPreview.experiences.length})</div>
                  {importPreview.experiences.map((exp) => (
                    <label
                      key={exp.docId}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedExpIds.has(exp.docId)}
                        onChange={(e) => {
                          const next = new Set(selectedExpIds);
                          if (e.target.checked) next.add(exp.docId);
                          else next.delete(exp.docId);
                          setSelectedExpIds(next);
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {exp.role} — {exp.organization}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                            {exp.isDuplicate ? 'Update Existing Match' : 'New Record'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">{exp.period}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {importPreview.certifications.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-bold">Certifications ({importPreview.certifications.length})</div>
                  {importPreview.certifications.map((cert) => (
                    <label
                      key={cert.docId}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCertIds.has(cert.docId)}
                        onChange={(e) => {
                          const next = new Set(selectedCertIds);
                          if (e.target.checked) next.add(cert.docId);
                          else next.delete(cert.docId);
                          setSelectedCertIds(next);
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {cert.title} — {cert.issuer}
                          </span>
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                            {cert.isDuplicate ? 'Update Existing Match' : 'New Record'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {cert.date || 'Date omitted'}{cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Alternative C quick links */}
          {onOpenSectionTab && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-mono">Alternative C (Manual Source Link):</span>
              <button
                type="button"
                onClick={() => onOpenSectionTab('experience')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Manage Experience
              </button>
              <span className="text-slate-400">·</span>
              <button
                type="button"
                onClick={() => onOpenSectionTab('certifications')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Manage Certifications
              </button>
              <span className="text-slate-400">·</span>
              <button
                type="button"
                onClick={() => onOpenSectionTab('linkedin')}
                className="text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                LinkedIn Posts
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ==================== POLICY & SAFETY RULES FORM ==================== */}
      <form onSubmit={handleSaveConfig} className="theme-card-surface rounded-2xl p-6 space-y-5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Synchronization Policy, Inclusion Rules &amp; Grace-Period Cleanup</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {envDefaults?.freeTierNote ||
                'Runs at ₹0 recurring cost. Automated deletion checks ONLY run after complete paginated API success.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadWorkflowYaml}
            className="theme-btn-secondary px-3 py-1.5 text-xs rounded-lg gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Free GitHub Actions YAML</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoImportGithubProjects}
              onChange={(e) => setConfig({ ...config, autoImportGithubProjects: e.target.checked })}
            />
            <span>
              <strong className="block text-slate-900 dark:text-white">Auto-Import GitHub Projects</strong>
              <span className="text-slate-500">AUTO_IMPORT_GITHUB_PROJECTS</span>
            </span>
          </label>
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoPublishGithubProjects}
              onChange={(e) => setConfig({ ...config, autoPublishGithubProjects: e.target.checked })}
            />
            <span>
              <strong className="block text-slate-900 dark:text-white">Auto-Publish Imported Repos</strong>
              <span className="text-slate-500">AUTO_PUBLISH_GITHUB_PROJECTS (default off)</span>
            </span>
          </label>
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.autoUnpublishUnmatchedSourceRecords}
              onChange={(e) =>
                setConfig({ ...config, autoUnpublishUnmatchedSourceRecords: e.target.checked })
              }
            />
            <span>
              <strong className="block text-slate-900 dark:text-white">Auto-Unpublish Missing Records</strong>
              <span className="text-slate-500">Moves to Recycle Bin after grace period</span>
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeForks}
              onChange={(e) => setConfig({ ...config, includeForks: e.target.checked })}
            />
            <span>Include Forks</span>
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeArchived}
              onChange={(e) => setConfig({ ...config, includeArchived: e.target.checked })}
            />
            <span>Include Archived</span>
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.includeWithoutDescription}
              onChange={(e) => setConfig({ ...config, includeWithoutDescription: e.target.checked })}
            />
            <span>Allow Empty Desc</span>
          </label>
          <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={config.fetchReadmeMetadata}
              onChange={(e) => setConfig({ ...config, fetchReadmeMetadata: e.target.checked })}
            />
            <span>Fetch README Snippets</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="font-semibold block">Schedule Interval</label>
            <select
              value={config.scheduleInterval}
              onChange={(e) =>
                setConfig({ ...config, scheduleInterval: e.target.value as SyncScheduleInterval })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              <option value="manual">Manual only</option>
              <option value="6h">Every 6 hours</option>
              <option value="12h">Every 12 hours</option>
              <option value="daily">Daily</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Missing Checks Threshold</label>
            <input
              type="number"
              min={1}
              max={20}
              value={config.missingChecksThreshold}
              onChange={(e) =>
                setConfig({ ...config, missingChecksThreshold: Number(e.target.value) || 3 })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Grace Period (Days)</label>
            <input
              type="number"
              min={0}
              max={90}
              value={config.gracePeriodDays}
              onChange={(e) =>
                setConfig({ ...config, gracePeriodDays: Number(e.target.value) || 7 })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Bin Retention (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={config.retentionDays}
              onChange={(e) =>
                setConfig({ ...config, retentionDays: Number(e.target.value) || 30 })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="font-semibold block">Allowed Topics (comma-separated)</label>
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Leave empty for all topics"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Excluded Repositories</label>
            <input
              type="text"
              value={excludedInput}
              onChange={(e) => setExcludedInput(e.target.value)}
              placeholder="SHUBHAMBANSAL58, test-repo"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div className="space-y-1">
            <label className="font-semibold block">Auto-Featured Repositories</label>
            <input
              type="text"
              value={featuredInput}
              onChange={(e) => setFeaturedInput(e.target.value)}
              placeholder="SKILLSYNC-AI"
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingConfig}
            className="theme-btn-primary px-5 py-2 rounded-xl font-semibold gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{savingConfig ? 'Saving...' : 'Save Sync Policy'}</span>
          </button>
        </div>
      </form>

      {/* ==================== OWNER NOTIFICATIONS ==================== */}
      <section className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Owner Sync Notifications ({unreadNotifs} unread)</span>
          </h2>
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-slate-500 font-mono">
            No synchronization alerts recorded yet. Real alerts appear here after GitHub or LinkedIn sync events.
          </p>
        ) : (
          <div className="space-y-2">
            {notifications.slice(0, 12).map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border text-xs flex flex-wrap items-start justify-between gap-3 ${
                  n.read
                    ? 'bg-slate-50/50 dark:bg-slate-950/30 border-slate-200 dark:border-slate-800/70 opacity-75'
                    : n.severity === 'error'
                    ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                    : n.severity === 'warning'
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                    : 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase font-semibold text-slate-500">
                      [{n.source}]
                    </span>
                    <strong className="text-slate-900 dark:text-white">{n.title}</strong>
                    <span className="text-[10px] font-mono text-slate-500">
                      {n.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markSyncNotificationRead(n.id, true);
                        setNotifications((prev) =>
                          prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                        );
                      }}
                      className="theme-btn-secondary px-2.5 py-1 text-[11px] rounded-lg cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete notification"
                    onClick={async () => {
                      await deleteSyncNotification(n.id);
                      setNotifications((prev) => prev.filter((x) => x.id !== n.id));
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ==================== SYNC HISTORY TIMELINE ==================== */}
      <section className="theme-card-surface rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>Synchronization History ({filteredLogs.length})</span>
          </h2>
          <div className="flex items-center gap-1.5 text-xs font-mono">
            {(['all', 'github', 'linkedin'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setHistoryFilter(f)}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer capitalize ${
                  historyFilter === f
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="p-2.5">Timestamp</th>
                <th className="p-2.5">Source</th>
                <th className="p-2.5">Status</th>
                <th className="p-2.5">Complete</th>
                <th className="p-2.5">Summary</th>
                <th className="p-2.5">Quota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {filteredLogs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="p-2.5 whitespace-nowrap">
                    {log.syncedAt.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="p-2.5 uppercase">{log.source || 'github'}</td>
                  <td className="p-2.5">{log.status}</td>
                  <td className="p-2.5">
                    {log.isComplete === true ? 'Yes' : log.isComplete === false ? 'No' : '—'}
                  </td>
                  <td className="p-2.5 min-w-[260px]">{log.message}</td>
                  <td className="p-2.5 tabular-nums">{log.rateLimitRemaining ?? '—'}</td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No synchronization runs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
