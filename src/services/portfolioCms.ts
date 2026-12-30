import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  PERSONAL_INFO,
  PROJECTS,
  EXPERIENCES,
  SKILL_CATEGORIES,
  EDUCATION,
  CERTIFICATIONS,
  JOURNEY_MILESTONES,
  getDerivedPortfolioStats,
} from '../data/portfolioData';
import type {
  AuditActionType,
  CmsAchievement,
  CmsActivityEvent,
  CmsAuditLogEntry,
  CmsCertification,
  CmsContactMessage,
  CmsDesignSettings,
  CmsEducation,
  CmsExperience,
  CmsLinkedInUpdate,
  CmsNavigationConfig,
  CmsPage,
  CmsProject,
  CmsRecycleBinItem,
  CmsSectionBlock,
  CmsSkillItem,
  CmsSnapshot,
  ContactInquiryStatus,
  ContentStatus,
  GithubSyncLogEntry,
  HeroCtaButton,
  NormalizedGithubRepo,
  PortfolioLiveData,
  PortfolioSiteConfig,
  ResumeVersionItem,
  SocialLinkItem,
} from '../types/cms';
import type { SkillCategory } from '../types/portfolio';
import {
  DEFAULT_DESIGN_SETTINGS,
  clampDesignPercentage,
  resolveDesignAnimationIntensity,
  resolveDesignBackgroundMode,
  resolveThreeScenePreset,
} from '../utils/designTokens';
import {
  DEFAULT_CMS_PAGES,
  DEFAULT_NAVIGATION_CONFIG,
  buildDefaultHomeSections,
  buildRecycleBinEntry,
  sanitizeNavigationConfig,
} from '../utils/cmsOwnerHelpers';
import type { ImportPreviewResult } from '../utils/cmsImportExport';
import {
  sanitizeGithubRepoForFirestore,
  sanitizeProjectForFirestore,
  sanitizeSiteConfigForFirestore,
  sanitizeSyncLogForFirestore,
  sanitizeSyncNotificationForFirestore,
  stripUndefinedDeep,
} from '../utils/syncEngine';

import {
  DEFAULT_VISIBLE_SECTIONS,
  DEFAULT_ABOUT_HIGHLIGHTS,
  DEFAULT_HERO_CTAS,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_RESUME_VERSIONS,
  BASELINE_ACHIEVEMENTS,
  BASELINE_LINKEDIN_UPDATES,
  PERMANENTLY_REMOVED_PROJECT_IDS,
  PERMANENTLY_REMOVED_ACHIEVEMENT_IDS,
  isPermanentlyRemovedProjectId,
  isPermanentlyRemovedAchievementId,
  findPurgeableRecycleBinItems,
  getBaselineSiteConfig,
  getBaselineProjects,
  getBaselineSkillsFlat,
  getBaselineExperiences,
  getBaselineEducation,
  getBaselineCertifications,
  groupFlatSkillsToCategories,
  getBaselinePortfolioData,
  PUBLIC_CACHE_KEY,
  PUBLIC_CACHE_TTL_MS,
  invalidatePublicCmsCache,
} from './baselinePortfolio';

export {
  DEFAULT_VISIBLE_SECTIONS,
  DEFAULT_ABOUT_HIGHLIGHTS,
  DEFAULT_HERO_CTAS,
  DEFAULT_SOCIAL_LINKS,
  DEFAULT_RESUME_VERSIONS,
  BASELINE_ACHIEVEMENTS,
  BASELINE_LINKEDIN_UPDATES,
  PERMANENTLY_REMOVED_PROJECT_IDS,
  PERMANENTLY_REMOVED_ACHIEVEMENT_IDS,
  isPermanentlyRemovedProjectId,
  isPermanentlyRemovedAchievementId,
  findPurgeableRecycleBinItems,
  getBaselineSiteConfig,
  getBaselineProjects,
  getBaselineSkillsFlat,
  getBaselineExperiences,
  getBaselineEducation,
  getBaselineCertifications,
  groupFlatSkillsToCategories,
  getBaselinePortfolioData,
  PUBLIC_CACHE_KEY,
  PUBLIC_CACHE_TTL_MS,
  invalidatePublicCmsCache,
};

function mergePermanentSuppressedIds(
  suppressedIds: Record<string, string[]> | undefined
): Record<string, string[]> {
  const base = suppressedIds && typeof suppressedIds === 'object' ? suppressedIds : {};
  return {
    ...base,
    projects: Array.from(
      new Set([...(Array.isArray(base.projects) ? base.projects : []), ...PERMANENTLY_REMOVED_PROJECT_IDS])
    ),
    achievements: Array.from(
      new Set([
        ...(Array.isArray(base.achievements) ? base.achievements : []),
        ...PERMANENTLY_REMOVED_ACHIEVEMENT_IDS,
      ])
    ),
  };
}

function syncDynamicProjectStat(
  stats: Array<{ label: string; value: string }> | undefined,
  projectsCount: number
): Array<{ label: string; value: string }> {
  const list = Array.isArray(stats) && stats.length > 0 ? stats : getDerivedPortfolioStats({ projectsCount });
  let updated = false;
  const next = list.map((entry) => {
    if (entry.label.toLowerCase().includes('featured case studies')) {
      updated = true;
      return { ...entry, value: String(projectsCount) };
    }
    return entry;
  });
  return updated ? next : list;
}

function mergeItems<T extends { id: string; displayOrder?: number }>(
  cmsItems: T[],
  baselineItems: T[],
  collectionKey: string,
  seededCollections: string[],
  suppressedIds: Record<string, string[]>,
  enforceSuppressionOnCms = false
): T[] {
  const suppressed = new Set(Array.isArray(suppressedIds[collectionKey]) ? suppressedIds[collectionKey] : []);
  if (seededCollections.includes(collectionKey)) {
    const filtered = enforceSuppressionOnCms
      ? cmsItems.filter((item) => !suppressed.has(item.id))
      : cmsItems;
    return [...filtered].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  }
  const byId = new Map<string, T>();
  for (const item of baselineItems) {
    if (!suppressed.has(item.id)) byId.set(item.id, item);
  }
  for (const cmsItem of cmsItems) {
    if (enforceSuppressionOnCms && suppressed.has(cmsItem.id)) continue;
    byId.set(cmsItem.id, cmsItem);
  }
  return Array.from(byId.values()).sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}

let inFlightPublicCmsPromise: Promise<PortfolioLiveData> | null = null;

