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
  CmsAchievement,
  CmsCertification,
  CmsEducation,
  CmsExperience,
  CmsLinkedInUpdate,
  CmsProject,
  CmsSkillItem,
  HeroCtaButton,
  PortfolioLiveData,
  PortfolioSiteConfig,
  ResumeVersionItem,
  SocialLinkItem,
} from '../types/cms';
import type { SkillCategory } from '../types/portfolio';
import { DEFAULT_DESIGN_SETTINGS } from '../utils/designTokens';
import {
  DEFAULT_CMS_PAGES,
  DEFAULT_NAVIGATION_CONFIG,
  buildDefaultHomeSections,
} from '../utils/cmsOwnerHelpers';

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
  'B.Tech CSE undergraduate at IMS Engineering College, Ghaziabad (AKTU, 2025–2029)',
  'Winter Intern (Web Developer) at Codec Technologies India; prior internships at CodSoft & InternNova',
  'Google Student Ambassador 2026 & MyGov India Campus Ambassador',
  'Practising DSA on LeetCode (shubhambansal58) · Hacktoberfest 2026 Hack Day',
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
    updatedAt: '2026-12-29',
    sizeBytes: 120547,
    storageType: 'bundled',
    isActive: true,
    visible: true,
  },
];

export const PERMANENTLY_REMOVED_PROJECT_IDS = [
  'simple-ecommerce-store',
  'project-management-tool',
  'hrms-system',
] as const;

export const PERMANENTLY_REMOVED_ACHIEVEMENT_IDS = ['ach-hrms-colead'] as const;

const REMOVED_PROJECT_ID_SET = new Set<string>(PERMANENTLY_REMOVED_PROJECT_IDS);

const REMOVED_ACHIEVEMENT_ID_SET = new Set<string>(PERMANENTLY_REMOVED_ACHIEVEMENT_IDS);

export function isPermanentlyRemovedProjectId(id: string | null | undefined): boolean {
  if (!id) return false;
  return REMOVED_PROJECT_ID_SET.has(id.trim().toLowerCase());
}

export function isPermanentlyRemovedAchievementId(id: string | null | undefined): boolean {
  if (!id) return false;
  return REMOVED_ACHIEVEMENT_ID_SET.has(id.trim().toLowerCase());
}

export function findPurgeableRecycleBinItems<T extends { originalCollection?: string; originalId?: string }>(
  items: readonly T[]
): T[] {
  return items.filter((item) => {
    const col = item.originalCollection || '';
    const oid = item.originalId || '';
    if (col === 'cmsProjects' && isPermanentlyRemovedProjectId(oid)) return true;
    if (col === 'cmsAchievements' && isPermanentlyRemovedAchievementId(oid)) return true;
    return false;
  });
}

export const BASELINE_ACHIEVEMENTS: CmsAchievement[] = [
  {
    id: 'ach-leetcode',
    title: 'LeetCode — shubhambansal58',
    issuerOrEvent: 'Competitive Programming',
    date: 'Ongoing',
    category: 'Competition',
    description: 'Practising data structures and algorithms.',
    proofUrl: 'https://leetcode.com/u/shubhambansal58/',
    featured: true,
    displayOrder: 1,
    status: 'published',
  },
  {
    id: 'ach-hacktoberfest-2026',
    title: 'Hacktoberfest 2026 Hack Day',
    issuerOrEvent: 'New Delhi x South Asian University',
    date: '2026',
    category: 'Hackathon',
    description: 'Participated in Hacktoberfest 2026 Hack Day — New Delhi x South Asian University.',
    featured: true,
    displayOrder: 2,
    status: 'published',
  },
  {
    id: 'ach-mygov-ambassador',
    title: 'Campus Ambassador',
    issuerOrEvent: 'MyGov India',
    date: 'Oct 2026 – Present',
    category: 'Leadership',
    description: 'Serving as Campus Ambassador for MyGov India.',
    featured: true,
    displayOrder: 3,
    status: 'published',
  },
  {
    id: 'ach-ibm-credly',
    title: 'IBM SkillsBuild AI Credential',
    issuerOrEvent: 'IBM / Credly',
    date: '2026',
    category: 'Recognition',
    description:
      'Earned Credly digital credential covering core Artificial Intelligence, Machine Learning, NLP, and AI Ethics fundamentals.',
    proofUrl: 'https://www.credly.com/badges/08a80293-7df7-4d1d-b095-a1b0a3d46e3a',
    featured: true,
    displayOrder: 4,
    status: 'published',
  },
];

export const BASELINE_LINKEDIN_UPDATES: CmsLinkedInUpdate[] = [];

export function getBaselineSiteConfig(): PortfolioSiteConfig {
  return {
    name: PERSONAL_INFO.name,
    tagline: PERSONAL_INFO.tagline,
    role: PERSONAL_INFO.role,
    bio: PERSONAL_INFO.bio,
    heroHeadlinePrefix: "Hi, I'm",
    heroFocusLabel: 'Engineering Focus',
    heroFocusBadge: 'Full-Stack & Applied AI',
    heroFocusStack: ['TypeScript', 'React', 'Node.js', 'Firebase'],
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
    suppressedIds: {
      experiences: ['exp-codealpha', 'exp-thiranex'],
      projects: [...PERMANENTLY_REMOVED_PROJECT_IDS],
      achievements: [...PERMANENTLY_REMOVED_ACHIEVEMENT_IDS],
    },
    seoTitle: 'Shubham Bansal | Full Stack Developer & AI Portfolio',
    seoDescription:
      'Portfolio of Shubham Bansal, a Computer Science Engineering undergraduate and Full Stack Developer building React, Node.js, and AI web applications.',
    resumeUrl: '/Shubham_Bansal_Resume.pdf',
    resumeFilename: 'Shubham_Bansal_Resume.pdf',
    resumeUpdatedAt: '2026-12-29',
    resumeSizeBytes: 120547,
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

export const PUBLIC_CACHE_KEY = 'sb_portfolio_cms_public_cache_v6';
export const PUBLIC_CACHE_TTL_MS = 3 * 60 * 1000;

export function invalidatePublicCmsCache(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PUBLIC_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}
