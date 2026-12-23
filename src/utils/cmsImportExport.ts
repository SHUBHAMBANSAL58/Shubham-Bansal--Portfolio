import type {
  CmsAchievement,
  CmsActivityEvent,
  CmsCertification,
  CmsDesignSettings,
  CmsEducation,
  CmsExperience,
  CmsLinkedInUpdate,
  CmsNavigationConfig,
  CmsPage,
  CmsProject,
  CmsSectionBlock,
  CmsSkillItem,
  ContentStatus,
  PortfolioSiteConfig,
} from '../types/cms';
import { SAFE_SECTION_BLOCK_TYPES } from '../types/cms';
import { sanitizeHttpUrl } from './urlSanitizer';

export interface PortfolioExportPayload {
  schemaVersion: '2.0';
  exportedAt: string;
  siteConfig: PortfolioSiteConfig;
  designSettings?: CmsDesignSettings;
  navigation?: CmsNavigationConfig;
  pages?: CmsPage[];
  sections?: CmsSectionBlock[];
  projects: CmsProject[];
  skills: CmsSkillItem[];
  experiences: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  achievements: CmsAchievement[];
  linkedinUpdates: CmsLinkedInUpdate[];
  activityFeed?: CmsActivityEvent[];
}

export interface ImportInvalidRecord {
  collection: string;
  index: number;
  id?: string;
  reason: string;
}

export interface ImportCollectionDiff<T extends { id: string }> {
  toCreate: T[];
  toUpdate: T[];
  duplicatesSkipped: string[];
}

export interface ImportPreviewResult {
  ok: boolean;
  fatalError?: string;
  invalidRecords: ImportInvalidRecord[];
  hasSiteConfig: boolean;
  hasDesignSettings: boolean;
  hasNavigation: boolean;
  parsedData: Partial<PortfolioExportPayload>;
  summary: {
    totalValidRecords: number;
    newRecords: number;
    updatedRecords: number;
    duplicateSkipped: number;
    invalidCount: number;
  };
  collections: {
    projects: ImportCollectionDiff<CmsProject>;
    skills: ImportCollectionDiff<CmsSkillItem>;
    experiences: ImportCollectionDiff<CmsExperience>;
    education: ImportCollectionDiff<CmsEducation>;
    certifications: ImportCollectionDiff<CmsCertification>;
    achievements: ImportCollectionDiff<CmsAchievement>;
    linkedinUpdates: ImportCollectionDiff<CmsLinkedInUpdate>;
    pages: ImportCollectionDiff<CmsPage>;
    sections: ImportCollectionDiff<CmsSectionBlock>;
  };
}

const VALID_STATUSES: ContentStatus[] = ['draft', 'published', 'hidden', 'archived'];

function hasPrototypeKeys(obj: unknown): boolean {
  if (!obj || typeof obj !== 'object') return false;
  return (
    Object.prototype.hasOwnProperty.call(obj, '__proto__') ||
    Object.prototype.hasOwnProperty.call(obj, 'constructor') ||
    Object.prototype.hasOwnProperty.call(obj, 'prototype')
  );
}

function isNonEmptyString(val: unknown, maxLen = 4000): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.length <= maxLen;
}

function isSafeStatus(val: unknown): val is ContentStatus {
  return typeof val === 'string' && VALID_STATUSES.includes(val as ContentStatus);
}

