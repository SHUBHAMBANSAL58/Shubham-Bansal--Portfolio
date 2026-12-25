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
  stripUndefinedDeep,
} from '../utils/syncEngine';

export const DEFAULT_VISIBLE_SECTIONS = {
  about: true,
  skills: true,
  experience: true,
  projects: true,
  journey: true,
  certifications: true,
  achievements: true,
  education: true,
  activity: true,
  github: true,
  contact: true,
};

export const DEFAULT_ABOUT_HIGHLIGHTS = [
  '2nd Year Computer Science Engineering undergrad at IMS Engineering College (AKTU)',
  'Practical hands-on experience across multiple internships (CodSoft, CodeAlpha, Thiranex)',
  'Verified certifications from IBM SkillsBuild, Google Skills, be10x, and Unstop',
  'Actively seeking software engineering and full stack developer internship opportunities',
];

export const DEFAULT_HERO_CTAS: HeroCtaButton[] = [
  { id: 'cta_work', label: 'Explore My Work', href: '#projects', actionType: 'scroll', variant: 'primary', visible: true },
  { id: 'cta_resume', label: 'Download Resume', href: '#resume', actionType: 'resume', variant: 'secondary', visible: true },
  { id: 'cta_connect', label: "Let's Connect", href: '#contact', actionType: 'scroll', variant: 'ghost', visible: true },
  { id: 'cta_recruiter', label: 'Recruiter Quick View', href: '#recruiter', actionType: 'recruiter', variant: 'cyan', visible: true },
];

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  { id: 'soc_github', label: 'GitHub', platform: 'github', url: PERSONAL_INFO.github, visible: true, displayOrder: 1 },
  { id: 'soc_linkedin', label: 'LinkedIn', platform: 'linkedin', url: PERSONAL_INFO.linkedin, visible: true, displayOrder: 2 },
  { id: 'soc_google', label: 'Google Skills', platform: 'google_skills', url: PERSONAL_INFO.googleSkills, visible: true, displayOrder: 3 },
  { id: 'soc_email', label: 'Email', platform: 'email', url: `mailto:${PERSONAL_INFO.email}`, visible: true, displayOrder: 4 },
];

export const DEFAULT_RESUME_VERSIONS: ResumeVersionItem[] = [
  {
    id: 'res_default',
    label: 'Primary Portfolio Resume (Bundled PDF)',
    url: '/Shubham_Bansal_Resume.pdf',
    filename: 'Shubham_Bansal_Resume.pdf',
    updatedAt: '2026-12-23',
    sizeBytes: 9295,
    storageType: 'bundled',
    isActive: true,
    visible: true,
  },
];

export const BASELINE_ACHIEVEMENTS: CmsAchievement[] = [
  {
    id: 'ach-hrms-colead',
    title: 'Engineering Co-Leader — 5-Member Team Project',
    issuerOrEvent: 'Human Resource Management System (Team Delivery)',
    date: 'Jan 2026',
    category: 'Leadership',
    description:
      'Co-led a five-developer engineering team, instituting Git feature-branch code reviews, RBAC API security, and structured attendance analytics.',
    proofUrl: 'https://github.com/SHUBHAMBANSAL58',
    featured: true,
    displayOrder: 1,
    status: 'published',
  },
  {
    id: 'ach-mygov-ambassador',
    title: 'Official Campus Ambassador Selection',
    issuerOrEvent: 'MyGov India',
    date: '2025 – 2026',
    category: 'Leadership',
    description:
      'Selected to represent MyGov India across campus, driving student engagement in national digital literacy initiatives and innovation challenges.',
    proofUrl: PERSONAL_INFO.linkedin,
    featured: true,
    displayOrder: 2,
    status: 'published',
  },
  {
    id: 'ach-ibm-credly',
    title: 'IBM SkillsBuild Verified AI Credential',
    issuerOrEvent: 'IBM / Credly',
    date: '2026',
    category: 'Recognition',
    description:
      'Earned verified Credly digital credential covering core Artificial Intelligence, Machine Learning, NLP, and AI Ethics fundamentals.',
    proofUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    featured: true,
    displayOrder: 3,
    status: 'published',
  },
];

