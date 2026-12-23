import React, { useState, useEffect, useMemo } from 'react';
import {
  Github,
  RefreshCw,
  Linkedin,
  Trophy,
  Award,
  Briefcase,
  Code2,
  GraduationCap,
  Activity,
  Plus,
  Trash2,
  Check,
  Sparkles,
  ExternalLink,
  Upload,
  AlertTriangle,
  Link2,
  Info,
  Copy,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  upsertCmsDoc,
  softDeleteToRecycleBin,
  bulkUpdateCmsStatus,
  recordAuditLog,
  persistGithubSyncResults,
  type AdminCmsDataset,
} from '../../services/portfolioCms';
import {
  applyGithubSyncToProject,
  buildProjectFromGithubRepo,
} from '../../lib/githubSync';
import type {
  CmsAchievement,
  CmsActivityEvent,
  CmsCertification,
  CmsEducation,
  CmsExperience,
  CmsLinkedInUpdate,
  CmsProject,
  CmsSkillItem,
  ContentStatus,
  GithubSyncLogEntry,
  NormalizedGithubRepo,
  ProjectOwnershipMode,
} from '../../types/cms';
import { duplicateCmsRecord, moveArrayItemOrder } from '../../utils/cmsOwnerHelpers';
import { AdminListToolbar, type SortMode } from './AdminListToolbar';
import { AdminConfirmModal } from './AdminConfirmModal';

export type ContentAdminTab =
  | 'projects'
  | 'github'
  | 'linkedin'
  | 'activity'
  | 'achievements'
  | 'certifications'
  | 'experience'
  | 'skills'
  | 'education';

interface AdminContentPanelsProps {
  activeTab: ContentAdminTab;
  dataset: AdminCmsDataset;
  onReload: () => Promise<void>;
  onNotify: (kind: 'success' | 'error', text: string) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface PendingSoftDelete {
  colName: string;
  docId: string;
  collectionKey: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not authenticated as Owner Admin.');
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function parseLinkLines(raw: string): { label: string; url: string }[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label = '', url = ''] = line.split('|').map((s) => s.trim());
      return { label: label || 'Link', url };
    })
    .filter((l) => l.url.length > 0);
}

function formatLinkLines(links?: { label: string; url: string }[]): string {
  return (links || []).map((l) => `${l.label} | ${l.url}`).join('\n');
}

const STATUS_OPTIONS: ContentStatus[] = ['published', 'draft', 'hidden', 'archived'];