export async function fetchPublishedPortfolioCms(forceRefresh = false): Promise<PortfolioLiveData> {
  const baseline = getBaselinePortfolioData();

  if (!forceRefresh && typeof window !== 'undefined') {
    try {
      const raw = sessionStorage.getItem(PUBLIC_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { expiresAt: number; data: PortfolioLiveData };
        if (parsed && parsed.expiresAt > Date.now() && parsed.data) {
          return parsed.data;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
    if (inFlightPublicCmsPromise) {
      return inFlightPublicCmsPromise;
    }
  }

  const runFetch = (async (): Promise<PortfolioLiveData> => {
  try {
    const [
      siteCfgSnap,
      designSnap,
      navSnap,
      pagesSnap,
      sectionsSnap,
      projectsSnap,
      skillsSnap,
      expSnap,
      eduSnap,
      certSnap,
      achSnap,
      liSnap,
      actSnap,
    ] = await Promise.allSettled([
      getDoc(doc(db, 'cmsSiteConfig', 'main')),
      getDoc(doc(db, 'cmsDesignSettings', 'main')),
      getDoc(doc(db, 'cmsNavigation', 'main')),
      getDocs(query(collection(db, 'cmsPages'), where('status', '==', 'published'), limit(30))),
      getDocs(query(collection(db, 'cmsSections'), where('status', '==', 'published'), limit(100))),
      getDocs(query(collection(db, 'cmsProjects'), where('status', '==', 'published'), limit(50))),
      getDocs(query(collection(db, 'cmsSkills'), where('status', '==', 'published'), limit(120))),
      getDocs(query(collection(db, 'cmsExperiences'), where('status', '==', 'published'), limit(50))),
      getDocs(query(collection(db, 'cmsEducation'), where('status', '==', 'published'), limit(30))),
      getDocs(query(collection(db, 'cmsCertifications'), where('status', '==', 'published'), limit(50))),
      getDocs(query(collection(db, 'cmsAchievements'), where('status', '==', 'published'), limit(50))),
      getDocs(query(collection(db, 'cmsLinkedinUpdates'), where('status', '==', 'published'), limit(50))),
      getDocs(query(collection(db, 'cmsActivityFeed'), where('status', '==', 'published'), limit(60))),
    ]);

    const configData =
      siteCfgSnap.status === 'fulfilled' && siteCfgSnap.value.exists()
        ? (siteCfgSnap.value.data() as Partial<PortfolioSiteConfig>)
        : {};

    const isLegacyHeroPlaceholder =
      !configData.heroImage ||
      configData.heroImage.includes('hero_developer_visual_1793725439038.jpg');

    const isLegacyFocusStack =
      Array.isArray(configData.heroFocusStack) &&
      configData.heroFocusStack.length === 4 &&
      configData.heroFocusStack.join('|') === 'React.js|Node.js|MongoDB|Python';

    const mergedProfile: PortfolioSiteConfig = {
      ...baseline.profile,
      ...configData,
      heroImage: isLegacyHeroPlaceholder ? baseline.profile.heroImage : configData.heroImage!,
      heroFocusStack: isLegacyFocusStack
        ? baseline.profile.heroFocusStack
        : configData.heroFocusStack || baseline.profile.heroFocusStack,
      visibleSections: {
        ...DEFAULT_VISIBLE_SECTIONS,
        ...(configData.visibleSections || {}),
      },
      seededCollections: Array.isArray(configData.seededCollections) ? configData.seededCollections : [],
      suppressedIds: mergePermanentSuppressedIds(
        configData.suppressedIds && typeof configData.suppressedIds === 'object'
          ? configData.suppressedIds
          : baseline.profile.suppressedIds
      ),
    };

    const rawDesign: CmsDesignSettings = {
      ...DEFAULT_DESIGN_SETTINGS,
      ...(designSnap.status === 'fulfilled' && designSnap.value.exists()
        ? (designSnap.value.data() as Partial<CmsDesignSettings>)
        : {}),
    };
    const designSettings: CmsDesignSettings = {
      ...rawDesign,
      animationIntensity: resolveDesignAnimationIntensity(rawDesign),
      backgroundMode: resolveDesignBackgroundMode(rawDesign),
    };

    const navigation: CmsNavigationConfig =
      navSnap.status === 'fulfilled' && navSnap.value.exists()
        ? sanitizeNavigationConfig(navSnap.value.data() as CmsNavigationConfig)
        : baseline.navigation;

    const seeded = mergedProfile.seededCollections;
    const suppressed = mergedProfile.suppressedIds;

    const cmsPages =
      pagesSnap.status === 'fulfilled'
        ? pagesSnap.value.docs.map((d) => ({ ...(d.data() as CmsPage), id: d.id }))
        : [];
    const cmsSections =
      sectionsSnap.status === 'fulfilled'
        ? sectionsSnap.value.docs.map((d) => ({ ...(d.data() as CmsSectionBlock), id: d.id }))
        : [];
    const cmsProjects =
      projectsSnap.status === 'fulfilled'
        ? projectsSnap.value.docs.map((d) => ({ ...(d.data() as CmsProject), id: d.id }))
        : [];
    const cmsSkills =
      skillsSnap.status === 'fulfilled'
        ? skillsSnap.value.docs.map((d) => ({ ...(d.data() as CmsSkillItem), id: d.id }))
        : [];
    const cmsExps =
      expSnap.status === 'fulfilled'
        ? expSnap.value.docs.map((d) => ({ ...(d.data() as CmsExperience), id: d.id }))
        : [];
    const cmsEdu =
      eduSnap.status === 'fulfilled'
        ? eduSnap.value.docs.map((d) => {
            const raw = d.data() as CmsEducation & { statusLabel?: string };
            return {
              ...raw,
              id: d.id,
              status: (['draft', 'published', 'hidden', 'archived'].includes(String(raw.status))
                ? raw.status
                : 'published') as CmsEducation['status'],
              statusLabel:
                raw.statusLabel ||
                (['draft', 'published', 'hidden', 'archived'].includes(String(raw.status))
                  ? 'Completed'
                  : raw.status),
            };
          })
        : [];
    const cmsCerts =
      certSnap.status === 'fulfilled'
        ? certSnap.value.docs.map((d) => ({ ...(d.data() as CmsCertification), id: d.id }))
        : [];
    const cmsAchs =
      achSnap.status === 'fulfilled'
        ? achSnap.value.docs.map((d) => ({ ...(d.data() as CmsAchievement), id: d.id }))
        : [];
    const cmsLi =
      liSnap.status === 'fulfilled'
        ? liSnap.value.docs.map((d) => ({ ...(d.data() as CmsLinkedInUpdate), id: d.id }))
        : [];
    const cmsActivity =
      actSnap.status === 'fulfilled'
        ? actSnap.value.docs.map((d) => ({ ...(d.data() as CmsActivityEvent), id: d.id }))
        : [];

    const pages = mergeItems(cmsPages, baseline.pages, 'pages', seeded, suppressed, true);
    const sections = mergeItems(
      cmsSections,
      buildDefaultHomeSections(mergedProfile.visibleSections),
      'sections',
      seeded,
      suppressed,
      true
    );
    const projects = mergeItems(cmsProjects, baseline.projects, 'projects', seeded, suppressed, true);
    const skillsFlat = mergeItems(cmsSkills, baseline.skillsFlat, 'skills', seeded, suppressed, true);
    const experiences = mergeItems(cmsExps, baseline.experiences, 'experiences', seeded, suppressed, true);
    const education = mergeItems(cmsEdu, baseline.education, 'education', seeded, suppressed, true);
    const certifications = mergeItems(cmsCerts, baseline.certifications, 'certifications', seeded, suppressed, true);
    const achievements = mergeItems(cmsAchs, baseline.achievements, 'achievements', seeded, suppressed, true);
    const linkedinUpdates = mergeItems(cmsLi, baseline.linkedinUpdates, 'linkedinUpdates', seeded, suppressed, true);

    const liveProfile: PortfolioSiteConfig = {
      ...mergedProfile,
      stats: syncDynamicProjectStat(mergedProfile.stats, projects.length),
    };

    const liveData: PortfolioLiveData = {
      profile: liveProfile,
      designSettings,
      navigation,
      pages,
      sections,
      projects,
      skillsFlat,
      skillCategories: groupFlatSkillsToCategories(skillsFlat),
      experiences,
      education,
      certifications,
      achievements,
      linkedinUpdates,
      activityFeed: cmsActivity,
      milestones: JOURNEY_MILESTONES,
      cmsLoaded: true,
      cmsError: null,
    };

    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(
          PUBLIC_CACHE_KEY,
          JSON.stringify({ expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS, data: liveData })
        );
      } catch {
        // Ignore cache write errors
      }
    }

    return liveData;
  } catch (err) {
    return {
      ...baseline,
      cmsLoaded: true,
      cmsError: err instanceof Error ? err.message : 'Unable to reach Firestore CMS; showing verified archive.',
    };
  } finally {
    if (!forceRefresh) {
      inFlightPublicCmsPromise = null;
    }
  }
  })();

  if (!forceRefresh) {
    inFlightPublicCmsPromise = runFetch;
  }
  return runFetch;
}

// ==================== ADMIN CMS CRUD OPERATIONS ====================

export interface AdminCmsDataset {
  siteConfig: PortfolioSiteConfig;
  designSettings: CmsDesignSettings;
  navigation: CmsNavigationConfig;
  pages: CmsPage[];
  sections: CmsSectionBlock[];
  projects: CmsProject[];
  skills: CmsSkillItem[];
  experiences: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  achievements: CmsAchievement[];
  linkedinUpdates: CmsLinkedInUpdate[];
  activityFeed: CmsActivityEvent[];
  githubRepos: NormalizedGithubRepo[];
  githubSyncLogs: GithubSyncLogEntry[];
  contactMessages: CmsContactMessage[];
  snapshots: CmsSnapshot[];
  recycleBin: CmsRecycleBinItem[];
  auditLogs: CmsAuditLogEntry[];
}

function formatFirestoreTimestamp(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return String(val);
}

export async function fetchAllAdminCms(): Promise<AdminCmsDataset> {
  if (!auth.currentUser) {
    throw new Error('Authentication required before loading Admin CMS.');
  }

  const baseline = getBaselinePortfolioData();

  const loadCollection = async <T>(colName: string, mapFn: (id: string, data: Record<string, unknown>) => T): Promise<T[]> => {
    try {
      const snap = await getDocs(query(collection(db, colName), limit(150)));
      return snap.docs.map((d) => mapFn(d.id, d.data() as Record<string, unknown>));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  let siteConfig = baseline.profile;
  try {
    const cfgSnap = await getDoc(doc(db, 'cmsSiteConfig', 'main'));
    if (cfgSnap.exists()) {
      siteConfig = {
        ...baseline.profile,
        ...(cfgSnap.data() as Partial<PortfolioSiteConfig>),
        visibleSections: {
          ...DEFAULT_VISIBLE_SECTIONS,
          ...((cfgSnap.data() as Partial<PortfolioSiteConfig>).visibleSections || {}),
        },
        suppressedIds: mergePermanentSuppressedIds(
          (cfgSnap.data() as Partial<PortfolioSiteConfig>).suppressedIds
        ),
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'cmsSiteConfig/main');
  }

  let designSettings: CmsDesignSettings = { ...DEFAULT_DESIGN_SETTINGS };
  try {
    const desSnap = await getDoc(doc(db, 'cmsDesignSettings', 'main'));
    if (desSnap.exists()) {
      const rawDesign = {
        ...DEFAULT_DESIGN_SETTINGS,
        ...(desSnap.data() as Partial<CmsDesignSettings>),
      };
      designSettings = {
        ...rawDesign,
        animationIntensity: resolveDesignAnimationIntensity(rawDesign),
        backgroundMode: resolveDesignBackgroundMode(rawDesign),
      };
    }
  } catch {
    // Non-fatal if doc hasn't been created yet
  }

  let navigation: CmsNavigationConfig = baseline.navigation;
  try {
    const navSnap = await getDoc(doc(db, 'cmsNavigation', 'main'));
    if (navSnap.exists()) {
      navigation = sanitizeNavigationConfig(navSnap.data() as CmsNavigationConfig);
    }
  } catch {
    // Non-fatal if doc hasn't been created yet
  }

  const [
    pages,
    sections,
    projects,
    skills,
    experiences,
    education,
    certifications,
    achievements,
    linkedinUpdates,
    activityFeed,
    githubRepos,
    githubSyncLogs,
    contactMessages,
    snapshots,
    recycleBin,
    auditLogs,
  ] = await Promise.all([
    loadCollection<CmsPage>('cmsPages', (id, d) => ({ ...(d as unknown as CmsPage), id })),
    loadCollection<CmsSectionBlock>('cmsSections', (id, d) => ({ ...(d as unknown as CmsSectionBlock), id })),
    loadCollection<CmsProject>('cmsProjects', (id, d) => ({ ...(d as unknown as CmsProject), id })),
    loadCollection<CmsSkillItem>('cmsSkills', (id, d) => ({ ...(d as unknown as CmsSkillItem), id })),
    loadCollection<CmsExperience>('cmsExperiences', (id, d) => ({ ...(d as unknown as CmsExperience), id })),
    loadCollection<CmsEducation>('cmsEducation', (id, d) => {
      const raw = d as unknown as CmsEducation & { statusLabel?: string };
      return {
        ...raw,
        id,
        status: (['draft', 'published', 'hidden', 'archived'].includes(String(raw.status))
          ? raw.status
          : 'published') as CmsEducation['status'],
        statusLabel:
          raw.statusLabel ||
          (['draft', 'published', 'hidden', 'archived'].includes(String(raw.status))
            ? 'Completed'
            : raw.status),
      };
    }),
    loadCollection<CmsCertification>('cmsCertifications', (id, d) => ({ ...(d as unknown as CmsCertification), id })),
    loadCollection<CmsAchievement>('cmsAchievements', (id, d) => ({ ...(d as unknown as CmsAchievement), id })),
    loadCollection<CmsLinkedInUpdate>('cmsLinkedinUpdates', (id, d) => ({ ...(d as unknown as CmsLinkedInUpdate), id })),
    loadCollection<CmsActivityEvent>('cmsActivityFeed', (id, d) => ({ ...(d as unknown as CmsActivityEvent), id })),
    loadCollection<NormalizedGithubRepo>('cmsGithubRepos', (_id, d) => d as unknown as NormalizedGithubRepo),
    loadCollection<GithubSyncLogEntry>('cmsGithubSyncLogs', (id, d) => ({ ...(d as unknown as GithubSyncLogEntry), id })),
    loadCollection<CmsContactMessage>('contactMessages', (id, d) => ({
      id,
      name: String(d.name || ''),
      email: String(d.email || ''),
      subject: String(d.subject || ''),
      message: String(d.message || ''),
      senderId: d.senderId ? String(d.senderId) : undefined,
      status: (d.status as ContactInquiryStatus) || 'unread',
      adminNote: d.adminNote ? String(d.adminNote) : '',
      createdAt: formatFirestoreTimestamp(d.createdAt),
      updatedAt: formatFirestoreTimestamp(d.updatedAt),
    })),
    loadCollection<CmsSnapshot>('cmsSnapshots', (id, d) => ({ ...(d as unknown as CmsSnapshot), id })),
    loadCollection<CmsRecycleBinItem>('cmsRecycleBin', (id, d) => ({ ...(d as unknown as CmsRecycleBinItem), id })),
    loadCollection<CmsAuditLogEntry>('cmsAuditLogs', (id, d) => ({ ...(d as unknown as CmsAuditLogEntry), id })),
  ]);

  return {
    siteConfig,
    designSettings,
    navigation,
    pages: mergeItems(pages, baseline.pages, 'pages', siteConfig.seededCollections, siteConfig.suppressedIds),
    sections: mergeItems(
      sections,
      buildDefaultHomeSections(siteConfig.visibleSections),
      'sections',
      siteConfig.seededCollections,
      siteConfig.suppressedIds
    ),
    projects: mergeItems(projects, baseline.projects, 'projects', siteConfig.seededCollections, siteConfig.suppressedIds, true),
    skills: mergeItems(skills, baseline.skillsFlat, 'skills', siteConfig.seededCollections, siteConfig.suppressedIds),
    experiences: mergeItems(
      experiences,
      baseline.experiences,
      'experiences',
      siteConfig.seededCollections,
      siteConfig.suppressedIds
    ),
    education: mergeItems(education, baseline.education, 'education', siteConfig.seededCollections, siteConfig.suppressedIds),
    certifications: mergeItems(
      certifications,
      baseline.certifications,
      'certifications',
      siteConfig.seededCollections,
      siteConfig.suppressedIds
    ),
    achievements: mergeItems(
      achievements,
      baseline.achievements,
      'achievements',
      siteConfig.seededCollections,
      siteConfig.suppressedIds,
      true
    ),
    linkedinUpdates: mergeItems(
      linkedinUpdates,
      baseline.linkedinUpdates,
      'linkedinUpdates',
      siteConfig.seededCollections,
      siteConfig.suppressedIds
    ),
    activityFeed,
    githubRepos: githubRepos.sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt)),
    githubSyncLogs: githubSyncLogs.sort((a, b) => Date.parse(b.syncedAt) - Date.parse(a.syncedAt)),
    contactMessages: contactMessages.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    snapshots: snapshots.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    recycleBin: recycleBin.sort((a, b) => Date.parse(b.deletedAt) - Date.parse(a.deletedAt)),
    auditLogs: auditLogs.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
  };
}

export function sanitizeIdForFirestore(raw: string, prefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 110);
  return cleaned.length > 0 ? cleaned : `${prefix}_${Date.now()}`;
}

export async function recordAuditLog(params: {
  actionType: AuditActionType;
  targetCollection: string;
  targetId: string;
  targetLabel: string;
  summary: string;
  status?: 'success' | 'error';
}): Promise<void> {
  const email = auth.currentUser?.email;
  if (!email) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry: CmsAuditLogEntry = {
    id: logId,
    actorEmail: email,
    actionType: params.actionType,
    targetCollection: params.targetCollection.slice(0, 80),
    targetId: sanitizeIdForFirestore(params.targetId, 'target'),
    targetLabel: params.targetLabel.slice(0, 240) || params.targetId,
    summary: params.summary.slice(0, 500),
    status: params.status || 'success',
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'cmsAuditLogs', logId), entry);
  } catch {
    // Non-blocking audit log write
  }
}