export const BASELINE_LINKEDIN_UPDATES: CmsLinkedInUpdate[] = [
  {
    id: 'li-skillsync-launch',
    postUrl: PERSONAL_INFO.linkedin,
    title: 'Engineering SkillSync AI: Career & Skill Readiness Intelligence',
    summary:
      'Built SkillSync AI using React, Node.js, Express, and Firebase to help computer science students map skill gaps against real software roles with clear learning milestones.',
    publishedDate: 'Feb 2026',
    relatedProjectId: 'skillsync-ai',
    useOfficialEmbed: false,
    featured: true,
    displayOrder: 1,
    status: 'published',
  },
  {
    id: 'li-codealpha-fullstack',
    postUrl: PERSONAL_INFO.linkedin,
    title: 'Full Stack Internship Milestones at CodeAlpha',
    summary:
      'Completed two production-structured web applications during my CodeAlpha Full Stack Development internship: an Agile Kanban Project Management Tool (MERN) and a SQLite E-commerce Store.',
    publishedDate: 'Dec 2025',
    relatedProjectId: 'project-management-tool',
    useOfficialEmbed: false,
    featured: false,
    displayOrder: 2,
    status: 'published',
  },
];

export function getBaselineSiteConfig(): PortfolioSiteConfig {
  return {
    name: PERSONAL_INFO.name,
    tagline: PERSONAL_INFO.tagline,
    role: PERSONAL_INFO.role,
    bio: PERSONAL_INFO.bio,
    heroHeadlinePrefix: "Hi, I'm",
    heroFocusLabel: 'Engineering Focus',
    heroFocusBadge: 'Full Stack & AI',
    heroFocusStack: ['TypeScript', 'React 19', 'Node.js', 'Firebase'],
    heroShowThreeBg: true,
    heroCtas: DEFAULT_HERO_CTAS.map((c) => ({ ...c })),
    announcementBanner: {
      enabled: false,
      text: 'Open to Software Engineering & Full Stack Developer Internships (2026).',
      linkText: 'Get in touch',
      linkUrl: '#contact',
    },
    aboutDetailed: [...PERSONAL_INFO.aboutDetailed],
    aboutHighlights: [...DEFAULT_ABOUT_HIGHLIGHTS],
    location: PERSONAL_INFO.location,
    email: PERSONAL_INFO.email,
    github: PERSONAL_INFO.github,
    linkedin: PERSONAL_INFO.linkedin,
    googleSkills: PERSONAL_INFO.googleSkills,
    socialLinks: DEFAULT_SOCIAL_LINKS.map((s) => ({ ...s })),
    contactIntro:
      "Have an opportunity, project idea, or collaboration in mind? I'd love to connect and discuss how we can create something meaningful.",
    contactAvailabilityNote:
      'Currently seeking Software Engineering Internships, Full Stack Development roles, and collaborative open-source projects.',
    footerDescription: `${PERSONAL_INFO.role} · ${PERSONAL_INFO.location}`,
    footerCopyright: `© ${new Date().getFullYear()} ${PERSONAL_INFO.name}. All rights reserved.`,
    footerVisible: true,
    footerShowSocials: true,
    footerShowBackToTop: true,
    heroImage: PERSONAL_INFO.heroImage,
    stats: getDerivedPortfolioStats(),
    visibleSections: { ...DEFAULT_VISIBLE_SECTIONS },
    seededCollections: [],
    suppressedIds: {},
    seoTitle: 'Shubham Bansal | Full Stack Developer & AI Portfolio',
    seoDescription:
      'Portfolio of Shubham Bansal, a Computer Science Engineering undergraduate and Full Stack Developer building React, Node.js, and AI web applications.',
    resumeUrl: '/Shubham_Bansal_Resume.pdf',
    resumeFilename: 'Shubham_Bansal_Resume.pdf',
    resumeUpdatedAt: '2026-12-23',
    resumeSizeBytes: 9295,
    resumeVisible: true,
    resumeVersions: DEFAULT_RESUME_VERSIONS.map((v) => ({ ...v })),
  };
}