export const AdminContentPanels: React.FC<AdminContentPanelsProps> = ({
  activeTab,
  dataset,
  onReload,
  onNotify,
  onDirtyChange,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingSoftDelete | null>(null);

  // Shared List Controls (reset cleanly on tab change)
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [sortMode, setSortMode] = useState<SortMode>('order');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSearch('');
    setStatusFilter('all');
    setSortMode('order');
    setSelectedIds(new Set());
    onDirtyChange?.(false);
  }, [activeTab, onDirtyChange]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  function filterAndSort<T extends { id: string; status: string; displayOrder?: number }>(
    items: T[],
    getTitle: (item: T) => string,
    getSearchText: (item: T) => string
  ): T[] {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((it) => {
      if (statusFilter !== 'all' && it.status !== statusFilter) return false;
      if (q && !getSearchText(it).toLowerCase().includes(q)) return false;
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortMode === 'title_asc') return getTitle(a).localeCompare(getTitle(b));
      if (sortMode === 'title_desc') return getTitle(b).localeCompare(getTitle(a));
      if (sortMode === 'status') return a.status.localeCompare(b.status);
      return (a.displayOrder ?? 999) - (b.displayOrder ?? 999);
    });
  }

  const handleBulkStatusChange = async (
    colName: string,
    collectionKey: string,
    allItems: Array<Record<string, unknown> & { id: string }>,
    nextStatus: ContentStatus
  ) => {
    const chosen = allItems.filter((it) => selectedIds.has(it.id));
    if (chosen.length === 0) return;
    setBusyId('bulk');
    try {
      await bulkUpdateCmsStatus(colName, chosen, nextStatus, collectionKey, dataset.siteConfig);
      setSelectedIds(new Set());
      await onReload();
      onNotify('success', `Updated ${chosen.length} item(s) to "${nextStatus}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Bulk update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveItem = async <T extends { id: string; displayOrder: number }>(
    colName: string,
    collectionKey: string,
    list: T[],
    index: number,
    dir: -1 | 1
  ) => {
    const reordered = moveArrayItemOrder(list, index, index + dir);
    if (reordered === list) return;
    setBusyId('reorder');
    try {
      const targetA = reordered[index];
      const targetB = reordered[index + dir];
      if (targetA) {
        await upsertCmsDoc(colName, targetA.id, targetA as unknown as Record<string, unknown>, collectionKey, dataset.siteConfig);
      }
      if (targetB) {
        await upsertCmsDoc(colName, targetB.id, targetB as unknown as Record<string, unknown>, collectionKey, dataset.siteConfig);
      }
      await onReload();
      onNotify('success', 'Updated display order.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reorder items.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDragReorderList = async <T extends { id: string; displayOrder: number }>(
    colName: string,
    collectionKey: string,
    list: T[],
    fromIndex: number,
    toIndex: number
  ) => {
    const reordered = moveArrayItemOrder(list, fromIndex, toIndex);
    if (reordered === list) return;
    setBusyId('reorder');
    try {
      const minIdx = Math.min(fromIndex, toIndex);
      const maxIdx = Math.max(fromIndex, toIndex);
      for (let i = minIdx; i <= maxIdx; i++) {
        const item = reordered[i];
        if (item) {
          await upsertCmsDoc(colName, item.id, item as unknown as Record<string, unknown>, collectionKey, dataset.siteConfig);
        }
      }
      await onReload();
      onNotify('success', 'Reordered items via drag-and-drop.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to reorder items.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async <
    T extends { id: string; displayOrder?: number; status?: unknown; title?: string; name?: string }
  >(
    colName: string,
    collectionKey: string,
    item: T,
    prefix: string
  ) => {
    setBusyId(`dup_${item.id}`);
    try {
      const copy = duplicateCmsRecord(item, prefix);
      await upsertCmsDoc(
        colName,
        copy.id,
        copy as unknown as Record<string, unknown>,
        collectionKey,
        dataset.siteConfig
      );
      void recordAuditLog({
        actionType: 'create',
        targetCollection: colName,
        targetId: copy.id,
        targetLabel: String(copy.title || copy.name || copy.id),
        summary: `Duplicated record into ${colName} as draft.`,
      });
      await onReload();
      onNotify('success', 'Duplicated item as a new draft.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Duplicate failed.');
    } finally {
      setBusyId(null);
    }
  };

  const executeConfirmSoftDelete = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setBusyId(`del_${target.docId}`);
    try {
      await softDeleteToRecycleBin({
        ...target,
        currentConfig: dataset.siteConfig,
      });
      await onReload();
      onNotify('success', `Moved "${target.title}" to Recycle Bin.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete record.');
    } finally {
      setBusyId(null);
    }
  };

  // ==================== 1. PROJECTS MANAGER STATE ====================
  const [editingProj, setEditingProj] = useState<CmsProject | null>(null);
  const [projTechCsv, setProjTechCsv] = useState('');
  const [projFeaturesLines, setProjFeaturesLines] = useState('');
  const [projGalleryLines, setProjGalleryLines] = useState('');
  const [dragProjIndex, setDragProjIndex] = useState<number | null>(null);

  const startNewProject = () => {
    const nowId = `proj_${Date.now()}`;
    const blank: CmsProject = {
      id: nowId,
      title: '',
      tagline: '',
      description: '',
      image: '/assets/images/project_skillsync_ai_1793725440448.jpg',
      githubUrl: 'https://github.com/SHUBHAMBANSAL58',
      technologies: ['React.js', 'TypeScript', 'Node.js'],
      primaryTechnologies: ['React', 'Node.js'],
      features: ['Clean modular architecture'],
      highlights: ['Production Build'],
      category: 'Full Stack',
      projectTypes: ['Web'],
      dateCompleted: new Date().toISOString().slice(0, 7),
      status: 'draft',
      ownership: 'manual',
      displayOrder: dataset.projects.length + 1,
      featured: false,
      caseStudy: {
        overview: '',
        problem: '',
        role: 'Full Stack Developer',
        architecture: [],
        challenges: [],
        futureImprovements: [],
      },
    };
    setEditingProj(blank);
    setProjTechCsv(blank.technologies.join(', '));
    setProjFeaturesLines(blank.features.join('\n'));
    setProjGalleryLines('');
    onDirtyChange?.(true);
  };

  const selectProjectToEdit = (p: CmsProject) => {
    setEditingProj({ ...p, caseStudy: { ...p.caseStudy } });
    setProjTechCsv(p.technologies.join(', '));
    setProjFeaturesLines(p.features.join('\n'));
    setProjGalleryLines((p.galleryImages || []).join('\n'));
    onDirtyChange?.(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProj || !editingProj.title.trim()) {
      onNotify('error', 'Project title is required.');
      return;
    }
    setBusyId('save_project');
    try {
      const techs = projTechCsv.split(',').map((t) => t.trim()).filter(Boolean);
      const features = projFeaturesLines.split('\n').map((f) => f.trim()).filter(Boolean);
      const gallery = projGalleryLines.split('\n').map((g) => g.trim()).filter(Boolean);
      const updated: CmsProject = {
        ...editingProj,
        technologies: techs.length > 0 ? techs : ['TypeScript'],
        primaryTechnologies: techs.slice(0, 3),
        features: features.length > 0 ? features : [editingProj.tagline || editingProj.title],
        galleryImages: gallery,
        caseStudy: {
          ...editingProj.caseStudy,
          overview: editingProj.caseStudy.overview || editingProj.description,
          problem: editingProj.caseStudy.problem || editingProj.tagline,
        },
      };
      const isNew = !dataset.projects.some((p) => p.id === updated.id);
      await upsertCmsDoc(
        'cmsProjects',
        updated.id,
        updated as unknown as Record<string, unknown>,
        'projects',
        dataset.siteConfig
      );
      void recordAuditLog({
        actionType: isNew ? 'create' : 'update',
        targetCollection: 'cmsProjects',
        targetId: updated.id,
        targetLabel: updated.title,
        summary: `${isNew ? 'Created' : 'Updated'} project "${updated.title}" (${updated.status}).`,
      });
      await onReload();
      setEditingProj(null);
      onDirtyChange?.(false);
      onNotify('success', `Saved project "${updated.title}" (${updated.status}).`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadMediaImage = async (file: File, onUrl: (url: string) => void) => {
    if (file.size > 1024 * 1024) {
      onNotify('error', 'Image exceeds 1 MB limit.');
      return;
    }
    setBusyId('media_upload');
    try {
      const base64 = await readFileAsBase64(file);
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/admin/media/upload', {
        method: 'POST',
        headers,
        body: JSON.stringify({ filename: file.name, contentBase64: base64 }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Image upload failed');
      onUrl(json.url);
      onNotify('success', 'Uploaded image successfully.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAiPolish = async (
    contentType: 'project' | 'linkedin' | 'achievement',
    title: string,
    draftText: string,
    technologies: string[],
    onApply: (text: string) => void
  ) => {
    setBusyId(`ai_${contentType}`);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/admin/ai/polish', {
        method: 'POST',
        headers,
        body: JSON.stringify({ contentType, title, draftText, technologies }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI polish failed');
      if (json.polishedText) {
        onApply(json.polishedText);
        onNotify(
          'success',
          json.usedGemini ? 'Polished with Gemini AI.' : 'Refined using local copy formatter.'
        );
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'AI polish request failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAiProjectDraft = async () => {
    if (!editingProj || !editingProj.title.trim()) {
      onNotify('error', 'Enter a Project Title before generating an AI case study draft.');
      return;
    }
    setBusyId('ai_project_draft');
    try {
      const headers = await getAdminAuthHeaders();
      const technologies = projTechCsv.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await fetch('/api/admin/ai/project-draft', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: editingProj.title,
          githubUrl: editingProj.githubUrl,
          technologies,
          rawNotes: editingProj.description || editingProj.tagline,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI project draft failed.');

      setEditingProj((prev) =>
        prev
          ? {
              ...prev,
              tagline: typeof json.tagline === 'string' && json.tagline ? json.tagline : prev.tagline,
              description:
                typeof json.description === 'string' && json.description
                  ? json.description
                  : prev.description,
              solution:
                typeof json.solution === 'string' && json.solution ? json.solution : prev.solution,
              highlights: Array.isArray(json.highlights) ? json.highlights.map(String) : prev.highlights,
              seoTitle:
                typeof json.seoTitle === 'string' && json.seoTitle ? json.seoTitle : prev.seoTitle,
              seoDescription:
                typeof json.seoDescription === 'string' && json.seoDescription
                  ? json.seoDescription
                  : prev.seoDescription,
              caseStudy: {
                ...prev.caseStudy,
                overview:
                  typeof json.description === 'string' && json.description
                    ? json.description
                    : prev.caseStudy.overview,
                problem:
                  typeof json.problem === 'string' && json.problem
                    ? json.problem
                    : prev.caseStudy.problem,
              },
            }
          : null
      );
      if (Array.isArray(json.features) && json.features.length > 0) {
        setProjFeaturesLines(json.features.map(String).join('\n'));
      }
      onDirtyChange?.(true);
      onNotify(
        'success',
        json.usedGemini
          ? 'Generated draft Case Study & SEO fields via Gemini AI. Review and save when ready.'
          : 'Generated structured Case Study & SEO draft locally. Review and save when ready.'
      );
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to generate AI project draft.');
    } finally {
      setBusyId(null);
    }
  };

  // ==================== 2. GITHUB SYNC STATE ====================
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [githubSyncSummary, setGithubSyncSummary] = useState<string | null>(null);
  const [githubDiag, setGithubDiag] = useState<{
    usingToken: boolean;
    rateLimitRemaining: number | null;
    rateLimitLimit: number | null;
    rateLimitReset: string | null;
    lastSyncedAt: string | null;
    history: GithubSyncLogEntry[];
  } | null>(null);

  useEffect(() => {
    if (activeTab !== 'github') return;
    getAdminAuthHeaders()
      .then((headers) => fetch('/api/admin/github/diagnostics', { headers }))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setGithubDiag(data);
      })
      .catch(() => {});
  }, [activeTab]);

  const handleTriggerGithubSync = async () => {
    setSyncingGithub(true);
    setGithubSyncSummary(null);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/admin/github/sync', {
        method: 'POST',
        headers,
        body: JSON.stringify({ username: 'SHUBHAMBANSAL58' }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'GitHub sync failed.');

      const incomingRepos = (result.repos || []) as NormalizedGithubRepo[];
      const prevByName = new Map(dataset.githubRepos.map((r) => [r.repoName.toLowerCase(), r]));
      const mergedRepos = incomingRepos.map((r) => {
        const existing = prevByName.get(r.repoName.toLowerCase());
        return {
          ...r,
          hidden: existing?.hidden ?? r.hidden,
          featured: existing?.featured ?? r.featured,
          isLinkedToProject: existing?.isLinkedToProject ?? r.isLinkedToProject,
          linkedProjectId: existing?.linkedProjectId ?? r.linkedProjectId,
        };
      });

      const logEntry = result.logEntry as GithubSyncLogEntry | undefined;
      await persistGithubSyncResults(mergedRepos, logEntry);

      const nowIso = new Date().toISOString();
      const repoByName = new Map(mergedRepos.map((r) => [r.repoName.toLowerCase(), r]));
      for (const proj of dataset.projects) {
        if (proj.ownership === 'manual') continue;
        const linkedRepo =
          (proj.githubRepoName && repoByName.get(proj.githubRepoName.toLowerCase())) ||
          mergedRepos.find((r) => r.linkedProjectId === proj.id);
        if (linkedRepo) {
          const updatedProj = applyGithubSyncToProject(proj, linkedRepo, nowIso);
          await upsertCmsDoc(
            'cmsProjects',
            updatedProj.id,
            updatedProj as unknown as Record<string, unknown>,
            'projects',
            dataset.siteConfig
          );
        }
      }

      if (result.diff?.newRepos?.length > 0 || result.diff?.updatedRepos?.length > 0) {
        const changedNames = [...(result.diff.newRepos || []), ...(result.diff.updatedRepos || [])].slice(0, 5);
        await upsertCmsDoc('cmsActivityFeed', `sync_${Date.now()}`, {
          sourceType: 'github',
          verifiedSource: true,
          title: `GitHub Sync Updated ${changedNames.length} Repository Record(s)`,
          summary: `Synced repositories: ${changedNames.join(', ')} via official GitHub REST API.`,
          occurredAt: nowIso.slice(0, 10),
          externalUrl: 'https://github.com/SHUBHAMBANSAL58',
          relatedId: `sync_${nowIso.slice(0, 10)}`,
          status: 'published',
        });
      }

      void recordAuditLog({
        actionType: 'sync',
        targetCollection: 'cmsGithubRepos',
        targetId: 'SHUBHAMBANSAL58',
        targetLabel: 'GitHub Sync',
        summary: result.message || 'Completed GitHub repository sync.',
      });

      setGithubSyncSummary(result.message);
      await onReload();
      onNotify('success', result.message || 'GitHub sync completed.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'GitHub sync error.');
    } finally {
      setSyncingGithub(false);
    }
  };

  const handleImportRepoAsProject = async (repo: NormalizedGithubRepo) => {
    setBusyId(`imp_${repo.repoName}`);
    try {
      const nowIso = new Date().toISOString();
      const newProject = buildProjectFromGithubRepo(repo, dataset.projects.length + 1, nowIso);
      await upsertCmsDoc(
        'cmsProjects',
        newProject.id,
        newProject as unknown as Record<string, unknown>,
        'projects',
        dataset.siteConfig
      );
      await upsertCmsDoc('cmsGithubRepos', repo.repoName, {
        ...repo,
        isLinkedToProject: true,
        linkedProjectId: newProject.id,
      });
      await onReload();
      onNotify('success', `Imported "${repo.repoName}" into Projects as a draft.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to import repo.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRepoFlag = async (repo: NormalizedGithubRepo, field: 'hidden' | 'featured') => {
    setBusyId(`repo_${repo.repoName}`);
    try {
      await upsertCmsDoc('cmsGithubRepos', repo.repoName, {
        ...repo,
        [field]: !repo[field],
      });
      await onReload();
      onNotify('success', `Updated ${repo.repoName} visibility.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update repo.');
    } finally {
      setBusyId(null);
    }
  };

  // ==================== 3. LINKEDIN MANAGER STATE ====================
  const [linkedinApiInfo, setLinkedinApiInfo] = useState<{ mode: string; explanation: string } | null>(null);
  const [editingLinkedin, setEditingLinkedin] = useState<CmsLinkedInUpdate | null>(null);

  useEffect(() => {
    if (activeTab !== 'linkedin') return;
    getAdminAuthHeaders()
      .then((headers) => fetch('/api/admin/linkedin/status', { headers }))
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setLinkedinApiInfo(data);
      })
      .catch(() => {});
  }, [activeTab]);

  const handleSaveLinkedin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLinkedin || !editingLinkedin.title.trim()) {
      onNotify('error', 'Post title is required.');
      return;
    }
    setBusyId('save_li');
    try {
      await upsertCmsDoc(
        'cmsLinkedinUpdates',
        editingLinkedin.id,
        editingLinkedin as unknown as Record<string, unknown>,
        'linkedinUpdates',
        dataset.siteConfig
      );
      await onReload();
      setEditingLinkedin(null);
      onDirtyChange?.(false);
      onNotify('success', 'Saved LinkedIn update.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save LinkedIn post.');
    } finally {
      setBusyId(null);
    }
  };

  // ==================== 4. SIMPLE ENTITY EDITORS ====================
  const [editingActivity, setEditingActivity] = useState<CmsActivityEvent | null>(null);
  const [editingAchievement, setEditingAchievement] = useState<CmsAchievement | null>(null);
  const [editingCert, setEditingCert] = useState<CmsCertification | null>(null);
  const [certSkillsCsv, setCertSkillsCsv] = useState('');
  const [editingExp, setEditingExp] = useState<CmsExperience | null>(null);
  const [expTechCsv, setExpTechCsv] = useState('');
  const [expRespLines, setExpRespLines] = useState('');
  const [expLinksLines, setExpLinksLines] = useState('');
  const [editingSkill, setEditingSkill] = useState<CmsSkillItem | null>(null);
  const [editingEdu, setEditingEdu] = useState<CmsEducation | null>(null);
  const [eduHighlightsLines, setEduHighlightsLines] = useState('');
  const [eduLinksLines, setEduLinksLines] = useState('');

  const handleQuickStatus = async (
    colName: string,
    docId: string,
    payload: Record<string, unknown>,
    collectionKey: string,
    status: ContentStatus
  ) => {
    setBusyId(`st_${docId}`);
    try {
      await upsertCmsDoc(colName, docId, { ...payload, status }, collectionKey, dataset.siteConfig);
      await onReload();
      onNotify('success', `Updated status to "${status}".`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmModalEl = (
    <AdminConfirmModal
      isOpen={Boolean(pendingDelete)}
      danger
      title="Move Item to Recycle Bin?"
      message={`"${pendingDelete?.title}" will be moved to Recycle Bin so you can restore or permanently delete it later.`}
      confirmLabel="Move to Recycle Bin"
      onConfirm={executeConfirmSoftDelete}
      onCancel={() => setPendingDelete(null)}
    />
  );

  // ==================== TAB: PROJECTS ====================
  const filteredProjects = useMemo(
    () =>
      filterAndSort(
        dataset.projects,
        (p) => p.title,
        (p) => `${p.title} ${p.tagline} ${p.category} ${p.technologies.join(' ')}`
      ),
    [dataset.projects, search, statusFilter, sortMode]
  );

  if (activeTab === 'projects') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Projects Manager ({dataset.projects.length})</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Manage case studies, gallery images, logos, solution breakdown, SEO metadata, and GitHub ownership protection.
            </p>
          </div>
          <button
            type="button"
            onClick={startNewProject}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Project</span>
          </button>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredProjects.length}
          allSelected={filteredProjects.length > 0 && filteredProjects.every((p) => selectedIds.has(p.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredProjects.every((p) => selectedIds.has(p.id))
                ? new Set()
                : new Set(filteredProjects.map((p) => p.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsProjects',
              'projects',
              dataset.projects as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsProjects',
              'projects',
              dataset.projects as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingProj && (
          <form onSubmit={handleSaveProject} className="theme-card-surface rounded-2xl p-6 space-y-4 border-indigo-400/50 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {dataset.projects.some((p) => p.id === editingProj.id)
                  ? `Edit Project: ${editingProj.title}`
                  : 'Create New Project'}
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={busyId === 'ai_project_draft'}
                  onClick={() => void handleAiProjectDraft()}
                  className="theme-btn-cyan px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {busyId === 'ai_project_draft' ? 'Drafting...' : 'Draft Case Study & SEO with AI'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProj(null);
                    onDirtyChange?.(false);
                  }}
                  className="underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold block">Project Title *</label>
                <input
                  type="text"
                  required
                  value={editingProj.title}
                  onChange={(e) => setEditingProj({ ...editingProj, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Tagline</label>
                <input
                  type="text"
                  value={editingProj.tagline}
                  onChange={(e) => setEditingProj({ ...editingProj, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Category</label>
                <input
                  type="text"
                  value={editingProj.category}
                  onChange={(e) => setEditingProj({ ...editingProj, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Completion Date / Timeline</label>
                <input
                  type="text"
                  value={editingProj.dateCompleted || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, dateCompleted: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Ownership Mode</label>
                <select
                  value={editingProj.ownership}
                  onChange={(e) => setEditingProj({ ...editingProj, ownership: e.target.value as ProjectOwnershipMode })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                >
                  <option value="manual">Manual (Protected from GitHub Sync)</option>
                  <option value="hybrid">Hybrid (Keep custom copy; sync stars/forks)</option>
                  <option value="github_synced">GitHub Synced (Sync repo metadata)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Publishing Status</label>
                <select
                  value={editingProj.status}
                  onChange={(e) => setEditingProj({ ...editingProj, status: e.target.value as ContentStatus })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">GitHub URL</label>
                <input
                  type="url"
                  value={editingProj.githubUrl}
                  onChange={(e) => setEditingProj({ ...editingProj, githubUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Live Demo / Deployed URL</label>
                <input
                  type="url"
                  value={editingProj.liveUrl || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, liveUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Cover Image URL / Upload (≤ 1 MB)</label>
                  <label className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 font-semibold cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadMediaImage(f, (url) => setEditingProj({ ...editingProj, image: url }));
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={editingProj.image}
                  onChange={(e) => setEditingProj({ ...editingProj, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Project Logo / Badge URL (optional)</label>
                <input
                  type="text"
                  value={editingProj.logoUrl || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, logoUrl: e.target.value })}
                  placeholder="/assets/... or https://..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Description *</label>
                  <button
                    type="button"
                    disabled={busyId === 'ai_project'}
                    onClick={() =>
                      handleAiPolish(
                        'project',
                        editingProj.title,
                        editingProj.description,
                        projTechCsv.split(',').map((t) => t.trim()).filter(Boolean),
                        (polished) => setEditingProj({ ...editingProj, description: polished })
                      )
                    }
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 hover:underline font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{busyId === 'ai_project' ? 'Refining...' : 'AI Polish Copy'}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={editingProj.description}
                  onChange={(e) => setEditingProj({ ...editingProj, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Solution Summary (Case Study)</label>
                <textarea
                  rows={2}
                  value={editingProj.solution || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, solution: e.target.value })}
                  placeholder="How the engineering solution solved the core problem..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">My Contribution</label>
                <textarea
                  rows={2}
                  value={editingProj.myContribution || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, myContribution: e.target.value })}
                  placeholder="Key modules, APIs, or leadership responsibilities you owned..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-semibold block">Technologies (comma separated)</label>
                <input
                  type="text"
                  value={projTechCsv}
                  onChange={(e) => setProjTechCsv(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Core Features (one per line)</label>
                <textarea
                  rows={3}
                  value={projFeaturesLines}
                  onChange={(e) => setProjFeaturesLines(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Gallery Image URLs (one URL per line)</label>
                <textarea
                  rows={3}
                  value={projGalleryLines}
                  onChange={(e) => setProjGalleryLines(e.target.value)}
                  placeholder="https://... or /assets/..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">SEO Title Override (optional)</label>
                <input
                  type="text"
                  value={editingProj.seoTitle || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, seoTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">SEO Meta Description (optional)</label>
                <input
                  type="text"
                  value={editingProj.seoDescription || ''}
                  onChange={(e) => setEditingProj({ ...editingProj, seoDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="flex items-center gap-4 md:col-span-2">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProj.featured}
                    onChange={(e) => setEditingProj({ ...editingProj, featured: e.target.checked })}
                  />
                  <span className="font-medium">Feature prominently</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <span className="font-medium">Order:</span>
                  <input
                    type="number"
                    value={editingProj.displayOrder}
                    onChange={(e) => setEditingProj({ ...editingProj, displayOrder: Number(e.target.value) || 1 })}
                    className="w-16 px-2 py-1 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={busyId === 'save_project'}
                className="theme-btn-primary px-5 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{busyId === 'save_project' ? 'Saving...' : 'Save Project'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {filteredProjects.map((p, idx) => {
            const dragEnabled = sortMode === 'order' && search === '' && statusFilter === 'all' && !busyId;
            return (
            <div
              key={p.id}
              draggable={dragEnabled}
              onDragStart={() => setDragProjIndex(idx)}
              onDragOver={(e) => {
                if (dragEnabled) e.preventDefault();
              }}
              onDrop={() => {
                if (dragEnabled && dragProjIndex !== null && dragProjIndex !== idx) {
                  void handleDragReorderList('cmsProjects', 'projects', filteredProjects, dragProjIndex, idx);
                }
                setDragProjIndex(null);
              }}
              onDragEnd={() => setDragProjIndex(null)}
              className={`theme-card-surface rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-opacity ${
                dragProjIndex === idx ? 'opacity-65 border-indigo-500' : ''
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                {dragEnabled && (
                  <span
                    className="mt-1 text-slate-400 cursor-grab active:cursor-grabbing shrink-0"
                    title="Drag to reorder project"
                  >
                    <GripVertical className="w-4 h-4" />
                  </span>
                )}
                <input
                  type="checkbox"
                  aria-label={`Select ${p.title}`}
                  checked={selectedIds.has(p.id)}
                  onChange={() => toggleSelect(p.id)}
                  className="mt-1 cursor-pointer"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="font-bold text-slate-900 dark:text-white text-sm font-sans">{p.title}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-indigo-700 dark:text-indigo-400">{p.ownership}</span>
                    <span className="text-slate-400">·</span>
                    <span className={p.status === 'published' ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                      {p.status}
                    </span>
                    {p.featured && (
                      <>
                        <span className="text-slate-400">·</span>
                        <span className="text-cyan-700 dark:text-cyan-400">Featured</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{p.tagline}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {sortMode === 'order' && search === '' && statusFilter === 'all' && (
                  <>
                    <button type="button" disabled={idx === 0 || Boolean(busyId)} onClick={() => handleMoveItem('cmsProjects', 'projects', filteredProjects, idx, -1)} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer" aria-label={`Move ${p.title} up`}>
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" disabled={idx === filteredProjects.length - 1 || Boolean(busyId)} onClick={() => handleMoveItem('cmsProjects', 'projects', filteredProjects, idx, 1)} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40 cursor-pointer" aria-label={`Move ${p.title} down`}>
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <select
                  aria-label={`Change status for ${p.title}`}
                  value={p.status}
                  onChange={(e) => handleQuickStatus('cmsProjects', p.id, p as unknown as Record<string, unknown>, 'projects', e.target.value as ContentStatus)}
                  className="px-2 py-1 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleDuplicate('cmsProjects', 'projects', p, 'proj')}
                  aria-label={`Duplicate ${p.title}`}
                  title="Duplicate Project"
                  className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => selectProjectToEdit(p)} className="theme-btn-secondary px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsProjects',
                      docId: p.id,
                      collectionKey: 'projects',
                      title: p.title,
                      summary: p.tagline,
                      payload: p as unknown as Record<string, unknown>,
                    })
                  }
                  aria-label={`Delete ${p.title}`}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: GITHUB SYNC ====================
  if (activeTab === 'github') {
    const logs = dataset.githubSyncLogs.length > 0 ? dataset.githubSyncLogs : githubDiag?.history || [];
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Github className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>GitHub Sync Engine (@SHUBHAMBANSAL58)</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Official GitHub REST API with ETag caching. Free tier safe (60 req/hr unauthenticated or 5,000 req/hr with GITHUB_TOKEN).
            </p>
          </div>
          <button
            type="button"
            disabled={syncingGithub}
            onClick={handleTriggerGithubSync}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${syncingGithub ? 'animate-spin' : ''}`} />
            <span>{syncingGithub ? 'Syncing GitHub...' : 'Sync GitHub Now'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="theme-card-surface p-4 rounded-xl">
            <span className="text-[11px] font-mono text-slate-500 block">Token Mode</span>
            <span className="text-sm font-bold mt-1 block">{githubDiag?.usingToken ? 'PAT Authenticated' : 'Public ETag Cache'}</span>
          </div>
          <div className="theme-card-surface p-4 rounded-xl">
            <span className="text-[11px] font-mono text-slate-500 block">Quota Remaining</span>
            <span className="text-sm font-bold font-mono tabular-nums mt-1 block">
              {githubDiag?.rateLimitRemaining ?? '60'} / {githubDiag?.rateLimitLimit ?? '60'}
            </span>
          </div>
          <div className="theme-card-surface p-4 rounded-xl">
            <span className="text-[11px] font-mono text-slate-500 block">Cached Repos</span>
            <span className="text-sm font-bold font-mono tabular-nums mt-1 block">{dataset.githubRepos.length}</span>
          </div>
          <div className="theme-card-surface p-4 rounded-xl">
            <span className="text-[11px] font-mono text-slate-500 block">Last Sync</span>
            <span className="text-xs font-mono mt-1 block truncate">
              {githubDiag?.lastSyncedAt ? githubDiag.lastSyncedAt.slice(0, 19).replace('T', ' ') : 'Ready'}
            </span>
          </div>
        </div>

        {githubSyncSummary && (
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-mono text-emerald-800 dark:text-emerald-300">
            {githubSyncSummary}
          </div>
        )}

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Persisted Repositories</h3>
          {dataset.githubRepos.length === 0 ? (
            <div className="theme-card-surface p-6 rounded-xl text-xs text-slate-600 dark:text-slate-400">
              No repositories persisted in Firestore yet. Click &quot;Sync GitHub Now&quot; to fetch live repositories and save them.
            </div>
          ) : (
            dataset.githubRepos.map((repo) => (
              <div key={repo.repoName} className="theme-card-surface p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="font-bold text-slate-900 dark:text-white font-sans text-sm">{repo.repoName}</span>
                    <span className="text-slate-400">·</span>
                    <span>{repo.language}</span>
                    <span className="text-slate-400">·</span>
                    <span className="tabular-nums">{repo.stars} stars</span>
                    {repo.unavailable && (
                      <span className="text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Unavailable
                      </span>
                    )}
                    {repo.isLinkedToProject && (
                      <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                        <Link2 className="w-3 h-3" /> Linked ({repo.linkedProjectId})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{repo.description}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!repo.isLinkedToProject && (
                    <button
                      type="button"
                      disabled={busyId === `imp_${repo.repoName}`}
                      onClick={() => handleImportRepoAsProject(repo)}
                      className="theme-btn-cyan px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Import as Draft Project
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === `repo_${repo.repoName}`}
                    onClick={() => handleToggleRepoFlag(repo, 'hidden')}
                    className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    {repo.hidden ? 'Hidden (Show)' : 'Visible (Hide)'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {logs.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Sync History</h3>
            <div className="theme-card-surface rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Summary</th>
                    <th className="p-3">Quota Left</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {logs.slice(0, 8).map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 whitespace-nowrap">{l.syncedAt.slice(0, 19).replace('T', ' ')}</td>
                      <td className="p-3">{l.status}</td>
                      <td className="p-3">{l.message}</td>
                      <td className="p-3 tabular-nums">{l.rateLimitRemaining ?? 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== TAB: LINKEDIN UPDATES ====================
  if (activeTab === 'linkedin') {
    const filteredLi = filterAndSort(
      dataset.linkedinUpdates,
      (p) => p.title,
      (p) => `${p.title} ${p.summary} ${p.publishedDate}`
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Linkedin className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>LinkedIn Updates Manager ({dataset.linkedinUpdates.length})</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Curate verified LinkedIn post highlights, attach official LinkedIn embed URLs, or link posts to featured projects.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingLinkedin({
                id: `li_${Date.now()}`,
                postUrl: dataset.siteConfig.linkedin,
                title: '',
                summary: '',
                publishedDate: new Date().toISOString().slice(0, 10),
                useOfficialEmbed: false,
                featured: false,
                status: 'draft',
                displayOrder: dataset.linkedinUpdates.length + 1,
              });
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add LinkedIn Update</span>
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-3">
          <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block text-slate-900 dark:text-white">Official LinkedIn API &amp; Embed Capability Notice</span>
            <span>
              {linkedinApiInfo?.explanation ||
                'LinkedIn does not allow zero-cost public scraping or unrestricted personal feed API pulls without Marketing/Community OAuth approval. This CMS provides clean curation plus safe official embed rendering.'}
            </span>
          </div>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredLi.length}
          allSelected={filteredLi.length > 0 && filteredLi.every((p) => selectedIds.has(p.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredLi.every((p) => selectedIds.has(p.id))
                ? new Set()
                : new Set(filteredLi.map((p) => p.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsLinkedinUpdates',
              'linkedinUpdates',
              dataset.linkedinUpdates as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsLinkedinUpdates',
              'linkedinUpdates',
              dataset.linkedinUpdates as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingLinkedin && (
          <form onSubmit={handleSaveLinkedin} className="theme-card-surface rounded-2xl p-6 space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-semibold block">Headline / Post Title *</label>
                <input
                  type="text"
                  required
                  value={editingLinkedin.title}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">LinkedIn Post URL *</label>
                <input
                  type="url"
                  required
                  value={editingLinkedin.postUrl}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, postUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Published Date</label>
                <input
                  type="text"
                  value={editingLinkedin.publishedDate}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, publishedDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold block">Related Project (optional)</label>
                <select
                  value={editingLinkedin.relatedProjectId || ''}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, relatedProjectId: e.target.value || undefined })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                >
                  <option value="">None</option>
                  {dataset.projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 md:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold">Summary Excerpt *</label>
                  <button
                    type="button"
                    onClick={() =>
                      handleAiPolish('linkedin', editingLinkedin.title, editingLinkedin.summary, [], (text) =>
                        setEditingLinkedin({ ...editingLinkedin, summary: text })
                      )
                    }
                    className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI Polish Summary</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  required
                  value={editingLinkedin.summary}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                />
              </div>
              <div className="flex flex-wrap items-center gap-4 md:col-span-2">
                <select
                  value={editingLinkedin.status}
                  onChange={(e) => setEditingLinkedin({ ...editingLinkedin, status: e.target.value as ContentStatus })}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingLinkedin.featured}
                    onChange={(e) => setEditingLinkedin({ ...editingLinkedin, featured: e.target.checked })}
                  />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingLinkedin.useOfficialEmbed}
                    onChange={(e) => setEditingLinkedin({ ...editingLinkedin, useOfficialEmbed: e.target.checked })}
                  />
                  <span>Render official LinkedIn embed iframe</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingLinkedin(null);
                  onDirtyChange?.(false);
                }}
                className="theme-btn-secondary px-4 py-2 text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="theme-btn-primary px-5 py-2 text-xs font-semibold rounded-lg cursor-pointer">
                Save LinkedIn Post
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {filteredLi.map((post) => (
            <div key={post.id} className="theme-card-surface p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <input type="checkbox" checked={selectedIds.has(post.id)} onChange={() => toggleSelect(post.id)} className="mt-1 cursor-pointer" />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="font-bold text-slate-900 dark:text-white font-sans text-sm">{post.title}</span>
                    <span className="text-slate-400">·</span>
                    <span>{post.publishedDate}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{post.status}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">{post.summary}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a href={post.postUrl} target="_blank" rel="noreferrer" className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-indigo-600" aria-label={`Open ${post.title}`}>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button type="button" onClick={() => handleDuplicate('cmsLinkedinUpdates', 'linkedinUpdates', post, 'li')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${post.title}`}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => { setEditingLinkedin({ ...post }); onDirtyChange?.(true); }} className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsLinkedinUpdates',
                      docId: post.id,
                      collectionKey: 'linkedinUpdates',
                      title: post.title,
                      summary: post.summary,
                      payload: post as unknown as Record<string, unknown>,
                    })
                  }
                  aria-label={`Delete ${post.title}`}
                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: ACTIVITY FEED ====================
  if (activeTab === 'activity') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Unified Activity Feed ({dataset.activityFeed.length} explicit events)</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Custom timeline announcements saved here merge with GitHub repos, LinkedIn posts, projects, achievements, and certifications.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingActivity({
                id: `act_${Date.now()}`,
                sourceType: 'milestone',
                verifiedSource: false,
                title: '',
                summary: '',
                occurredAt: new Date().toISOString().slice(0, 10),
                status: 'published',
              });
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Activity Event</span>
          </button>
        </div>

        {editingActivity && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertCmsDoc('cmsActivityFeed', editingActivity.id, editingActivity as unknown as Record<string, unknown>);
              setEditingActivity(null);
              onDirtyChange?.(false);
              await onReload();
              onNotify('success', 'Saved activity event.');
            }}
            className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Event Title *"
                value={editingActivity.title}
                onChange={(e) => setEditingActivity({ ...editingActivity, title: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
              <input
                type="text"
                required
                placeholder="Date (e.g. 2026-03-01)"
                value={editingActivity.occurredAt}
                onChange={(e) => setEditingActivity({ ...editingActivity, occurredAt: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
              <input
                type="url"
                placeholder="External Link (optional)"
                value={editingActivity.externalUrl || ''}
                onChange={(e) => setEditingActivity({ ...editingActivity, externalUrl: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2"
              />
              <textarea
                rows={2}
                required
                placeholder="Summary *"
                value={editingActivity.summary}
                onChange={(e) => setEditingActivity({ ...editingActivity, summary: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingActivity(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="theme-btn-primary px-4 py-2 rounded-lg font-semibold cursor-pointer">
                Save Event
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {dataset.activityFeed.map((ev) => (
            <div key={ev.id} className="theme-card-surface p-4 rounded-xl flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{ev.title}</div>
                <div className="text-xs font-mono text-slate-500">{ev.sourceType} · {ev.occurredAt} · {ev.status}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPendingDelete({
                    colName: 'cmsActivityFeed',
                    docId: ev.id,
                    collectionKey: 'activityFeed',
                    title: ev.title,
                    summary: ev.summary,
                    payload: ev as unknown as Record<string, unknown>,
                  })
                }
                className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: ACHIEVEMENTS ====================
  if (activeTab === 'achievements') {
    const filteredAch = filterAndSort(
      dataset.achievements,
      (a) => a.title,
      (a) => `${a.title} ${a.issuerOrEvent} ${a.category} ${a.description}`
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Achievements Manager ({dataset.achievements.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingAchievement({
                id: `ach_${Date.now()}`,
                title: '',
                issuerOrEvent: '',
                date: '2026',
                category: 'Hackathon',
                description: '',
                featured: false,
                displayOrder: dataset.achievements.length + 1,
                status: 'draft',
              });
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Achievement</span>
          </button>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredAch.length}
          allSelected={filteredAch.length > 0 && filteredAch.every((a) => selectedIds.has(a.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredAch.every((a) => selectedIds.has(a.id))
                ? new Set()
                : new Set(filteredAch.map((a) => a.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsAchievements',
              'achievements',
              dataset.achievements as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsAchievements',
              'achievements',
              dataset.achievements as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingAchievement && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertCmsDoc('cmsAchievements', editingAchievement.id, editingAchievement as unknown as Record<string, unknown>, 'achievements', dataset.siteConfig);
              setEditingAchievement(null);
              onDirtyChange?.(false);
              await onReload();
              onNotify('success', 'Saved achievement.');
            }}
            className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" required placeholder="Achievement Title *" value={editingAchievement.title} onChange={(e) => setEditingAchievement({ ...editingAchievement, title: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" required placeholder="Issuer or Event *" value={editingAchievement.issuerOrEvent} onChange={(e) => setEditingAchievement({ ...editingAchievement, issuerOrEvent: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" placeholder="Date" value={editingAchievement.date} onChange={(e) => setEditingAchievement({ ...editingAchievement, date: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <select
                value={editingAchievement.category}
                onChange={(e) => setEditingAchievement({ ...editingAchievement, category: e.target.value as CmsAchievement['category'] })}
                className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {['Hackathon', 'Competition', 'Academic', 'Open Source', 'Leadership', 'Recognition'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input type="url" placeholder="Proof URL (optional)" value={editingAchievement.proofUrl || ''} onChange={(e) => setEditingAchievement({ ...editingAchievement, proofUrl: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
              <textarea rows={3} required placeholder="Description *" value={editingAchievement.description} onChange={(e) => setEditingAchievement({ ...editingAchievement, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
              <div className="flex items-center gap-4 md:col-span-2">
                <select value={editingAchievement.status} onChange={(e) => setEditingAchievement({ ...editingAchievement, status: e.target.value as ContentStatus })} className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={editingAchievement.featured} onChange={(e) => setEditingAchievement({ ...editingAchievement, featured: e.target.checked })} />
                  <span>Featured</span>
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingAchievement(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
              <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer">Save Achievement</button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {filteredAch.map((a) => (
            <div key={a.id} className="theme-card-surface p-4 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={selectedIds.has(a.id)} onChange={() => toggleSelect(a.id)} className="mt-1 cursor-pointer" />
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{a.title}</div>
                  <div className="text-xs font-mono text-slate-500">{a.issuerOrEvent} · {a.category} · {a.status}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => handleDuplicate('cmsAchievements', 'achievements', a, 'ach')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${a.title}`}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => { setEditingAchievement({ ...a }); onDirtyChange?.(true); }} className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer">Edit</button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsAchievements',
                      docId: a.id,
                      collectionKey: 'achievements',
                      title: a.title,
                      summary: a.description,
                      payload: a as unknown as Record<string, unknown>,
                    })
                  }
                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: CERTIFICATIONS ====================
  if (activeTab === 'certifications') {
    const filteredCerts = filterAndSort(
      dataset.certifications,
      (c) => c.title,
      (c) => `${c.title} ${c.issuer} ${c.description} ${c.credentialId || ''}`
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Certifications Manager ({dataset.certifications.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingCert({
                id: `cert_${Date.now()}`,
                title: '',
                issuer: '',
                description: '',
                skillsGained: [],
                verificationUrl: '',
                credentialId: '',
                certificateImageUrl: '',
                documentUrl: '',
                date: '2026',
                status: 'draft',
                displayOrder: dataset.certifications.length + 1,
                featured: false,
              });
              setCertSkillsCsv('');
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Certification</span>
          </button>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredCerts.length}
          allSelected={filteredCerts.length > 0 && filteredCerts.every((c) => selectedIds.has(c.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredCerts.every((c) => selectedIds.has(c.id))
                ? new Set()
                : new Set(filteredCerts.map((c) => c.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsCertifications',
              'certifications',
              dataset.certifications as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsCertifications',
              'certifications',
              dataset.certifications as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingCert && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertCmsDoc(
                'cmsCertifications',
                editingCert.id,
                {
                  ...editingCert,
                  skillsGained: certSkillsCsv.split(',').map((s) => s.trim()).filter(Boolean),
                },
                'certifications',
                dataset.siteConfig
              );
              setEditingCert(null);
              onDirtyChange?.(false);
              await onReload();
              onNotify('success', 'Saved certification.');
            }}
            className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" required placeholder="Certificate Title *" value={editingCert.title} onChange={(e) => setEditingCert({ ...editingCert, title: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" required placeholder="Issuer *" value={editingCert.issuer} onChange={(e) => setEditingCert({ ...editingCert, issuer: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" placeholder="Credential ID (optional)" value={editingCert.credentialId || ''} onChange={(e) => setEditingCert({ ...editingCert, credentialId: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono" />
              <input type="text" placeholder="Issue Date (e.g. Feb 2026)" value={editingCert.date || ''} onChange={(e) => setEditingCert({ ...editingCert, date: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="url" placeholder="Verification URL" value={editingCert.verificationUrl || ''} onChange={(e) => setEditingCert({ ...editingCert, verificationUrl: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <select value={editingCert.status} onChange={(e) => setEditingCert({ ...editingCert, status: e.target.value as ContentStatus })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input type="url" placeholder="Certificate Image URL (optional)" value={editingCert.certificateImageUrl || ''} onChange={(e) => setEditingCert({ ...editingCert, certificateImageUrl: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono" />
              <input type="url" placeholder="Certificate PDF / Document URL (optional)" value={editingCert.documentUrl || ''} onChange={(e) => setEditingCert({ ...editingCert, documentUrl: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono" />
              <input type="text" placeholder="Skills Gained (comma separated)" value={certSkillsCsv} onChange={(e) => setCertSkillsCsv(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
              <textarea rows={2} required placeholder="Description *" value={editingCert.description} onChange={(e) => setEditingCert({ ...editingCert, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingCert(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
              <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer">Save Certification</button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {filteredCerts.map((c) => (
            <div key={c.id} className="theme-card-surface p-4 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={selectedIds.has(c.id)} onChange={() => toggleSelect(c.id)} className="mt-1 cursor-pointer" />
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</div>
                  <div className="text-xs font-mono text-slate-500">
                    {c.issuer} {c.credentialId ? `· ID: ${c.credentialId}` : ''} · {c.status}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => handleDuplicate('cmsCertifications', 'certifications', c, 'cert')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${c.title}`}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCert({ ...c });
                    setCertSkillsCsv(c.skillsGained.join(', '));
                    onDirtyChange?.(true);
                  }}
                  className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsCertifications',
                      docId: c.id,
                      collectionKey: 'certifications',
                      title: c.title,
                      summary: c.issuer,
                      payload: c as unknown as Record<string, unknown>,
                    })
                  }
                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: EXPERIENCE ====================
  if (activeTab === 'experience') {
    const filteredExps = filterAndSort(
      dataset.experiences,
      (ex) => ex.role,
      (ex) => `${ex.role} ${ex.organization} ${ex.description}`
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Experience &amp; Internships ({dataset.experiences.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingExp({
                id: `exp_${Date.now()}`,
                organization: '',
                role: '',
                period: '2026',
                type: 'Internship',
                description: '',
                responsibilities: [],
                technologies: [],
                verifiedStatus: 'Verified Role',
                status: 'draft',
                displayOrder: dataset.experiences.length + 1,
              });
              setExpTechCsv('');
              setExpRespLines('');
              setExpLinksLines('');
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Experience</span>
          </button>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredExps.length}
          allSelected={filteredExps.length > 0 && filteredExps.every((ex) => selectedIds.has(ex.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredExps.every((ex) => selectedIds.has(ex.id))
                ? new Set()
                : new Set(filteredExps.map((ex) => ex.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsExperiences',
              'experiences',
              dataset.experiences as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsExperiences',
              'experiences',
              dataset.experiences as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingExp && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertCmsDoc(
                'cmsExperiences',
                editingExp.id,
                {
                  ...editingExp,
                  technologies: expTechCsv.split(',').map((t) => t.trim()).filter(Boolean),
                  responsibilities: expRespLines.split('\n').map((r) => r.trim()).filter(Boolean),
                  supportingUrls: parseLinkLines(expLinksLines),
                },
                'experiences',
                dataset.siteConfig
              );
              setEditingExp(null);
              onDirtyChange?.(false);
              await onReload();
              onNotify('success', 'Saved experience.');
            }}
            className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" required placeholder="Organization *" value={editingExp.organization} onChange={(e) => setEditingExp({ ...editingExp, organization: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" required placeholder="Role Title *" value={editingExp.role} onChange={(e) => setEditingExp({ ...editingExp, role: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" placeholder="Period" value={editingExp.period} onChange={(e) => setEditingExp({ ...editingExp, period: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <select value={editingExp.status} onChange={(e) => setEditingExp({ ...editingExp, status: e.target.value as ContentStatus })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input type="text" placeholder="Technologies (comma separated)" value={expTechCsv} onChange={(e) => setExpTechCsv(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
              <textarea rows={2} required placeholder="Overview *" value={editingExp.description} onChange={(e) => setEditingExp({ ...editingExp, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
              <textarea rows={3} placeholder="Responsibilities (one per line)" value={expRespLines} onChange={(e) => setExpRespLines(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <textarea rows={3} placeholder="Supporting Links (Label | https://... per line)" value={expLinksLines} onChange={(e) => setExpLinksLines(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingExp(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
              <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer">Save Experience</button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {filteredExps.map((ex) => (
            <div key={ex.id} className="theme-card-surface p-4 rounded-xl flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <input type="checkbox" checked={selectedIds.has(ex.id)} onChange={() => toggleSelect(ex.id)} className="mt-1 cursor-pointer" />
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{ex.role} — {ex.organization}</div>
                  <div className="text-xs font-mono text-slate-500">{ex.period} · {ex.status}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => handleDuplicate('cmsExperiences', 'experiences', ex, 'exp')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${ex.role}`}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingExp({ ...ex });
                    setExpTechCsv(ex.technologies.join(', '));
                    setExpRespLines(ex.responsibilities.join('\n'));
                    setExpLinksLines(formatLinkLines(ex.supportingUrls));
                    onDirtyChange?.(true);
                  }}
                  className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsExperiences',
                      docId: ex.id,
                      collectionKey: 'experiences',
                      title: `${ex.role} @ ${ex.organization}`,
                      summary: ex.period,
                      payload: ex as unknown as Record<string, unknown>,
                    })
                  }
                  className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: SKILLS ====================
  if (activeTab === 'skills') {
    const filteredSkills = filterAndSort(
      dataset.skills,
      (sk) => sk.name,
      (sk) => `${sk.name} ${sk.categoryTitle} ${sk.description}`
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Code2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Skills Manager ({dataset.skills.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setEditingSkill({
                id: `skill_${Date.now()}`,
                categoryTitle: 'Frontend Development',
                name: '',
                description: '',
                displayOrder: dataset.skills.length + 1,
                status: 'published',
              });
              onDirtyChange?.(true);
            }}
            className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Skill</span>
          </button>
        </div>

        <AdminListToolbar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          selectedCount={selectedIds.size}
          totalFilteredCount={filteredSkills.length}
          allSelected={filteredSkills.length > 0 && filteredSkills.every((s) => selectedIds.has(s.id))}
          onToggleSelectAll={() =>
            setSelectedIds(
              filteredSkills.every((s) => selectedIds.has(s.id))
                ? new Set()
                : new Set(filteredSkills.map((s) => s.id))
            )
          }
          onBulkPublish={() =>
            handleBulkStatusChange(
              'cmsSkills',
              'skills',
              dataset.skills as unknown as Array<Record<string, unknown> & { id: string }>,
              'published'
            )
          }
          onBulkHide={() =>
            handleBulkStatusChange(
              'cmsSkills',
              'skills',
              dataset.skills as unknown as Array<Record<string, unknown> & { id: string }>,
              'hidden'
            )
          }
          busy={Boolean(busyId)}
        />

        {editingSkill && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertCmsDoc('cmsSkills', editingSkill.id, editingSkill as unknown as Record<string, unknown>, 'skills', dataset.siteConfig);
              setEditingSkill(null);
              onDirtyChange?.(false);
              await onReload();
              onNotify('success', 'Saved skill.');
            }}
            className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input type="text" required placeholder="Category (e.g. Frontend Development) *" value={editingSkill.categoryTitle} onChange={(e) => setEditingSkill({ ...editingSkill, categoryTitle: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <input type="text" required placeholder="Skill Name *" value={editingSkill.name} onChange={(e) => setEditingSkill({ ...editingSkill, name: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
              <select value={editingSkill.status} onChange={(e) => setEditingSkill({ ...editingSkill, status: e.target.value as ContentStatus })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input type="text" required placeholder="Short practical description *" value={editingSkill.description} onChange={(e) => setEditingSkill({ ...editingSkill, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-3" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => { setEditingSkill(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
              <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer">Save Skill</button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredSkills.map((sk) => (
            <div key={sk.id} className="theme-card-surface p-3.5 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <input type="checkbox" checked={selectedIds.has(sk.id)} onChange={() => toggleSelect(sk.id)} className="mt-1 cursor-pointer" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{sk.name}</div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">{sk.categoryTitle} · {sk.status}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => handleDuplicate('cmsSkills', 'skills', sk, 'skill')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${sk.name}`}>
                  <Copy className="w-3 h-3" />
                </button>
                <button type="button" onClick={() => { setEditingSkill({ ...sk }); onDirtyChange?.(true); }} className="theme-btn-secondary px-2.5 py-1 text-xs rounded-lg cursor-pointer">Edit</button>
                <button
                  type="button"
                  onClick={() =>
                    setPendingDelete({
                      colName: 'cmsSkills',
                      docId: sk.id,
                      collectionKey: 'skills',
                      title: sk.name,
                      summary: sk.categoryTitle,
                      payload: sk as unknown as Record<string, unknown>,
                    })
                  }
                  className="p-1.5 text-rose-600 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        {confirmModalEl}
      </div>
    );
  }

  // ==================== TAB: EDUCATION ====================
  const filteredEdu = filterAndSort(
    dataset.education,
    (ed) => ed.degree,
    (ed) => `${ed.degree} ${ed.institution} ${ed.department || ''} ${ed.period}`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>Education Manager ({dataset.education.length})</span>
        </h2>
        <button
          type="button"
          onClick={() => {
            setEditingEdu({
              id: `edu_${Date.now()}`,
              degree: '',
              institution: '',
              affiliation: '',
              department: '',
              academicYear: '',
              startDate: '',
              endDate: '',
              description: '',
              period: '',
              status: 'published',
              statusLabel: 'Currently Pursuing',
              score: '',
              highlights: [],
              links: [],
              displayOrder: dataset.education.length + 1,
            });
            setEduHighlightsLines('');
            setEduLinksLines('');
            onDirtyChange?.(true);
          }}
          className="theme-btn-primary px-4 py-2 text-xs font-semibold rounded-lg gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Education</span>
        </button>
      </div>

      <AdminListToolbar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
        selectedCount={selectedIds.size}
        totalFilteredCount={filteredEdu.length}
        allSelected={filteredEdu.length > 0 && filteredEdu.every((e) => selectedIds.has(e.id))}
        onToggleSelectAll={() =>
          setSelectedIds(
            filteredEdu.every((e) => selectedIds.has(e.id))
              ? new Set()
              : new Set(filteredEdu.map((e) => e.id))
          )
        }
        onBulkPublish={() =>
          handleBulkStatusChange(
            'cmsEducation',
            'education',
            dataset.education as unknown as Array<Record<string, unknown> & { id: string }>,
            'published'
          )
        }
        onBulkHide={() =>
          handleBulkStatusChange(
            'cmsEducation',
            'education',
            dataset.education as unknown as Array<Record<string, unknown> & { id: string }>,
            'hidden'
          )
        }
        busy={Boolean(busyId)}
      />

      {editingEdu && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await upsertCmsDoc(
              'cmsEducation',
              editingEdu.id,
              {
                ...editingEdu,
                statusLabel: editingEdu.statusLabel || 'Completed',
                status: editingEdu.status || 'published',
                highlights: eduHighlightsLines.split('\n').map((h) => h.trim()).filter(Boolean),
                links: parseLinkLines(eduLinksLines),
              },
              'education',
              dataset.siteConfig
            );
            setEditingEdu(null);
            onDirtyChange?.(false);
            await onReload();
            onNotify('success', 'Saved education record.');
          }}
          className="theme-card-surface p-6 rounded-2xl space-y-4 text-xs"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" required placeholder="Degree / Program *" value={editingEdu.degree} onChange={(e) => setEditingEdu({ ...editingEdu, degree: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" required placeholder="Institution *" value={editingEdu.institution} onChange={(e) => setEditingEdu({ ...editingEdu, institution: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Department (e.g. Computer Science & Engineering)" value={editingEdu.department || ''} onChange={(e) => setEditingEdu({ ...editingEdu, department: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Academic Year / Semester (e.g. 2nd Year / Sem 4)" value={editingEdu.academicYear || ''} onChange={(e) => setEditingEdu({ ...editingEdu, academicYear: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Start Date (e.g. Aug 2025)" value={editingEdu.startDate || ''} onChange={(e) => setEditingEdu({ ...editingEdu, startDate: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="End Date / Expected (e.g. May 2029)" value={editingEdu.endDate || ''} onChange={(e) => setEditingEdu({ ...editingEdu, endDate: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Display Period (e.g. 2025 – 2029)" value={editingEdu.period} onChange={(e) => setEditingEdu({ ...editingEdu, period: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Academic Status Label (e.g. Currently Pursuing)" value={editingEdu.statusLabel || ''} onChange={(e) => setEditingEdu({ ...editingEdu, statusLabel: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <input type="text" placeholder="Grade / CGPA / Score (optional)" value={editingEdu.score || ''} onChange={(e) => setEditingEdu({ ...editingEdu, score: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <select value={editingEdu.status} onChange={(e) => setEditingEdu({ ...editingEdu, status: e.target.value as ContentStatus })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700">
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <textarea rows={2} placeholder="Academic Description / Coursework Overview" value={editingEdu.description || ''} onChange={(e) => setEditingEdu({ ...editingEdu, description: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 md:col-span-2" />
            <textarea rows={3} placeholder="Highlights (one per line)" value={eduHighlightsLines} onChange={(e) => setEduHighlightsLines(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700" />
            <textarea rows={3} placeholder="Academic / Proof Links (Label | https://... per line)" value={eduLinksLines} onChange={(e) => setEduLinksLines(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setEditingEdu(null); onDirtyChange?.(false); }} className="theme-btn-secondary px-4 py-2 rounded-lg cursor-pointer">Cancel</button>
            <button type="submit" className="theme-btn-primary px-5 py-2 rounded-lg font-semibold cursor-pointer">Save Education</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {filteredEdu.map((ed) => (
          <div key={ed.id} className="theme-card-surface p-4 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <input type="checkbox" checked={selectedIds.has(ed.id)} onChange={() => toggleSelect(ed.id)} className="mt-1 cursor-pointer" />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{ed.degree}</div>
                <div className="text-xs font-mono text-slate-500">
                  {ed.institution} {ed.academicYear ? `· ${ed.academicYear}` : ''} · {ed.period} · {ed.status}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => handleDuplicate('cmsEducation', 'education', ed, 'edu')} className="p-1.5 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" aria-label={`Duplicate ${ed.degree}`}>
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingEdu({ ...ed });
                  setEduHighlightsLines(ed.highlights.join('\n'));
                  setEduLinksLines(formatLinkLines(ed.links));
                  onDirtyChange?.(true);
                }}
                className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() =>
                  setPendingDelete({
                    colName: 'cmsEducation',
                    docId: ed.id,
                    collectionKey: 'education',
                    title: ed.degree,
                    summary: ed.institution,
                    payload: ed as unknown as Record<string, unknown>,
                  })
                }
                className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      {confirmModalEl}
    </div>
  );
};