export async function saveCmsSiteConfig(config: PortfolioSiteConfig): Promise<void> {
  const path = 'cmsSiteConfig/main';
  try {
    const payload = sanitizeSiteConfigForFirestore(config, new Date().toISOString());
    await setDoc(doc(db, 'cmsSiteConfig', 'main'), payload);
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'update',
      targetCollection: 'cmsSiteConfig',
      targetId: 'main',
      targetLabel: 'Site Configuration & Settings',
      summary: 'Updated global portfolio profile, Hero, Footer, SEO, or visibility settings.',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCmsDesignSettings(settings: CmsDesignSettings, isReset = false): Promise<void> {
  const path = 'cmsDesignSettings/main';
  try {
    const intensity = resolveDesignAnimationIntensity(settings);
    const backgroundMode = resolveDesignBackgroundMode(settings);
    const threeScenePreset = resolveThreeScenePreset(settings);
    const payload: Record<string, unknown> = {
      primaryColor: String(settings.primaryColor || '#3b82f6').slice(0, 32),
      secondaryColor: String(settings.secondaryColor || '#6366f1').slice(0, 32),
      accentColor: String(settings.accentColor || '#06b6d4').slice(0, 32),
      defaultTheme: settings.defaultTheme === 'light' ? 'light' : 'dark',
      cardRadius: ['sharp', 'medium', 'rounded'].includes(settings.cardRadius) ? settings.cardRadius : 'rounded',
      cardStyle: ['glass', 'solid', 'bordered'].includes(String(settings.cardStyle)) ? settings.cardStyle : 'glass',
      fontFamily: String(settings.fontFamily || 'Plus Jakarta Sans').slice(0, 60),
      headingFont: String(settings.headingFont || settings.fontFamily || 'Plus Jakarta Sans').slice(0, 60),
      fontScale: ['compact', 'standard', 'comfortable'].includes(String(settings.fontScale)) ? settings.fontScale : 'standard',
      spacingDensity: ['compact', 'normal', 'spacious'].includes(String(settings.spacingDensity)) ? settings.spacingDensity : 'normal',
      buttonStyle: ['rounded', 'square', 'pill'].includes(settings.buttonStyle) ? settings.buttonStyle : 'rounded',
      disableHeavyAnimations: intensity === 'minimal' || intensity === 'off',
      enableThreeBackground: intensity === 'off' ? false : Boolean(settings.enableThreeBackground),
      animationIntensity: intensity,
      backgroundMode,
      threeScenePreset,
      auroraIntensity: clampDesignPercentage(settings.auroraIntensity, 75),
      particleIntensity: clampDesignPercentage(settings.particleIntensity, 75),
      showBackgroundGrid: settings.showBackgroundGrid !== false,
      enableCursorLighting: settings.enableCursorLighting !== false,
      enableCardTilt: settings.enableCardTilt !== false,
      enableScrollEffects: settings.enableScrollEffects !== false,
      updatedAt: new Date().toISOString(),
    };
    if (typeof settings.presetId === 'string' && settings.presetId.trim()) {
      payload.presetId = settings.presetId.trim().slice(0, 48);
    }
    await setDoc(doc(db, 'cmsDesignSettings', 'main'), payload);
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: isReset ? 'design_reset' : 'design_update',
      targetCollection: 'cmsDesignSettings',
      targetId: 'main',
      targetLabel: 'Design Control Center',
      summary: isReset
        ? 'Restored default portfolio theme and design tokens.'
        : `Saved custom theme (${settings.primaryColor} / ${settings.fontFamily} / ${intensity}).`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCmsNavigation(nav: CmsNavigationConfig): Promise<void> {
  const path = 'cmsNavigation/main';
  try {
    const clean = sanitizeNavigationConfig(nav);
    const payload = stripUndefinedDeep({
      ...clean,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'cmsNavigation', 'main'), payload);
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'update',
      targetCollection: 'cmsNavigation',
      targetId: 'main',
      targetLabel: 'Navigation Menus',
      summary: `Updated navigation (${clean.headerLinks.length} header links, ${clean.footerLinks.length} footer links).`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function isBaselineCollectionId(collectionKey: string, docId: string): boolean {
  const b = getBaselinePortfolioData();
  const map: Record<string, Array<{ id: string }>> = {
    pages: b.pages,
    sections: b.sections,
    projects: b.projects,
    skills: b.skillsFlat,
    experiences: b.experiences,
    education: b.education,
    certifications: b.certifications,
    achievements: b.achievements,
    linkedinUpdates: b.linkedinUpdates,
  };
  const list = map[collectionKey];
  return Array.isArray(list) && list.some((item) => item.id === docId);
}

export async function upsertCmsDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>,
  collectionKey?: string,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const safeId = sanitizeIdForFirestore(docId);
  const docPath = `${colName}/${safeId}`;
  const nowIso = new Date().toISOString();
  const payload: Record<string, unknown> = {
    ...data,
    id: typeof data.id === 'number' ? data.id : safeId,
    updatedAt: nowIso,
  };
  if (colName === 'cmsEducation') {
    const edu = data as unknown as CmsEducation & { statusLabel?: string };
    payload.statusLabel = (edu.statusLabel || edu.status || 'Completed').slice(0, 120);
    payload.status = ['draft', 'published', 'hidden', 'archived'].includes(String(edu.status))
      ? edu.status
      : 'published';
  }
  const finalPayload =
    colName === 'cmsProjects'
      ? sanitizeProjectForFirestore(payload as unknown as CmsProject, safeId, nowIso)
      : stripUndefinedDeep(payload);

  // Never add collectionKey to seededCollections on a single-item write — that hides
  // un-migrated baseline items. Use suppressedIds only for baseline docs in unseeded collections.
  let willUpdateConfig = false;
  let nextSiteConfig: Record<string, unknown> | null = null;
  if (collectionKey && currentConfig) {
    const seededList = Array.isArray(currentConfig.seededCollections)
      ? currentConfig.seededCollections
      : [];
    if (!seededList.includes(collectionKey)) {
      const suppressedMap =
        currentConfig.suppressedIds && typeof currentConfig.suppressedIds === 'object'
          ? currentConfig.suppressedIds
          : {};
      const prevSuppressed = Array.isArray(suppressedMap[collectionKey])
        ? suppressedMap[collectionKey]
        : [];
      const itemStatus = String(finalPayload.status || 'published');
      const isPublished = itemStatus === 'published';
      const isBaseline = isBaselineCollectionId(collectionKey, safeId);

      if (isPublished && prevSuppressed.includes(safeId)) {
        willUpdateConfig = true;
        nextSiteConfig = sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [collectionKey]: prevSuppressed.filter((x) => x !== safeId),
            },
          },
          nowIso
        );
      } else if (!isPublished && isBaseline && !prevSuppressed.includes(safeId)) {
        willUpdateConfig = true;
        nextSiteConfig = sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [collectionKey]: [...prevSuppressed, safeId],
            },
          },
          nowIso
        );
      }
    }
  }

  try {
    if (willUpdateConfig && nextSiteConfig) {
      const batch = writeBatch(db);
      batch.set(doc(db, colName, safeId), finalPayload);
      batch.set(doc(db, 'cmsSiteConfig', 'main'), nextSiteConfig);
      await batch.commit();
    } else {
      await setDoc(doc(db, colName, safeId), finalPayload);
    }
    invalidatePublicCmsCache();
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isPermDenied = rawMsg.toLowerCase().includes('permission') || rawMsg.toLowerCase().includes('insufficient');
    let target = willUpdateConfig ? `${docPath} (batch: cmsSiteConfig/main)` : docPath;

    if (isPermDenied && willUpdateConfig && nextSiteConfig) {
      let itemAllowed = false;
      let itemErrMsg = '';
      try {
        await setDoc(doc(db, colName, safeId), finalPayload);
        itemAllowed = true;
      } catch (itemErr) {
        itemErrMsg = (itemErr instanceof Error ? itemErr.message : String(itemErr)).slice(0, 120);
      }

      if (itemAllowed) {
        invalidatePublicCmsCache();
        let cfgExists = 'unknown';
        try {
          const cfgSnap = await getDoc(doc(db, 'cmsSiteConfig', 'main'));
          cfgExists = cfgSnap.exists() ? 'exists' : 'missing';
        } catch {
          cfgExists = 'read-failed';
        }
        let cfgErrMsg = '';
        try {
          await setDoc(doc(db, 'cmsSiteConfig', 'main'), nextSiteConfig);
          // Succeeded individually (batch only failed transiently or due to rule ordering)
          invalidatePublicCmsCache();
          return;
        } catch (cfgErr) {
          cfgErrMsg = (cfgErr instanceof Error ? cfgErr.message : String(cfgErr)).slice(0, 120);
        }
        target = `cmsSiteConfig/main (batch: cmsSiteConfig/main) [item OK: ${docPath}; cfg=${cfgExists}; keys=${Object.keys(nextSiteConfig).length}; bytes=${JSON.stringify(nextSiteConfig).length}; ${cfgErrMsg}]`;
      } else {
        target = `${docPath} (batch: cmsSiteConfig/main) [item DENIED; keys=${Object.keys(finalPayload).length}; bytes=${JSON.stringify(finalPayload).length}; ${itemErrMsg}]`;
      }
    }

    handleFirestoreError(err, OperationType.WRITE, target);
  }
}