export function getBaselineProjects(): CmsProject[] {
  return PROJECTS.map((p, idx) => {
    const isOwnedRepo = p.githubUrl.includes('SHUBHAMBANSAL58/');
    const repoName = isOwnedRepo
      ? p.githubUrl.split('SHUBHAMBANSAL58/')[1]?.replace(/\/$/, '')
      : undefined;
    return {
      ...p,
      status: 'published',
      ownership: isOwnedRepo ? 'hybrid' : 'manual',
      displayOrder: idx + 1,
      featured: idx < 3,
      ...(repoName ? { githubRepoName: repoName } : {}),
      isBaseline: true,
    };
  });
}

export function getBaselineSkillsFlat(): CmsSkillItem[] {
  const flat: CmsSkillItem[] = [];
  let order = 1;
  for (const cat of SKILL_CATEGORIES) {
    for (const sk of cat.skills) {
      flat.push({
        id: `skill_${cat.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${sk.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .slice(0, 40)}`,
        categoryTitle: cat.title,
        name: sk.name,
        ...(sk.level ? { level: sk.level } : {}),
        description: sk.description,
        displayOrder: order++,
        status: 'published',
      });
    }
  }
  return flat;
}

export function getBaselineExperiences(): CmsExperience[] {
  return EXPERIENCES.map((e, idx) => ({
    ...e,
    status: 'published',
    displayOrder: idx + 1,
  }));
}

export function getBaselineEducation(): CmsEducation[] {
  return EDUCATION.map((ed, idx) => ({
    ...ed,
    id: `edu_${idx + 1}_${ed.degree.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`,
    status: 'published',
    statusLabel: ed.status,
    displayOrder: idx + 1,
  }));
}

export function getBaselineCertifications(): CmsCertification[] {
  return CERTIFICATIONS.map((c, idx) => ({
    ...c,
    status: 'published',
    displayOrder: idx + 1,
    featured: idx < 2,
  }));
}

export function groupFlatSkillsToCategories(flatSkills: CmsSkillItem[]): SkillCategory[] {
  const ordered = [...flatSkills].sort((a, b) => a.displayOrder - b.displayOrder);
  const byCategory = new Map<string, { name: string; level?: string; description: string }[]>();
  for (const sk of ordered) {
    const existing = byCategory.get(sk.categoryTitle) || [];
    existing.push({
      name: sk.name,
      ...(sk.level ? { level: sk.level } : {}),
      description: sk.description,
    });
    byCategory.set(sk.categoryTitle, existing);
  }
  return Array.from(byCategory.entries()).map(([title, skills]) => ({ title, skills }));
}

export function getBaselinePortfolioData(): PortfolioLiveData {
  const profile = getBaselineSiteConfig();
  const skillsFlat = getBaselineSkillsFlat();
  return {
    profile,
    designSettings: { ...DEFAULT_DESIGN_SETTINGS },
    navigation: {
      headerLinks: DEFAULT_NAVIGATION_CONFIG.headerLinks.map((l) => ({ ...l })),
      footerLinks: DEFAULT_NAVIGATION_CONFIG.footerLinks.map((l) => ({ ...l })),
    },
    pages: DEFAULT_CMS_PAGES.map((p) => ({ ...p })),
    sections: buildDefaultHomeSections(profile.visibleSections),
    projects: getBaselineProjects(),
    skillCategories: groupFlatSkillsToCategories(skillsFlat),
    skillsFlat,
    experiences: getBaselineExperiences(),
    education: getBaselineEducation(),
    certifications: getBaselineCertifications(),
    achievements: BASELINE_ACHIEVEMENTS,
    linkedinUpdates: BASELINE_LINKEDIN_UPDATES,
    activityFeed: [],
    milestones: JOURNEY_MILESTONES,
    cmsLoaded: false,
    cmsError: null,
  };
}

const PUBLIC_CACHE_KEY = 'sb_portfolio_cms_public_cache_v3';
const PUBLIC_CACHE_TTL_MS = 3 * 60 * 1000;

