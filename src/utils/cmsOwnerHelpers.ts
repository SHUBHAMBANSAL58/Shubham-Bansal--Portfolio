import type {
  CmsNavigationConfig,
  CmsPage,
  CmsRecycleBinItem,
  CmsSectionBlock,
  NavLinkItem,
  SectionVisibilityConfig,
} from '../types/cms';
import { sanitizeHttpUrl } from './urlSanitizer';

const RESERVED_SLUGS = new Set(['admin', 'api', 'assets', 'storage', 'sitemap.xml']);

export function normalizePageSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!cleaned || RESERVED_SLUGS.has(cleaned)) {
    return 'custom-page';
  }
  return cleaned;
}

export function moveArrayItemOrder<T extends { id: string; displayOrder: number }>(
  items: T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy.map((item, idx) => ({ ...item, displayOrder: idx + 1 }));
}

export function duplicateCmsRecord<
  T extends { id: string; displayOrder?: number; status?: unknown; title?: string; name?: string }
>(record: T, idPrefix: string): T {
  const copyId = `${idPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const next: T = {
    ...record,
    id: copyId,
    displayOrder: (record.displayOrder ?? 1) + 1,
    status: 'draft',
  };
  if (typeof next.title === 'string' && next.title.trim()) {
    next.title = `${next.title} (Copy)`.slice(0, 160);
  }
  if (typeof next.name === 'string' && next.name.trim()) {
    next.name = `${next.name} (Copy)`.slice(0, 100);
  }
  return next;
}

export const DEFAULT_NAVIGATION_CONFIG: CmsNavigationConfig = {
  headerLinks: [
    { id: 'nav_about', label: 'About', href: '#about', location: 'header', linkType: 'anchor', visible: true, displayOrder: 1 },
    { id: 'nav_skills', label: 'Skills', href: '#skills', location: 'header', linkType: 'anchor', visible: true, displayOrder: 2 },
    { id: 'nav_experience', label: 'Experience', href: '#experience', location: 'header', linkType: 'anchor', visible: true, displayOrder: 3 },
    { id: 'nav_projects', label: 'Projects', href: '#projects', location: 'header', linkType: 'anchor', visible: true, displayOrder: 4 },
    { id: 'nav_activity', label: 'Activity', href: '#activity', location: 'header', linkType: 'anchor', visible: true, displayOrder: 5 },
    { id: 'nav_contact', label: 'Contact', href: '#contact', location: 'header', linkType: 'anchor', visible: true, displayOrder: 6 },
  ],
  footerLinks: [
    { id: 'foot_home', label: 'Home', href: '#home', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 1 },
    { id: 'foot_about', label: 'About', href: '#about', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 2 },
    { id: 'foot_skills', label: 'Skills', href: '#skills', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 3 },
    { id: 'foot_experience', label: 'Experience', href: '#experience', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 4 },
    { id: 'foot_projects', label: 'Projects', href: '#projects', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 5 },
    { id: 'foot_achievements', label: 'Achievements', href: '#achievements', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 6 },
    { id: 'foot_certificates', label: 'Certificates', href: '#certificates', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 7 },
    { id: 'foot_activity', label: 'Activity', href: '#activity', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 8 },
    { id: 'foot_contact', label: 'Contact', href: '#contact', location: 'footer', linkType: 'anchor', visible: true, displayOrder: 9 },
  ],
};

function sanitizeNavLinkHref(href: string, linkType: NavLinkItem['linkType']): string {
  const trimmed = href.trim();
  if (linkType === 'anchor') {
    return trimmed.startsWith('#') ? trimmed : `#${trimmed.replace(/^\/+/, '')}`;
  }
  if (linkType === 'internal_page') {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
  return sanitizeHttpUrl(trimmed) ?? '#';
}

export function sanitizeNavigationConfig(nav: CmsNavigationConfig): CmsNavigationConfig {
  const cleanList = (list: NavLinkItem[], loc: 'header' | 'footer'): NavLinkItem[] =>
    list
      .filter((item) => item && typeof item.label === 'string' && item.label.trim().length > 0)
      .map((item, idx) => {
        const safeHref = sanitizeNavLinkHref(item.href || '#home', item.linkType || 'anchor');
        return {
          ...item,
          id: item.id || `${loc}_${idx}_${Date.now()}`,
          label: item.label.trim().slice(0, 60),
          href: safeHref,
          location: loc,
          visible: item.visible !== false,
          displayOrder: idx + 1,
        };
      });

  return {
    headerLinks: cleanList(nav.headerLinks || [], 'header'),
    footerLinks: cleanList(nav.footerLinks || [], 'footer'),
  };
}