export async function saveSectionOrderBatch(
  sections: CmsSectionBlock[],
  _currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  for (let i = 0; i < sections.length; i++) {
    const sec = { ...sections[i], displayOrder: i + 1, updatedAt: nowIso };
    batch.set(doc(db, 'cmsSections', sanitizeIdForFirestore(sec.id, 'sec')), stripUndefinedDeep(sec));
  }
  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'update',
      targetCollection: 'cmsSections',
      targetId: 'order_batch',
      targetLabel: 'Section Reorder',
      summary: `Reordered ${sections.length} page section blocks.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsSections/order_batch');
  }
}

export async function softDeleteToRecycleBin(params: {
  colName: string;
  docId: string;
  collectionKey: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  currentConfig?: PortfolioSiteConfig;
}): Promise<void> {
  const { colName, docId, collectionKey, title, summary, payload, currentConfig } = params;
  const safeId = sanitizeIdForFirestore(docId);
  const actorEmail = auth.currentUser?.email || 'owner@portfolio';
  const binEntry = buildRecycleBinEntry(colName, collectionKey, safeId, title, summary, actorEmail, payload);

  const seededList = Array.isArray(currentConfig?.seededCollections)
    ? currentConfig.seededCollections
    : [];
  const suppressedMap =
    currentConfig?.suppressedIds && typeof currentConfig.suppressedIds === 'object'
      ? currentConfig.suppressedIds
      : {};
  const prevSuppressed = Array.isArray(suppressedMap[collectionKey])
    ? suppressedMap[collectionKey]
    : [];
  const needsSuppress =
    Boolean(currentConfig) &&
    !seededList.includes(collectionKey) &&
    isBaselineCollectionId(collectionKey, safeId) &&
    !prevSuppressed.includes(safeId);
  const willUpdateConfig = needsSuppress;

  const cleanBin = stripUndefinedDeep(binEntry);
  const cleanNextSiteConfig =
    currentConfig && needsSuppress
      ? sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [collectionKey]: [...prevSuppressed, safeId],
            },
          },
          new Date().toISOString()
        )
      : null;

  const batch = writeBatch(db);
  batch.set(doc(db, 'cmsRecycleBin', binEntry.id), cleanBin);
  batch.delete(doc(db, colName, safeId));
  if (cleanNextSiteConfig) {
    batch.set(doc(db, 'cmsSiteConfig', 'main'), cleanNextSiteConfig);
  }

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'soft_delete',
      targetCollection: colName,
      targetId: safeId,
      targetLabel: title,
      summary: `Moved "${title}" (${colName}) to Recycle Bin.`,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : String(err);
    const isPermDenied = rawMsg.toLowerCase().includes('permission') || rawMsg.toLowerCase().includes('insufficient');
    let diagnosticTarget = willUpdateConfig
      ? `${colName}/${safeId} (batch: cmsRecycleBin/${binEntry.id}, cmsSiteConfig/main)`
      : `${colName}/${safeId} (batch: cmsRecycleBin/${binEntry.id})`;
    let diagnosticOp = OperationType.DELETE;

    if (isPermDenied) {
      // Pinpoint which write in the batch was rejected using a reversible Recycle Bin probe.
      // Only cmsRecycleBin is probed (immediately deleted if allowed); never leaves partial state.
      let binAllowed = false;
      let binProbeError = '';
      try {
        await setDoc(doc(db, 'cmsRecycleBin', binEntry.id), cleanBin);
        binAllowed = true;
      } catch (binErr) {
        binProbeError = binErr instanceof Error ? binErr.message : String(binErr);
      }
      if (binAllowed) {
        try {
          await deleteDoc(doc(db, 'cmsRecycleBin', binEntry.id));
        } catch {
          // Best-effort cleanup of diagnostic probe
        }
        if (willUpdateConfig && cleanNextSiteConfig) {
          diagnosticOp = OperationType.WRITE;
          let cfgExists = 'unknown';
          try {
            const snap = await getDoc(doc(db, 'cmsSiteConfig', 'main'));
            cfgExists = snap.exists() ? 'exists' : 'missing';
          } catch {
            cfgExists = 'read-failed';
          }
          diagnosticTarget = `cmsSiteConfig/main [bin probe OK; cfg=${cfgExists}; keys=${Object.keys(cleanNextSiteConfig).length}; bytes=${JSON.stringify(cleanNextSiteConfig).length}; delete=${colName}/${safeId}]`;
        } else {
          diagnosticTarget = `${colName}/${safeId} [bin probe OK; delete rejected]`;
        }
      } else {
        diagnosticOp = OperationType.CREATE;
        diagnosticTarget = `cmsRecycleBin/${binEntry.id} [bin probe DENIED: ${binProbeError.slice(0, 140)}]`;
      }
    }

    handleFirestoreError(err, diagnosticOp, diagnosticTarget);
  }
}

export async function restoreFromRecycleBin(
  item: CmsRecycleBinItem,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const safeId = sanitizeIdForFirestore(item.originalId);
  if (
    item.originalCollection === 'cmsProjects' &&
    isPermanentlyRemovedProjectId(safeId)
  ) {
    throw new Error(`Project "${safeId}" has been permanently removed and cannot be restored.`);
  }
  if (
    item.originalCollection === 'cmsAchievements' &&
    (PERMANENTLY_REMOVED_ACHIEVEMENT_IDS as readonly string[]).includes(safeId.toLowerCase())
  ) {
    throw new Error(`Achievement "${safeId}" was tied to a permanently removed project and cannot be restored.`);
  }
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  const restoredPayload: Record<string, unknown> = {
    ...item.payload,
    id: safeId,
    updatedAt: nowIso,
  };
  if (item.originalCollection === 'cmsEducation' && !restoredPayload.statusLabel) {
    restoredPayload.statusLabel = 'Completed';
  }
  const finalRestored =
    item.originalCollection === 'cmsProjects'
      ? sanitizeProjectForFirestore(restoredPayload as unknown as CmsProject, safeId, nowIso)
      : stripUndefinedDeep(restoredPayload);
  batch.set(doc(db, item.originalCollection, safeId), finalRestored);
  batch.delete(doc(db, 'cmsRecycleBin', item.id));

  let willUpdateConfig = false;
  if (currentConfig) {
    const suppressedMap =
      currentConfig.suppressedIds && typeof currentConfig.suppressedIds === 'object'
        ? currentConfig.suppressedIds
        : {};
    const prevSuppressed = Array.isArray(suppressedMap[item.collectionKey])
      ? suppressedMap[item.collectionKey]
      : [];
    const restoredStatus = String(finalRestored.status || 'published');
    if (restoredStatus === 'published' && prevSuppressed.includes(safeId)) {
      willUpdateConfig = true;
      batch.set(
        doc(db, 'cmsSiteConfig', 'main'),
        sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [item.collectionKey]: prevSuppressed.filter((x) => x !== safeId),
            },
          },
          nowIso
        )
      );
    }
  }

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'restore',
      targetCollection: item.originalCollection,
      targetId: safeId,
      targetLabel: item.title,
      summary: `Restored "${item.title}" from Recycle Bin to ${item.originalCollection}.`,
    });
  } catch (err) {
    const targets = willUpdateConfig
      ? `cmsRecycleBin/${item.id} (batch: ${item.originalCollection}/${safeId}, cmsSiteConfig/main)`
      : `cmsRecycleBin/${item.id} (batch: ${item.originalCollection}/${safeId})`;
    handleFirestoreError(err, OperationType.WRITE, targets);
  }
}

export async function permanentlyDeleteRecycleBinItem(item: CmsRecycleBinItem): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cmsRecycleBin', item.id));
    void recordAuditLog({
      actionType: 'permanent_delete',
      targetCollection: 'cmsRecycleBin',
      targetId: item.id,
      targetLabel: item.title,
      summary: `Permanently deleted "${item.title}" from Recycle Bin.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cmsRecycleBin/${item.id}`);
  }
}

export async function emptyRecycleBin(items: CmsRecycleBinItem[]): Promise<void> {
  const batch = writeBatch(db);
  for (const item of items.slice(0, 150)) {
    batch.delete(doc(db, 'cmsRecycleBin', item.id));
  }
  try {
    await batch.commit();
    void recordAuditLog({
      actionType: 'empty_bin',
      targetCollection: 'cmsRecycleBin',
      targetId: 'all',
      targetLabel: `${items.length} Deleted Items`,
      summary: `Emptied Recycle Bin (${items.length} items permanently deleted).`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'cmsRecycleBin/all');
  }
}

export async function bulkUpdateCmsStatus(
  colName: string,
  records: Array<Record<string, unknown> & { id: string }>,
  status: ContentStatus,
  collectionKey: string,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  for (const rec of records.slice(0, 120)) {
    const safeId = sanitizeIdForFirestore(rec.id);
    const payload: Record<string, unknown> = {
      ...rec,
      id: safeId,
      status,
      updatedAt: nowIso,
    };
    if (colName === 'cmsEducation' && !payload.statusLabel) {
      payload.statusLabel = 'Completed';
    }
    const finalBulkPayload =
      colName === 'cmsProjects'
        ? sanitizeProjectForFirestore(payload as unknown as CmsProject, safeId, nowIso)
        : stripUndefinedDeep(payload);
    batch.set(doc(db, colName, safeId), finalBulkPayload);
  }
  const bulkSeeded = Array.isArray(currentConfig?.seededCollections)
    ? currentConfig.seededCollections
    : [];
  let willUpdateConfig = false;
  if (currentConfig && !bulkSeeded.includes(collectionKey)) {
    const suppressedMap =
      currentConfig.suppressedIds && typeof currentConfig.suppressedIds === 'object'
        ? currentConfig.suppressedIds
        : {};
    const prevSuppressed = new Set(
      Array.isArray(suppressedMap[collectionKey]) ? suppressedMap[collectionKey] : []
    );
    let changed = false;
    for (const rec of records.slice(0, 120)) {
      const safeId = sanitizeIdForFirestore(rec.id);
      if (status === 'published' && prevSuppressed.delete(safeId)) {
        changed = true;
      } else if (
        status !== 'published' &&
        isBaselineCollectionId(collectionKey, safeId) &&
        !prevSuppressed.has(safeId)
      ) {
        prevSuppressed.add(safeId);
        changed = true;
      }
    }
    if (changed) {
      willUpdateConfig = true;
      batch.set(
        doc(db, 'cmsSiteConfig', 'main'),
        sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [collectionKey]: Array.from(prevSuppressed),
            },
          },
          nowIso
        )
      );
    }
  }
  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: status === 'published' ? 'publish' : 'hide',
      targetCollection: colName,
      targetId: 'bulk',
      targetLabel: `${records.length} items`,
      summary: `Bulk set status="${status}" on ${records.length} records in ${colName}.`,
    });
  } catch (err) {
    const target = willUpdateConfig ? `${colName}/bulk (batch: cmsSiteConfig/main)` : `${colName}/bulk`;
    handleFirestoreError(err, OperationType.WRITE, target);
  }
}

export async function deleteCmsDoc(
  colName: string,
  docId: string,
  collectionKey?: string,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const safeId = sanitizeIdForFirestore(docId);
  const docPath = `${colName}/${safeId}`;
  const batch = writeBatch(db);
  batch.delete(doc(db, colName, safeId));
  let willUpdateConfig = false;
  if (collectionKey && currentConfig) {
    const seededList = Array.isArray(currentConfig.seededCollections)
      ? currentConfig.seededCollections
      : [];
    const suppressedMap =
      currentConfig.suppressedIds && typeof currentConfig.suppressedIds === 'object'
        ? currentConfig.suppressedIds
        : {};
    const prevSuppressed = Array.isArray(suppressedMap[collectionKey])
      ? suppressedMap[collectionKey]
      : [];
    if (
      !seededList.includes(collectionKey) &&
      isBaselineCollectionId(collectionKey, safeId) &&
      !prevSuppressed.includes(safeId)
    ) {
      willUpdateConfig = true;
      batch.set(
        doc(db, 'cmsSiteConfig', 'main'),
        sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...suppressedMap,
              [collectionKey]: [...prevSuppressed, safeId],
            },
          },
          new Date().toISOString()
        )
      );
    }
  }
  try {
    await batch.commit();
    invalidatePublicCmsCache();
  } catch (err) {
    const target = willUpdateConfig ? `${docPath} (batch: cmsSiteConfig/main)` : docPath;
    handleFirestoreError(err, OperationType.DELETE, target);
  }
}

export interface PurgeRemovedRecordsResult {
  deletedProjectIds: string[];
  deletedAchievementIds: string[];
  deletedRecycleBinCount: number;
  activeProjectsCount: number;
}

export async function purgePermanentlyRemovedRecords(
  currentConfig: PortfolioSiteConfig,
  recycleBinItems: readonly CmsRecycleBinItem[] = []
): Promise<PurgeRemovedRecordsResult> {
  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);

  const deletedProjectIds = PERMANENTLY_REMOVED_PROJECT_IDS.map((id) => sanitizeIdForFirestore(id));
  const deletedAchievementIds = PERMANENTLY_REMOVED_ACHIEVEMENT_IDS.map((id) =>
    sanitizeIdForFirestore(id)
  );

  for (const id of deletedProjectIds) {
    batch.delete(doc(db, 'cmsProjects', id));
  }
  for (const id of deletedAchievementIds) {
    batch.delete(doc(db, 'cmsAchievements', id));
  }

  const purgeableBinItems = findPurgeableRecycleBinItems(recycleBinItems);
  for (const item of purgeableBinItems) {
    batch.delete(doc(db, 'cmsRecycleBin', sanitizeIdForFirestore(item.id)));
  }

  const projectsSnap = await getDocs(collection(db, 'cmsProjects'));
  const activeProjectsCount = projectsSnap.docs.filter(
    (d) => !isPermanentlyRemovedProjectId(d.id)
  ).length;

  const syncedConfig = sanitizeSiteConfigForFirestore(
    {
      ...currentConfig,
      suppressedIds: mergePermanentSuppressedIds(currentConfig.suppressedIds),
      stats: syncDynamicProjectStat(currentConfig.stats, activeProjectsCount),
    },
    nowIso
  );
  batch.set(doc(db, 'cmsSiteConfig', 'main'), syncedConfig);

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'permanent_delete',
      targetCollection: 'cmsProjects',
      targetId: 'permanent_cleanup',
      targetLabel: 'Permanently Removed Records',
      summary: `Purged ${deletedProjectIds.length} removed project docs, ${deletedAchievementIds.length} achievement doc, ${purgeableBinItems.length} recycle bin item(s), and synced Featured Case Studies stat to ${activeProjectsCount}.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'cmsProjects/permanent_cleanup');
  }

  return {
    deletedProjectIds,
    deletedAchievementIds,
    deletedRecycleBinCount: purgeableBinItems.length,
    activeProjectsCount,
  };
}