export function invalidatePublicCmsCache(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PUBLIC_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function mergeItems<T extends { id: string; displayOrder?: number }>(
  cmsItems: T[],
  baselineItems: T[],
  collectionKey: string,
  seededCollections: string[],
  suppressedIds: Record<string, string[]>
): T[] {
  if (seededCollections.includes(collectionKey)) {
    return [...cmsItems].sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
  }
  const suppressed = new Set(suppressedIds[collectionKey] || []);
  const byId = new Map<string, T>();
  for (const item of baselineItems) {
    if (!suppressed.has(item.id)) byId.set(item.id, item);
  }
  for (const cmsItem of cmsItems) {
    byId.set(cmsItem.id, cmsItem);
  }
  return Array.from(byId.values()).sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}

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
  }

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
      suppressedIds: configData.suppressedIds || {},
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

    const pages = mergeItems(cmsPages, baseline.pages, 'pages', seeded, suppressed);
    const sections = mergeItems(
      cmsSections,
      buildDefaultHomeSections(mergedProfile.visibleSections),
      'sections',
      seeded,
      suppressed
    );
    const projects = mergeItems(cmsProjects, baseline.projects, 'projects', seeded, suppressed);
    const skillsFlat = mergeItems(cmsSkills, baseline.skillsFlat, 'skills', seeded, suppressed);
    const experiences = mergeItems(cmsExps, baseline.experiences, 'experiences', seeded, suppressed);
    const education = mergeItems(cmsEdu, baseline.education, 'education', seeded, suppressed);
    const certifications = mergeItems(cmsCerts, baseline.certifications, 'certifications', seeded, suppressed);
    const achievements = mergeItems(cmsAchs, baseline.achievements, 'achievements', seeded, suppressed);
    const linkedinUpdates = mergeItems(cmsLi, baseline.linkedinUpdates, 'linkedinUpdates', seeded, suppressed);

    const liveData: PortfolioLiveData = {
      profile: mergedProfile,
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
  }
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
    projects: mergeItems(projects, baseline.projects, 'projects', siteConfig.seededCollections, siteConfig.suppressedIds),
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
      siteConfig.suppressedIds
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