export const DEFAULT_CMS_PAGES: CmsPage[] = [
  {
    id: 'page_home',
    slug: 'home',
    title: 'Main Portfolio',
    description: 'Primary developer portfolio landing experience.',
    status: 'published',
    isHome: true,
    displayOrder: 1,
  },
];

export function buildDefaultHomeSections(vis: SectionVisibilityConfig): CmsSectionBlock[] {
  const statusFor = (visible: boolean) => (visible ? 'published' : 'hidden');
  return [
    { id: 'sec_home_hero', pageSlug: 'home', blockType: 'hero', title: 'Hero Introduction & Focus', status: 'published', displayOrder: 1, isCoreSection: true },
    { id: 'sec_home_about', pageSlug: 'home', blockType: 'about', title: 'About Me & Focus Pillars', status: statusFor(vis.about), displayOrder: 2, isCoreSection: true },
    { id: 'sec_home_skills', pageSlug: 'home', blockType: 'skills_grid', title: 'Technical Skills Matrix', status: statusFor(vis.skills), displayOrder: 3, isCoreSection: true },
    { id: 'sec_home_experience', pageSlug: 'home', blockType: 'experience_timeline', title: 'Internships & Experience', status: statusFor(vis.experience), displayOrder: 4, isCoreSection: true },
    { id: 'sec_home_projects', pageSlug: 'home', blockType: 'projects_showcase', title: 'Featured Software Projects', status: statusFor(vis.projects), displayOrder: 5, isCoreSection: true },
    { id: 'sec_home_journey', pageSlug: 'home', blockType: 'developer_journey', title: 'Developer Journey Timeline', status: statusFor(vis.journey), displayOrder: 6, isCoreSection: true },
    { id: 'sec_home_achievements', pageSlug: 'home', blockType: 'achievements', title: 'Honors & Achievements', status: statusFor(vis.achievements), displayOrder: 7, isCoreSection: true },
    { id: 'sec_home_certifications', pageSlug: 'home', blockType: 'certifications_grid', title: 'Certifications & Badges', status: statusFor(vis.certifications), displayOrder: 8, isCoreSection: true },
    { id: 'sec_home_education', pageSlug: 'home', blockType: 'education_timeline', title: 'Education & Academics', status: statusFor(vis.education), displayOrder: 9, isCoreSection: true },
    { id: 'sec_home_activity', pageSlug: 'home', blockType: 'activity_feed', title: 'Live Activity & LinkedIn Updates', status: statusFor(vis.activity), displayOrder: 10, isCoreSection: true },
    { id: 'sec_home_github', pageSlug: 'home', blockType: 'github_activity', title: 'GitHub Repository Explorer', status: statusFor(vis.github), displayOrder: 11, isCoreSection: true },
    { id: 'sec_home_contact', pageSlug: 'home', blockType: 'contact', title: 'Contact & Collaboration Form', status: statusFor(vis.contact), displayOrder: 12, isCoreSection: true },
  ];
}

function removeUndefinedDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map(removeUndefinedDeep);
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        out[k] = removeUndefinedDeep(v);
      }
    }
    return out;
  }
  return value;
}

export function buildRecycleBinEntry(
  originalCollection: string,
  collectionKey: string,
  originalId: string,
  title: string,
  summary: string,
  actorEmail: string,
  payload: Record<string, unknown>
): CmsRecycleBinItem {
  return {
    id: `bin_${collectionKey}_${originalId}_${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120),
    originalCollection,
    collectionKey,
    originalId,
    title: title.slice(0, 240) || originalId,
    summary: summary.slice(0, 600),
    deletedAt: new Date().toISOString(),
    deletedBy: actorEmail,
    payload: removeUndefinedDeep({ ...payload, id: originalId }) as Record<string, unknown>,
  };
}