export async function seedFullBaselineToFirestore(): Promise<PortfolioSiteConfig> {
  const baseline = getBaselinePortfolioData();
  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);

  for (const p of baseline.projects) {
    const safeId = sanitizeIdForFirestore(p.id);
    batch.set(doc(db, 'cmsProjects', safeId), sanitizeProjectForFirestore(p, safeId, nowIso));
  }
  for (const s of baseline.skillsFlat) {
    batch.set(doc(db, 'cmsSkills', s.id), stripUndefinedDeep({ ...s, updatedAt: nowIso }));
  }
  for (const e of baseline.experiences) {
    batch.set(doc(db, 'cmsExperiences', e.id), stripUndefinedDeep({ ...e, updatedAt: nowIso }));
  }
  for (const ed of baseline.education) {
    batch.set(
      doc(db, 'cmsEducation', ed.id),
      stripUndefinedDeep({
        id: ed.id,
        degree: ed.degree,
        institution: ed.institution,
        affiliation: ed.affiliation || '',
        period: ed.period,
        statusLabel: ed.statusLabel || ed.status,
        score: ed.score || '',
        highlights: ed.highlights,
        displayOrder: ed.displayOrder,
        status: 'published',
        updatedAt: nowIso,
      })
    );
  }
  for (const c of baseline.certifications) {
    batch.set(doc(db, 'cmsCertifications', c.id), stripUndefinedDeep({ ...c, updatedAt: nowIso }));
  }
  for (const a of baseline.achievements) {
    batch.set(doc(db, 'cmsAchievements', a.id), stripUndefinedDeep({ ...a, updatedAt: nowIso }));
  }
  for (const li of baseline.linkedinUpdates) {
    batch.set(doc(db, 'cmsLinkedinUpdates', li.id), stripUndefinedDeep({ ...li, updatedAt: nowIso }));
  }
  for (const pg of baseline.pages) {
    batch.set(doc(db, 'cmsPages', pg.id), stripUndefinedDeep({ ...pg, updatedAt: nowIso }));
  }
  for (const sec of baseline.sections) {
    batch.set(doc(db, 'cmsSections', sec.id), stripUndefinedDeep({ ...sec, updatedAt: nowIso }));
  }
  batch.set(doc(db, 'cmsDesignSettings', 'main'), stripUndefinedDeep({ ...baseline.designSettings, updatedAt: nowIso }));
  batch.set(doc(db, 'cmsNavigation', 'main'), stripUndefinedDeep({ ...baseline.navigation, updatedAt: nowIso }));

  const nextConfig: PortfolioSiteConfig = {
    ...baseline.profile,
    seededCollections: [
      'projects',
      'skills',
      'experiences',
      'education',
      'certifications',
      'achievements',
      'linkedinUpdates',
      'pages',
      'sections',
    ],
    suppressedIds: {},
    updatedAt: nowIso,
  };
  batch.set(doc(db, 'cmsSiteConfig', 'main'), sanitizeSiteConfigForFirestore(nextConfig, nowIso));

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'seed',
      targetCollection: 'cmsSiteConfig',
      targetId: 'baseline_full',
      targetLabel: 'Full Baseline Sync',
      summary: 'Initialized all Firestore CMS collections, Pages, Sections, Navigation, and Design defaults.',
    });
    return nextConfig;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsSeedBatch');
  }
}