export async function upsertCmsDoc(
  colName: string,
  docId: string,
  data: Record<string, unknown>,
  collectionKey?: string,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const safeId = sanitizeIdForFirestore(docId);
  const docPath = `${colName}/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      ...data,
      id: typeof data.id === 'number' ? data.id : safeId,
      updatedAt: new Date().toISOString(),
    };
    if (colName === 'cmsEducation') {
      const edu = data as unknown as CmsEducation & { statusLabel?: string };
      payload.statusLabel = (edu.statusLabel || edu.status || 'Completed').slice(0, 120);
      payload.status = ['draft', 'published', 'hidden', 'archived'].includes(String(edu.status))
        ? edu.status
        : 'published';
    }
    await setDoc(doc(db, colName, safeId), stripUndefinedDeep(payload));

    if (collectionKey && currentConfig && !currentConfig.seededCollections.includes(collectionKey)) {
      await setDoc(
        doc(db, 'cmsSiteConfig', 'main'),
        sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            seededCollections: [...currentConfig.seededCollections, collectionKey],
          },
          new Date().toISOString()
        )
      );
    }
    invalidatePublicCmsCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function saveSectionOrderBatch(
  sections: CmsSectionBlock[],
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  for (let i = 0; i < sections.length; i++) {
    const sec = { ...sections[i], displayOrder: i + 1, updatedAt: nowIso };
    batch.set(doc(db, 'cmsSections', sanitizeIdForFirestore(sec.id, 'sec')), stripUndefinedDeep(sec));
  }
  if (currentConfig && !currentConfig.seededCollections.includes('sections')) {
    batch.set(
      doc(db, 'cmsSiteConfig', 'main'),
      sanitizeSiteConfigForFirestore(
        {
          ...currentConfig,
          seededCollections: [...currentConfig.seededCollections, 'sections'],
        },
        nowIso
      )
    );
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

  const batch = writeBatch(db);
  batch.set(doc(db, 'cmsRecycleBin', binEntry.id), stripUndefinedDeep(binEntry));
  batch.delete(doc(db, colName, safeId));

  const willUpdateConfig = Boolean(currentConfig && !currentConfig.seededCollections.includes(collectionKey));
  if (currentConfig && willUpdateConfig) {
    const prevSuppressed = currentConfig.suppressedIds[collectionKey] || [];
    batch.set(
      doc(db, 'cmsSiteConfig', 'main'),
      sanitizeSiteConfigForFirestore(
        {
          ...currentConfig,
          suppressedIds: {
            ...currentConfig.suppressedIds,
            [collectionKey]: prevSuppressed.includes(safeId) ? prevSuppressed : [...prevSuppressed, safeId],
          },
        },
        new Date().toISOString()
      )
    );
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
    const targets = willUpdateConfig
      ? `${colName}/${safeId} (batch: cmsRecycleBin/${binEntry.id}, cmsSiteConfig/main)`
      : `${colName}/${safeId} (batch: cmsRecycleBin/${binEntry.id})`;
    handleFirestoreError(err, OperationType.DELETE, targets);
  }
}

export async function restoreFromRecycleBin(
  item: CmsRecycleBinItem,
  currentConfig?: PortfolioSiteConfig
): Promise<void> {
  const safeId = sanitizeIdForFirestore(item.originalId);
  const batch = writeBatch(db);
  const restoredPayload: Record<string, unknown> = {
    ...item.payload,
    id: safeId,
    updatedAt: new Date().toISOString(),
  };
  if (item.originalCollection === 'cmsEducation' && !restoredPayload.statusLabel) {
    restoredPayload.statusLabel = 'Completed';
  }
  batch.set(doc(db, item.originalCollection, safeId), stripUndefinedDeep(restoredPayload));
  batch.delete(doc(db, 'cmsRecycleBin', item.id));

  if (currentConfig) {
    const prevSuppressed = currentConfig.suppressedIds[item.collectionKey] || [];
    if (prevSuppressed.includes(safeId)) {
      batch.set(
        doc(db, 'cmsSiteConfig', 'main'),
        sanitizeSiteConfigForFirestore(
          {
            ...currentConfig,
            suppressedIds: {
              ...currentConfig.suppressedIds,
              [item.collectionKey]: prevSuppressed.filter((x) => x !== safeId),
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
    void recordAuditLog({
      actionType: 'restore',
      targetCollection: item.originalCollection,
      targetId: safeId,
      targetLabel: item.title,
      summary: `Restored "${item.title}" from Recycle Bin to ${item.originalCollection}.`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `cmsRecycleBin/${item.id}`);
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
    batch.set(doc(db, colName, safeId), stripUndefinedDeep(payload));
  }
  if (currentConfig && !currentConfig.seededCollections.includes(collectionKey)) {
    batch.set(
      doc(db, 'cmsSiteConfig', 'main'),
      sanitizeSiteConfigForFirestore(
        {
          ...currentConfig,
          seededCollections: [...currentConfig.seededCollections, collectionKey],
        },
        nowIso
      )
    );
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
    handleFirestoreError(err, OperationType.WRITE, `${colName}/bulk`);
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
  try {
    await deleteDoc(doc(db, colName, safeId));
    if (collectionKey && currentConfig) {
      const prevSuppressed = currentConfig.suppressedIds[collectionKey] || [];
      if (!prevSuppressed.includes(safeId)) {
        await setDoc(
          doc(db, 'cmsSiteConfig', 'main'),
          sanitizeSiteConfigForFirestore(
            {
              ...currentConfig,
              suppressedIds: {
                ...currentConfig.suppressedIds,
                [collectionKey]: [...prevSuppressed, safeId],
              },
            },
            new Date().toISOString()
          )
        );
      }
    }
    invalidatePublicCmsCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export async function seedFullBaselineToFirestore(): Promise<PortfolioSiteConfig> {
  const baseline = getBaselinePortfolioData();
  const nowIso = new Date().toISOString();
  const batch = writeBatch(db);

  for (const p of baseline.projects) {
    batch.set(doc(db, 'cmsProjects', p.id), stripUndefinedDeep({ ...p, updatedAt: nowIso }));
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
      batch.set(doc(db, colName, safeId), stripUndefinedDeep({ ...item, id: safeId, updatedAt: nowIso }));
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
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), {
      status,
      adminNote: adminNote.slice(0, 1000),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessageAdmin(messageId: string): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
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
  const snapshot: CmsSnapshot = {
    id: snapshotId,
    label: label.slice(0, 160),
    createdBy,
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
    await setDoc(doc(db, 'cmsSyncNotifications', safeId), {
      ...notif,
      id: safeId,
      title: notif.title.slice(0, 160),
      message: notif.message.slice(0, 600),
    });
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
  const batch = writeBatch(db);
  const nowIso = new Date().toISOString();
  let ops = 0;

  for (const repo of params.repos.slice(0, 120)) {
    if (ops >= 420) break;
    const repoDocId = sanitizeIdForFirestore(repo.repoName, 'repo');
    batch.set(doc(db, 'cmsGithubRepos', repoDocId), sanitizeGithubRepoForFirestore(repo, nowIso));
    ops++;
  }

  for (const proj of params.projectUpserts.slice(0, 120)) {
    if (ops >= 420) break;
    const projId = sanitizeIdForFirestore(proj.id, 'gh_proj');
    batch.set(doc(db, 'cmsProjects', projId), sanitizeProjectForFirestore(proj, projId, nowIso));
    ops++;
  }

  let writtenLogId = 'github_sync';
  if (params.logEntry && ops < 430) {
    // Always generate a unique log doc ID so repeat/coalesced syncs never collide with immutable logs (allow update: if false)
    const logId = sanitizeIdForFirestore(
      `${params.logEntry.id}_${Math.random().toString(36).slice(2, 6)}`,
      'sync'
    );
    writtenLogId = logId;
    batch.set(
      doc(db, 'cmsGithubSyncLogs', logId),
      sanitizeSyncLogForFirestore(params.logEntry, logId, nowIso)
    );
    ops++;
  }

  for (const notif of params.notifications.slice(0, 10)) {
    if (ops >= 445) break;
    // Generate a unique notification doc ID so repeat syncs always create instead of hitting update-only rules
    const notifId = sanitizeIdForFirestore(
      `${notif.id}_${Math.random().toString(36).slice(2, 6)}`,
      'notif'
    );
    batch.set(
      doc(db, 'cmsSyncNotifications', notifId),
      stripUndefinedDeep({
        id: notifId,
        source: ['github', 'linkedin', 'system'].includes(notif.source) ? notif.source : 'system',
        severity: ['info', 'warning', 'error'].includes(notif.severity) ? notif.severity : 'info',
        category: String(notif.category || 'sync').slice(0, 60),
        title: String(notif.title || 'Sync Update').slice(0, 160),
        message: String(notif.message || '').slice(0, 600),
        read: Boolean(notif.read),
        createdAt: String(notif.createdAt || nowIso).slice(0, 64),
      })
    );
    ops++;
  }

  if (params.currentConfig && !params.currentConfig.seededCollections.includes('projects')) {
    const nextConfig: PortfolioSiteConfig = {
      ...params.currentConfig,
      seededCollections: [...params.currentConfig.seededCollections, 'projects'],
    };
    batch.set(
      doc(db, 'cmsSiteConfig', 'main'),
      stripUndefinedDeep(sanitizeSiteConfigForFirestore(nextConfig, nowIso))
    );
  }

  try {
    await batch.commit();
    invalidatePublicCmsCache();
    void recordAuditLog({
      actionType: 'sync',
      targetCollection: 'cmsGithubRepos',
      targetId: writtenLogId,
      targetLabel: 'Autonomous GitHub Sync',
      summary: (params.logEntry?.message || `Synchronized ${params.repos.length} repositories and ${params.projectUpserts.length} project records.`).slice(0, 500),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'persistReconciledSyncBatch');
  }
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

  const nextSeeded = new Set(params.currentConfig?.seededCollections || []);
  let seedChanged = false;
  if (params.experiences.length > 0 && !nextSeeded.has('experiences')) {
    nextSeeded.add('experiences');
    seedChanged = true;
  }
  if (params.certifications.length > 0 && !nextSeeded.has('certifications')) {
    nextSeeded.add('certifications');
    seedChanged = true;
  }
  if (params.currentConfig && seedChanged) {
    batch.set(
      doc(db, 'cmsSiteConfig', 'main'),
      sanitizeSiteConfigForFirestore(
        {
          ...params.currentConfig,
          seededCollections: Array.from(nextSeeded),
        },
        nowIso
      )
    );
  }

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