export function buildPortfolioJsonExport(data: Omit<PortfolioExportPayload, 'schemaVersion' | 'exportedAt'>): string {
  const payload: PortfolioExportPayload = {
    schemaVersion: '2.0',
    exportedAt: new Date().toISOString(),
    ...data,
  };
  return JSON.stringify(payload, null, 2);
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildPortfolioCsvExport(data: {
  projects: CmsProject[];
  skills: CmsSkillItem[];
  experiences: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  achievements: CmsAchievement[];
  linkedinUpdates: CmsLinkedInUpdate[];
  pages?: CmsPage[];
  sections?: CmsSectionBlock[];
}): string {
  const rows: string[][] = [
    ['collection', 'id', 'title', 'status', 'subtitle_or_category', 'updated_or_date', 'summary'],
  ];

  for (const p of data.projects) {
    rows.push(['projects', p.id, p.title, p.status, p.category, p.dateCompleted || '', p.tagline]);
  }
  for (const s of data.skills) {
    rows.push(['skills', s.id, s.name, s.status, s.categoryTitle, '', s.description]);
  }
  for (const e of data.experiences) {
    rows.push(['experiences', e.id, `${e.role} @ ${e.organization}`, e.status, e.type, e.period, e.description]);
  }
  for (const ed of data.education) {
    rows.push(['education', ed.id, ed.degree, ed.status, ed.institution, ed.period, ed.statusLabel || ed.status]);
  }
  for (const c of data.certifications) {
    rows.push(['certifications', c.id, c.title, c.status, c.issuer, c.date || '', c.description]);
  }
  for (const a of data.achievements) {
    rows.push(['achievements', a.id, a.title, a.status, a.issuerOrEvent, a.date, a.description]);
  }
  for (const l of data.linkedinUpdates) {
    rows.push(['linkedinUpdates', l.id, l.title, l.status, l.postUrl, l.publishedDate, l.summary]);
  }
  for (const pg of data.pages || []) {
    rows.push(['pages', pg.id, pg.title, pg.status, pg.slug, pg.updatedAt || '', pg.description]);
  }
  for (const sec of data.sections || []) {
    rows.push(['sections', sec.id, sec.title, sec.status, `${sec.pageSlug}:${sec.blockType}`, '', sec.subtitle || '']);
  }

  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

function diffCollection<T extends { id: string }>(
  incoming: unknown,
  existingItems: T[],
  collectionName: string,
  validator: (item: unknown) => { valid: boolean; reason?: string; normalized?: T },
  invalidRecords: ImportInvalidRecord[],
  skipDuplicates: boolean
): ImportCollectionDiff<T> {
  const diff: ImportCollectionDiff<T> = {
    toCreate: [],
    toUpdate: [],
    duplicatesSkipped: [],
  };
  if (incoming === undefined) return diff;
  if (!Array.isArray(incoming)) {
    invalidRecords.push({
      collection: collectionName,
      index: 0,
      reason: `Expected "${collectionName}" to be an array.`,
    });
    return diff;
  }

  const existingIds = new Set(existingItems.map((item) => item.id));
  const seenIds = new Set<string>();

  incoming.forEach((raw, idx) => {
    if (hasPrototypeKeys(raw)) {
      invalidRecords.push({
        collection: collectionName,
        index: idx,
        reason: 'Rejected unsafe prototype property key.',
      });
      return;
    }
    const checked = validator(raw);
    if (!checked.valid || !checked.normalized) {
      invalidRecords.push({
        collection: collectionName,
        index: idx,
        id: typeof (raw as { id?: unknown })?.id === 'string' ? (raw as { id: string }).id : undefined,
        reason: checked.reason || 'Validation failed.',
      });
      return;
    }
    const rec = checked.normalized;
    if (seenIds.has(rec.id)) {
      diff.duplicatesSkipped.push(rec.id);
      return;
    }
    seenIds.add(rec.id);

    if (existingIds.has(rec.id)) {
      if (skipDuplicates) {
        diff.duplicatesSkipped.push(rec.id);
      } else {
        diff.toUpdate.push(rec);
      }
    } else {
      diff.toCreate.push(rec);
    }
  });

  return diff;
}

export function validateAndPreviewCmsImport(
  rawJsonText: string,
  existing: {
    projects: CmsProject[];
    skills: CmsSkillItem[];
    experiences: CmsExperience[];
    education: CmsEducation[];
    certifications: CmsCertification[];
    achievements: CmsAchievement[];
    linkedinUpdates: CmsLinkedInUpdate[];
    pages: CmsPage[];
    sections: CmsSectionBlock[];
  },
  options: { skipExistingDuplicates?: boolean } = {}
): ImportPreviewResult {
  const skipDuplicates = options.skipExistingDuplicates ?? false;

  const emptyCollections = (): ImportPreviewResult['collections'] => ({
    projects: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    skills: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    experiences: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    education: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    certifications: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    achievements: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    linkedinUpdates: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    pages: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
    sections: { toCreate: [], toUpdate: [], duplicatesSkipped: [] },
  });

  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(rawJsonText);
  } catch (err) {
    return {
      ok: false,
      fatalError: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file'}`,
      invalidRecords: [],
      hasSiteConfig: false,
      hasDesignSettings: false,
      hasNavigation: false,
      parsedData: {},
      summary: { totalValidRecords: 0, newRecords: 0, updatedRecords: 0, duplicateSkipped: 0, invalidCount: 0 },
      collections: emptyCollections(),
    };
  }

  if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed) || hasPrototypeKeys(rawParsed)) {
    return {
      ok: false,
      fatalError: 'Import root must be a valid JSON object matching CMS export structure.',
      invalidRecords: [],
      hasSiteConfig: false,
      hasDesignSettings: false,
      hasNavigation: false,
      parsedData: {},
      summary: { totalValidRecords: 0, newRecords: 0, updatedRecords: 0, duplicateSkipped: 0, invalidCount: 0 },
      collections: emptyCollections(),
    };
  }

  const obj = rawParsed as Record<string, unknown>;
  const invalidRecords: ImportInvalidRecord[] = [];

  const projects = diffCollection<CmsProject>(
    obj.projects,
    existing.projects,
    'projects',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128)) return { valid: false, reason: 'Missing valid project id.' };
      if (!isNonEmptyString(r.title, 160)) return { valid: false, reason: 'Missing project title.' };
      if (!isNonEmptyString(r.description, 4000)) return { valid: false, reason: 'Missing project description.' };
      const githubUrl = isNonEmptyString(r.githubUrl, 500)
        ? (sanitizeHttpUrl(r.githubUrl) ?? 'https://github.com/SHUBHAMBANSAL58')
        : 'https://github.com/SHUBHAMBANSAL58';
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsProject),
          id: r.id.trim(),
          title: r.title.trim(),
          tagline: isNonEmptyString(r.tagline, 240) ? r.tagline.trim() : r.title.trim(),
          description: r.description.trim(),
          githubUrl,
          category: isNonEmptyString(r.category, 60) ? r.category.trim() : 'Full Stack',
          status: isSafeStatus(r.status) ? r.status : 'draft',
          ownership: r.ownership === 'manual' || r.ownership === 'github_synced' || r.ownership === 'hybrid' ? r.ownership : 'manual',
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          featured: Boolean(r.featured),
          technologies: Array.isArray(r.technologies) ? r.technologies.map(String).slice(0, 30) : [],
          features: Array.isArray(r.features) ? r.features.map(String).slice(0, 20) : [],
          highlights: Array.isArray(r.highlights) ? r.highlights.map(String).slice(0, 15) : [],
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const skills = diffCollection<CmsSkillItem>(
    obj.skills,
    existing.skills,
    'skills',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.name, 100) || !isNonEmptyString(r.categoryTitle, 100)) {
        return { valid: false, reason: 'Skill requires id, name, and categoryTitle.' };
      }
      return {
        valid: true,
        normalized: {
          id: r.id.trim(),
          name: r.name.trim(),
          categoryTitle: r.categoryTitle.trim(),
          description: isNonEmptyString(r.description, 400) ? r.description.trim() : r.name.trim(),
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          status: isSafeStatus(r.status) ? r.status : 'published',
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const experiences = diffCollection<CmsExperience>(
    obj.experiences,
    existing.experiences,
    'experiences',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.organization, 160) || !isNonEmptyString(r.role, 160)) {
        return { valid: false, reason: 'Experience requires id, organization, and role.' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsExperience),
          id: r.id.trim(),
          organization: r.organization.trim(),
          role: r.role.trim(),
          period: isNonEmptyString(r.period, 100) ? r.period.trim() : '2026',
          description: isNonEmptyString(r.description, 2000) ? r.description.trim() : r.role.trim(),
          type: r.type === 'Ambassadorship' ? 'Ambassadorship' : 'Internship',
          responsibilities: Array.isArray(r.responsibilities) ? r.responsibilities.map(String).slice(0, 15) : [],
          technologies: Array.isArray(r.technologies) ? r.technologies.map(String).slice(0, 25) : [],
          verifiedStatus: isNonEmptyString(r.verifiedStatus, 120) ? r.verifiedStatus.trim() : 'Verified',
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          status: isSafeStatus(r.status) ? r.status : 'published',
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const education = diffCollection<CmsEducation>(
    obj.education,
    existing.education,
    'education',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.degree, 200) || !isNonEmptyString(r.institution, 200)) {
        return { valid: false, reason: 'Education requires id, degree, and institution.' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsEducation),
          id: r.id.trim(),
          degree: r.degree.trim(),
          institution: r.institution.trim(),
          period: isNonEmptyString(r.period, 80) ? r.period.trim() : '2025 – 2029',
          statusLabel: isNonEmptyString(r.statusLabel, 120) ? r.statusLabel.trim() : 'Completed',
          status: isSafeStatus(r.status) ? r.status : 'published',
          highlights: Array.isArray(r.highlights) ? r.highlights.map(String).slice(0, 15) : [],
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const certifications = diffCollection<CmsCertification>(
    obj.certifications,
    existing.certifications,
    'certifications',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.title, 200) || !isNonEmptyString(r.issuer, 160)) {
        return { valid: false, reason: 'Certification requires id, title, and issuer.' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsCertification),
          id: r.id.trim(),
          title: r.title.trim(),
          issuer: r.issuer.trim(),
          description: isNonEmptyString(r.description, 1200) ? r.description.trim() : r.title.trim(),
          skillsGained: Array.isArray(r.skillsGained) ? r.skillsGained.map(String).slice(0, 20) : [],
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          status: isSafeStatus(r.status) ? r.status : 'published',
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const achievements = diffCollection<CmsAchievement>(
    obj.achievements,
    existing.achievements,
    'achievements',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.title, 200) || !isNonEmptyString(r.issuerOrEvent, 160)) {
        return { valid: false, reason: 'Achievement requires id, title, and issuerOrEvent.' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsAchievement),
          id: r.id.trim(),
          title: r.title.trim(),
          issuerOrEvent: r.issuerOrEvent.trim(),
          date: isNonEmptyString(r.date, 60) ? r.date.trim() : '2026',
          category: (isNonEmptyString(r.category, 60) ? r.category : 'Recognition') as CmsAchievement['category'],
          description: isNonEmptyString(r.description, 1500) ? r.description.trim() : r.title.trim(),
          featured: Boolean(r.featured),
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          status: isSafeStatus(r.status) ? r.status : 'published',
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const linkedinUpdates = diffCollection<CmsLinkedInUpdate>(
    obj.linkedinUpdates,
    existing.linkedinUpdates,
    'linkedinUpdates',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.title, 200) || !isNonEmptyString(r.summary, 2000)) {
        return { valid: false, reason: 'LinkedIn update requires id, title, and summary.' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsLinkedInUpdate),
          id: r.id.trim(),
          title: r.title.trim(),
          summary: r.summary.trim(),
          postUrl: sanitizeHttpUrl(typeof r.postUrl === 'string' ? r.postUrl : 'https://linkedin.com') ?? 'https://linkedin.com',
          publishedDate: isNonEmptyString(r.publishedDate, 60) ? r.publishedDate.trim() : '2026',
          useOfficialEmbed: Boolean(r.useOfficialEmbed),
          featured: Boolean(r.featured),
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
          status: isSafeStatus(r.status) ? r.status : 'published',
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const pages = diffCollection<CmsPage>(
    obj.pages,
    existing.pages,
    'pages',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.slug, 80) || !isNonEmptyString(r.title, 160)) {
        return { valid: false, reason: 'Page requires id, slug, and title.' };
      }
      const cleanSlug = r.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
      if (cleanSlug === 'admin' || cleanSlug === 'api') {
        return { valid: false, reason: 'Page slug cannot use reserved routes (admin/api).' };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsPage),
          id: r.id.trim(),
          slug: cleanSlug,
          title: r.title.trim(),
          description: isNonEmptyString(r.description, 1000) ? r.description.trim() : '',
          status: isSafeStatus(r.status) ? r.status : 'draft',
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 1,
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const sections = diffCollection<CmsSectionBlock>(
    obj.sections,
    existing.sections,
    'sections',
    (item) => {
      const r = item as Record<string, unknown>;
      if (!r || typeof r !== 'object') return { valid: false, reason: 'Record must be an object.' };
      if (!isNonEmptyString(r.id, 128) || !isNonEmptyString(r.pageSlug, 80) || !isNonEmptyString(r.title, 200)) {
        return { valid: false, reason: 'Section requires id, pageSlug, and title.' };
      }
      if (!SAFE_SECTION_BLOCK_TYPES.includes(r.blockType as CmsSectionBlock['blockType'])) {
        return { valid: false, reason: `Unsupported or unsafe section blockType "${String(r.blockType)}".` };
      }
      return {
        valid: true,
        normalized: {
          ...(r as unknown as CmsSectionBlock),
          id: r.id.trim(),
          pageSlug: r.pageSlug.trim().toLowerCase(),
          blockType: r.blockType as CmsSectionBlock['blockType'],
          title: r.title.trim(),
          status: isSafeStatus(r.status) ? r.status : 'draft',
          displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : 99,
        },
      };
    },
    invalidRecords,
    skipDuplicates
  );

  const allDiffs = [
    projects,
    skills,
    experiences,
    education,
    certifications,
    achievements,
    linkedinUpdates,
    pages,
    sections,
  ];
  const newRecords = allDiffs.reduce((sum, d) => sum + d.toCreate.length, 0);
  const updatedRecords = allDiffs.reduce((sum, d) => sum + d.toUpdate.length, 0);
  const duplicateSkipped = allDiffs.reduce((sum, d) => sum + d.duplicatesSkipped.length, 0);

  const hasSiteConfig = Boolean(obj.siteConfig && typeof obj.siteConfig === 'object' && !Array.isArray(obj.siteConfig));
  const hasDesignSettings = Boolean(obj.designSettings && typeof obj.designSettings === 'object' && !Array.isArray(obj.designSettings));
  const hasNavigation = Boolean(obj.navigation && typeof obj.navigation === 'object' && !Array.isArray(obj.navigation));

  const parsedData: Partial<PortfolioExportPayload> = {};
  if (hasSiteConfig) parsedData.siteConfig = obj.siteConfig as PortfolioSiteConfig;
  if (hasDesignSettings) parsedData.designSettings = obj.designSettings as CmsDesignSettings;
  if (hasNavigation) parsedData.navigation = obj.navigation as CmsNavigationConfig;

  return {
    ok: newRecords + updatedRecords > 0 || hasSiteConfig || hasDesignSettings || hasNavigation,
    invalidRecords,
    hasSiteConfig,
    hasDesignSettings,
    hasNavigation,
    parsedData,
    summary: {
      totalValidRecords: newRecords + updatedRecords,
      newRecords,
      updatedRecords,
      duplicateSkipped,
      invalidCount: invalidRecords.length,
    },
    collections: {
      projects,
      skills,
      experiences,
      education,
      certifications,
      achievements,
      linkedinUpdates,
      pages,
      sections,
    },
  };
}