export async function applyValidatedCmsImport(
  preview: ImportPreviewResult,
  currentConfig: PortfolioSiteConfig
): Promise<number> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  let written = 0;

  const colPairs: Array<[string, Array<{ id: string } & Record<string, unknown>>]> = [
    ['cmsProjects', [...preview.collections.projects.toCreate, ...preview.collections.projects.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsSkills', [...preview.collections.skills.toCreate, ...preview.collections.skills.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsExperiences', [...preview.collections.experiences.toCreate, ...preview.collections.experiences.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsEducation', [...preview.collections.education.toCreate, ...preview.collections.education.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsCertifications', [...preview.collections.certifications.toCreate, ...preview.collections.certifications.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsAchievements', [...preview.collections.achievements.toCreate, ...preview.collections.achievements.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsLinkedinUpdates', [...preview.collections.linkedinUpdates.toCreate, ...preview.collections.linkedinUpdates.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsPages', [...preview.collections.pages.toCreate, ...preview.collections.pages.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
    ['cmsSections', [...preview.collections.sections.toCreate, ...preview.collections.sections.toUpdate] as unknown as Array<{ id: string } & Record<string, unknown>>],
  ];

  for (const [colName, items] of colPairs) {
    for (const item of items) {
      if (written >= 420) break;
      const safeId = sanitizeIdForFirestore(item.id);
      const docPayload =
        colName === 'cmsProjects'
          ? sanitizeProjectForFirestore({ ...item, id: safeId } as unknown as CmsProject, safeId, nowIso)
          : stripUndefinedDeep({ ...item, id: safeId, updatedAt: nowIso });
      batch.set(doc(db, colName, safeId), docPayload);
      written++;
    }
  }

  if (preview.hasDesignSettings && preview.parsedData.designSettings) {
    batch.set(
      doc(db, 'cmsDesignSettings', 'main'),
      stripUndefinedDeep({
        ...DEFAULT_DESIGN_SETTINGS,
        ...preview.parsedData.designSettings,
        updatedAt: nowIso,
      })
    );
    written++;
  }
  if (preview.hasNavigation && preview.parsedData.navigation) {
    batch.set(
      doc(db, 'cmsNavigation', 'main'),
      stripUndefinedDeep({
        ...sanitizeNavigationConfig(preview.parsedData.navigation),
        updatedAt: nowIso,
      })
    );
    written++;
  }

  const nextSeeded = new Set(currentConfig.seededCollections || []);
  ['projects', 'skills', 'experiences', 'education', 'certifications', 'achievements', 'linkedinUpdates', 'pages', 'sections'].forEach((k) => nextSeeded.add(k));
  const mergedSite = {
    ...currentConfig,
    ...(preview.hasSiteConfig && preview.parsedData.siteConfig ? preview.parsedData.siteConfig : {}),
    seededCollections: Array.from(nextSeeded),
    updatedAt: nowIso,
  };
  batch.set(doc(db, 'cmsSiteConfig', 'main'), sanitizeSiteConfigForFirestore(mergedSite, nowIso));

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'import',
      targetCollection: 'cmsImport',
      targetId: `imp_${Date.now()}`,
      targetLabel: `JSON Import (${written} writes)`,
      summary: `Imported ${preview.summary.newRecords} new and ${preview.summary.updatedRecords} updated CMS records.`,
    });
    return written;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsImportBatch');
  }
}

export async function updateContactMessageAdmin(
  messageId: string,
  status: ContactInquiryStatus,
  adminNote: string
): Promise<void> {
  const safeId = sanitizeIdForFirestore(messageId, 'msg');
  const path = `contactMessages/${safeId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', safeId), {
      status,
      adminNote: adminNote.slice(0, 1000),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessageAdmin(messageId: string): Promise<void> {
  const safeId = sanitizeIdForFirestore(messageId, 'msg');
  const path = `contactMessages/${safeId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function persistGithubSyncResults(
  repos: NormalizedGithubRepo[],
  logEntry?: GithubSyncLogEntry
): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  for (const repo of repos.slice(0, 60)) {
    const repoDocId = sanitizeIdForFirestore(repo.repoName, 'repo');
    batch.set(doc(db, 'cmsGithubRepos', repoDocId), sanitizeGithubRepoForFirestore(repo, nowIso));
  }
  if (logEntry) {
    const uniqueLogId = sanitizeIdForFirestore(
      `${logEntry.id}_${Math.random().toString(36).slice(2, 6)}`,
      'sync'
    );
    batch.set(
      doc(db, 'cmsGithubSyncLogs', uniqueLogId),
      sanitizeSyncLogForFirestore(logEntry, uniqueLogId, nowIso)
    );
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsGithubRepos');
  }
}

export async function createAdminBackupSnapshot(
  label: string,
  dataset: AdminCmsDataset,
  createdBy: string
): Promise<CmsSnapshot> {
  const snapshotId = `snap_${Date.now()}`;
  const safeCreator = createdBy && createdBy.trim().length >= 3 ? createdBy.trim().slice(0, 255) : 'owner@portfolio';
  const snapshot: CmsSnapshot = {
    id: snapshotId,
    label: (label.trim() || 'Manual Snapshot').slice(0, 160),
    createdBy: safeCreator,
    itemCount:
      dataset.projects.length +
      dataset.skills.length +
      dataset.experiences.length +
      dataset.education.length +
      dataset.certifications.length +
      dataset.achievements.length +
      dataset.linkedinUpdates.length +
      dataset.pages.length +
      dataset.sections.length,
    snapshotData: {
      siteConfig: dataset.siteConfig,
      projectsCount: dataset.projects.length,
      skillsCount: dataset.skills.length,
      experiencesCount: dataset.experiences.length,
      educationCount: dataset.education.length,
      certificationsCount: dataset.certifications.length,
      achievementsCount: dataset.achievements.length,
      linkedinUpdatesCount: dataset.linkedinUpdates.length,
      pagesCount: dataset.pages.length,
      sectionsCount: dataset.sections.length,
      projectIds: dataset.projects.map((p) => p.id),
    },
    createdAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'cmsSnapshots', snapshotId), stripUndefinedDeep(snapshot));
    void recordAuditLog({
      actionType: 'export',
      targetCollection: 'cmsSnapshots',
      targetId: snapshotId,
      targetLabel: snapshot.label,
      summary: `Created backup snapshot with ${snapshot.itemCount} portfolio items.`,
    });
    return snapshot;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `cmsSnapshots/${snapshotId}`);
  }
}

export async function saveDesignRevisionSnapshot(
  settings: CmsDesignSettings,
  label?: string
): Promise<CmsSnapshot> {
  const snapshotId = `design_rev_${Date.now()}`;
  const intensity = resolveDesignAnimationIntensity(settings);
  const backgroundMode = resolveDesignBackgroundMode(settings);
  const threeScenePreset = resolveThreeScenePreset(settings);
  const normalizedPayload: Record<string, unknown> = {
    primaryColor: settings.primaryColor,
    secondaryColor: settings.secondaryColor,
    accentColor: settings.accentColor,
    defaultTheme: settings.defaultTheme,
    cardRadius: settings.cardRadius,
    cardStyle: settings.cardStyle,
    fontFamily: settings.fontFamily,
    headingFont: settings.headingFont,
    fontScale: settings.fontScale,
    spacingDensity: settings.spacingDensity,
    buttonStyle: settings.buttonStyle,
    disableHeavyAnimations: intensity === 'minimal' || intensity === 'off',
    enableThreeBackground: intensity === 'off' ? false : settings.enableThreeBackground,
    animationIntensity: intensity,
    backgroundMode,
    threeScenePreset,
    auroraIntensity: clampDesignPercentage(settings.auroraIntensity, 75),
    particleIntensity: clampDesignPercentage(settings.particleIntensity, 75),
    showBackgroundGrid: settings.showBackgroundGrid !== false,
    enableCursorLighting: settings.enableCursorLighting !== false,
    enableCardTilt: settings.enableCardTilt !== false,
    enableScrollEffects: settings.enableScrollEffects !== false,
  };
  if (typeof settings.presetId === 'string' && settings.presetId.trim()) {
    normalizedPayload.presetId = settings.presetId.trim().slice(0, 48);
  }

  const rawLabel =
    (label && label.trim()) ||
    `Design Checkpoint · ${settings.presetId || `${backgroundMode} / ${threeScenePreset}`}`;
  const createdBy = auth.currentUser?.email || 'owner@portfolio';
  const snapshot: CmsSnapshot = {
    id: snapshotId,
    label: rawLabel.slice(0, 160),
    createdBy: createdBy.length >= 3 ? createdBy.slice(0, 255) : 'owner@portfolio',
    itemCount: 1,
    snapshotData: {
      kind: 'design_revision',
      designSettings: normalizedPayload,
    },
    createdAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'cmsSnapshots', snapshotId), snapshot);
    void recordAuditLog({
      actionType: 'design_update',
      targetCollection: 'cmsSnapshots',
      targetId: snapshotId,
      targetLabel: snapshot.label,
      summary: `Saved Design Studio revision checkpoint (${settings.primaryColor} / ${backgroundMode} / ${threeScenePreset}).`,
    });
    return snapshot;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `cmsSnapshots/${snapshotId}`);
  }
}

export async function deleteDesignRevisionSnapshot(snapshotId: string): Promise<void> {
  const safeId = sanitizeIdForFirestore(snapshotId, 'design_rev');
  try {
    await deleteDoc(doc(db, 'cmsSnapshots', safeId));
    void recordAuditLog({
      actionType: 'permanent_delete',
      targetCollection: 'cmsSnapshots',
      targetId: safeId,
      targetLabel: 'Design Revision',
      summary: `Removed design revision checkpoint ${safeId}.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cmsSnapshots/${safeId}`);
  }
}

// ==================== AUTONOMOUS SYNC PERSISTENCE ====================

export async function fetchIntegrationSyncConfig(): Promise<import('../utils/syncEngine').IntegrationSyncConfig> {
  const { DEFAULT_INTEGRATION_SYNC_CONFIG } = await import('../utils/syncEngine');
  try {
    const snap = await getDoc(doc(db, 'cmsIntegrationConfig', 'main'));
    if (snap.exists()) {
      return {
        ...DEFAULT_INTEGRATION_SYNC_CONFIG,
        ...(snap.data() as Partial<import('../utils/syncEngine').IntegrationSyncConfig>),
        id: 'main',
      };
    }
  } catch {
    // Non-fatal fallback before first save or rule deployment
  }
  return { ...DEFAULT_INTEGRATION_SYNC_CONFIG };
}

export async function saveIntegrationSyncConfig(
  config: import('../utils/syncEngine').IntegrationSyncConfig
): Promise<void> {
  const nowIso = new Date().toISOString();
  const payload = {
    id: 'main',
    githubUsername: (config.githubUsername || 'SHUBHAMBANSAL58').slice(0, 80),
    autoImportGithubProjects: Boolean(config.autoImportGithubProjects),
    autoPublishGithubProjects: Boolean(config.autoPublishGithubProjects),
    autoUnpublishUnmatchedSourceRecords: Boolean(config.autoUnpublishUnmatchedSourceRecords),
    includeForks: Boolean(config.includeForks),
    includeArchived: Boolean(config.includeArchived),
    includeWithoutDescription: Boolean(config.includeWithoutDescription),
    topicAllowlist: (config.topicAllowlist || []).map((t) => String(t).trim()).filter(Boolean).slice(0, 30),
    excludedRepos: (config.excludedRepos || []).map((r) => String(r).trim()).filter(Boolean).slice(0, 50),
    featuredRepos: (config.featuredRepos || []).map((r) => String(r).trim()).filter(Boolean).slice(0, 30),
    scheduleInterval: ['manual', '6h', '12h', 'daily'].includes(config.scheduleInterval)
      ? config.scheduleInterval
      : 'daily',
    missingChecksThreshold: Math.max(1, Math.min(20, Math.floor(Number(config.missingChecksThreshold) || 3))),
    gracePeriodDays: Math.max(0, Math.min(90, Math.floor(Number(config.gracePeriodDays) || 7))),
    retentionDays: Math.max(1, Math.min(365, Math.floor(Number(config.retentionDays) || 30))),
    fetchReadmeMetadata: Boolean(config.fetchReadmeMetadata),
    ...(config.lastGithubAutoCheckAt ? { lastGithubAutoCheckAt: config.lastGithubAutoCheckAt.slice(0, 64) } : {}),
    ...(config.lastLinkedinCheckAt ? { lastLinkedinCheckAt: config.lastLinkedinCheckAt.slice(0, 64) } : {}),
    updatedAt: nowIso,
  };
  try {
    await setDoc(doc(db, 'cmsIntegrationConfig', 'main'), payload);
    void recordAuditLog({
      actionType: 'update',
      targetCollection: 'cmsIntegrationConfig',
      targetId: 'main',
      targetLabel: 'Automation Sync Configuration',
      summary: `Saved sync policy (autoImport=${payload.autoImportGithubProjects}, autoPublish=${payload.autoPublishGithubProjects}, autoUnpublish=${payload.autoUnpublishUnmatchedSourceRecords}, interval=${payload.scheduleInterval}).`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'cmsIntegrationConfig/main');
  }
}

export async function fetchSyncNotifications(): Promise<import('../utils/syncEngine').SyncNotificationItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'cmsSyncNotifications'), limit(60)));
    return snap.docs
      .map((d) => ({ ...(d.data() as import('../utils/syncEngine').SyncNotificationItem), id: d.id }))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function addSyncNotification(
  notif: import('../utils/syncEngine').SyncNotificationItem
): Promise<void> {
  const safeId = sanitizeIdForFirestore(notif.id, 'notif');
  try {
    await setDoc(
      doc(db, 'cmsSyncNotifications', safeId),
      sanitizeSyncNotificationForFirestore(notif, safeId)
    );
  } catch {
    // Non-blocking notification persistence
  }
}

export async function markSyncNotificationRead(notifId: string, read = true): Promise<void> {
  const safeId = sanitizeIdForFirestore(notifId, 'notif');
  try {
    await updateDoc(doc(db, 'cmsSyncNotifications', safeId), { read });
  } catch {
    // Non-blocking
  }
}

export async function deleteSyncNotification(notifId: string): Promise<void> {
  const safeId = sanitizeIdForFirestore(notifId, 'notif');
  try {
    await deleteDoc(doc(db, 'cmsSyncNotifications', safeId));
  } catch {
    // Non-blocking
  }
}

export async function persistReconciledSyncBatch(params: {
  repos: NormalizedGithubRepo[];
  logEntry?: GithubSyncLogEntry;
  projectUpserts: CmsProject[];
  notifications: import('../utils/syncEngine').SyncNotificationItem[];
  currentConfig?: PortfolioSiteConfig;
}): Promise<void> {
  const nowIso = new Date().toISOString();
  const nonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const failures: string[] = [];
  let firstError: unknown = null;
  let anySucceeded = false;

  const isPermError = (err: unknown): boolean => {
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    return msg.includes('permission') || msg.includes('insufficient');
  };

  const describeWriteFailure = (
    path: string,
    payload: Record<string, unknown>,
    err: unknown
  ): string => {
    const msg = (err instanceof Error ? err.message : String(err)).slice(0, 100);
    return `${path} [keys=${Object.keys(payload).length}; bytes=${JSON.stringify(payload).length}; ${msg}]`;
  };

  // Helper: commit one collection as a batch; on permission error probe first doc (or isolate exact failing doc).
  const commitCollectionGroup = async (
    colName: string,
    entries: Array<{ id: string; payload: Record<string, unknown> }>
  ) => {
    if (entries.length === 0) return;
    const batch = writeBatch(db);
    for (const entry of entries) {
      batch.set(doc(db, colName, entry.id), entry.payload);
    }
    try {
      await batch.commit();
      anySucceeded = true;
    } catch (err) {
      if (!firstError) firstError = err;
      if (!isPermError(err)) {
        failures.push(describeWriteFailure(`${colName}/batch(${entries.length})`, entries[0].payload, err));
        return;
      }
      // Probe first doc to distinguish collection-wide rule denial from a single bad document.
      const first = entries[0];
      try {
        await setDoc(doc(db, colName, first.id), first.payload);
        anySucceeded = true;
      } catch (firstDocErr) {
        failures.push(describeWriteFailure(`${colName}/${first.id}`, first.payload, firstDocErr));
        return;
      }
      for (let i = 1; i < entries.length; i++) {
        const entry = entries[i];
        try {
          await setDoc(doc(db, colName, entry.id), entry.payload);
          anySucceeded = true;
        } catch (docErr) {
          failures.push(describeWriteFailure(`${colName}/${entry.id}`, entry.payload, docErr));
          break;
        }
      }
    }
  };

  // 1. GitHub repository cache records
  const repoEntries = params.repos.slice(0, 120).map((repo) => {
    const id = sanitizeIdForFirestore(repo.repoName, 'repo');
    return { id, payload: sanitizeGithubRepoForFirestore(repo, nowIso) };
  });
  await commitCollectionGroup('cmsGithubRepos', repoEntries);

  // 2. Synced / imported CMS projects (never mutates seededCollections or re-imports permanently removed IDs)
  const projectEntries = params.projectUpserts
    .filter((proj) => !isPermanentlyRemovedProjectId(proj.id))
    .slice(0, 120)
    .map((proj) => {
      const id = sanitizeIdForFirestore(proj.id, 'gh_proj');
      return { id, payload: sanitizeProjectForFirestore(proj, id, nowIso) };
    });
  await commitCollectionGroup('cmsProjects', projectEntries);

  // 3. Immutable sync log entry (unique ID prevents update-rule collision)
  let writtenLogId = 'github_sync';
  if (params.logEntry) {
    const logId = sanitizeIdForFirestore(`${params.logEntry.id}_${nonce}`, 'sync');
    writtenLogId = logId;
    const logPayload = sanitizeSyncLogForFirestore(params.logEntry, logId, nowIso);
    try {
      await setDoc(doc(db, 'cmsGithubSyncLogs', logId), logPayload);
      anySucceeded = true;
    } catch (err) {
      if (!firstError) firstError = err;
      failures.push(describeWriteFailure(`cmsGithubSyncLogs/${logId}`, logPayload, err));
    }
  }

  // 4. Sync notifications (unique ID prevents hitting update-only read rule)
  for (const notif of params.notifications.slice(0, 10)) {
    const notifId = sanitizeIdForFirestore(`${notif.id}_${nonce}`, 'notif');
    const notifPayload = sanitizeSyncNotificationForFirestore(notif, notifId, nowIso);
    try {
      await setDoc(doc(db, 'cmsSyncNotifications', notifId), notifPayload);
      anySucceeded = true;
    } catch (err) {
      if (!firstError) firstError = err;
      failures.push(describeWriteFailure(`cmsSyncNotifications/${notifId}`, notifPayload, err));
      if (isPermError(err)) break;
    }
  }

  if (anySucceeded) {
    invalidatePublicCmsCache();
  }

  if (failures.length > 0) {
    handleFirestoreError(firstError || new Error('Sync write failed'), OperationType.WRITE, failures.join(' | '));
  }

  void recordAuditLog({
    actionType: 'sync',
    targetCollection: 'cmsGithubRepos',
    targetId: writtenLogId,
    targetLabel: 'Autonomous GitHub Sync',
    summary: (
      params.logEntry?.message ||
      `Synchronized ${params.repos.length} repositories and ${params.projectUpserts.length} project records.`
    ).slice(0, 500),
  });
}

export async function commitLinkedinExportRecords(params: {
  experiences: Array<CmsExperience>;
  certifications: Array<CmsCertification>;
  currentConfig?: PortfolioSiteConfig;
  logMessage: string;
}): Promise<number> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  let count = 0;

  for (const exp of params.experiences.slice(0, 120)) {
    const safeId = sanitizeIdForFirestore(exp.id, 'li_exp');
    batch.set(doc(db, 'cmsExperiences', safeId), stripUndefinedDeep({ ...exp, id: safeId, updatedAt: nowIso }));
    count++;
  }

  for (const cert of params.certifications.slice(0, 120)) {
    const safeId = sanitizeIdForFirestore(cert.id, 'li_cert');
    batch.set(doc(db, 'cmsCertifications', safeId), stripUndefinedDeep({ ...cert, id: safeId, updatedAt: nowIso }));
    count++;
  }

  // Do NOT mark 'experiences'/'certifications' as seeded during partial LinkedIn export imports.

  const logId = sanitizeIdForFirestore(
    `sync_li_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    'sync_li'
  );
  batch.set(doc(db, 'cmsGithubSyncLogs', logId), stripUndefinedDeep({
    id: logId,
    source: 'linkedin',
    triggeredBy: auth.currentUser?.email || 'owner-admin',
    status: 'success',
    totalRepos: count,
    isComplete: true,
    importedCount: count,
    newRepos: [],
    updatedRepos: [],
    unavailableRepos: [],
    rateLimitRemaining: null,
    rateLimitLimit: null,
    rateLimitReset: null,
    message: params.logMessage.slice(0, 500),
    syncedAt: nowIso,
  }));

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'import',
      targetCollection: 'cmsLinkedinExport',
      targetId: logId,
      targetLabel: 'LinkedIn Official Data Export',
      summary: params.logMessage.slice(0, 500),
    });
    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'commitLinkedinExportRecords');
  }
}


