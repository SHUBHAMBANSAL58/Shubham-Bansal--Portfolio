import type {
  AnimationIntensity,
  BackgroundMode,
  CmsCertification,
  CmsDesignSettings,
  CmsExperience,
  CmsNavigationConfig,
  CmsProject,
  CmsSkillItem,
  CmsSnapshot,
  NormalizedGithubRepo,
  PortfolioLiveData,
  PortfolioSiteConfig,
  ThreeScenePreset,
} from '../types/cms';
import type { ProjectArchitecture } from '../types/architecture';
import type { Project, SkillCategory } from '../types/portfolio';
import {
  DEFAULT_DESIGN_SETTINGS,
  DESIGN_FONT_OPTIONS,
  DESIGN_HEADING_OPTIONS,
  DESIGN_PRESETS,
  clampDesignPercentage,
  sanitizeHexColor,
} from './designTokens';
import { sanitizeHttpUrl } from './urlSanitizer';

export interface GithubLanguageBreakdownItem {
  language: string;
  count: number;
  percentage: number;
  stars: number;
}

export interface GithubAnalyticsSummary {
  totalVisibleRepos: number;
  totalStars: number;
  totalForks: number;
  linkedProjectCount: number;
  archivedCount: number;
  latestPushedAt: string | null;
  topLanguage: string | null;
  languages: GithubLanguageBreakdownItem[];
}

export function computeGithubAnalytics(repos: NormalizedGithubRepo[]): GithubAnalyticsSummary {
  const visible = repos.filter((r) => !r.hidden && !r.unavailable);
  const totalVisibleRepos = visible.length;
  let totalStars = 0;
  let totalForks = 0;
  let linkedProjectCount = 0;
  let archivedCount = 0;
  let latestMs = 0;
  let latestPushedAt: string | null = null;

  const langMap = new Map<string, { count: number; stars: number }>();

  for (const repo of visible) {
    totalStars += Number.isFinite(repo.stars) ? repo.stars : 0;
    totalForks += Number.isFinite(repo.forks) ? repo.forks : 0;
    if (repo.isLinkedToProject) linkedProjectCount += 1;
    if (repo.archived) archivedCount += 1;

    if (repo.pushedAt) {
      const ms = Date.parse(repo.pushedAt);
      if (Number.isFinite(ms) && ms > latestMs) {
        latestMs = ms;
        latestPushedAt = repo.pushedAt;
      }
    }

    const lang = (repo.language || 'Code').trim() || 'Code';
    const current = langMap.get(lang) || { count: 0, stars: 0 };
    current.count += 1;
    current.stars += Number.isFinite(repo.stars) ? repo.stars : 0;
    langMap.set(lang, current);
  }

  const sortedLangs = Array.from(langMap.entries())
    .map(([language, stats]) => ({
      language,
      count: stats.count,
      stars: stats.stars,
      percentage: totalVisibleRepos > 0 ? Math.round((stats.count / totalVisibleRepos) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || b.stars - a.stars || a.language.localeCompare(b.language));

  let languages = sortedLangs;
  if (sortedLangs.length > 6) {
    const topFive = sortedLangs.slice(0, 5);
    const rest = sortedLangs.slice(5);
    const restCount = rest.reduce((sum, item) => sum + item.count, 0);
    const restStars = rest.reduce((sum, item) => sum + item.stars, 0);
    languages = [
      ...topFive,
      {
        language: 'Other',
        count: restCount,
        stars: restStars,
        percentage: totalVisibleRepos > 0 ? Math.round((restCount / totalVisibleRepos) * 100) : 0,
      },
    ];
  }

  // Normalize rounding drift so displayed percentages sum cleanly to 100% when repos exist
  if (languages.length > 0 && totalVisibleRepos > 0) {
    const sum = languages.reduce((acc, item) => acc + item.percentage, 0);
    const diff = 100 - sum;
    if (diff !== 0) {
      languages[0] = {
        ...languages[0],
        percentage: Math.max(0, languages[0].percentage + diff),
      };
    }
  }

  return {
    totalVisibleRepos,
    totalStars,
    totalForks,
    linkedProjectCount,
    archivedCount,
    latestPushedAt,
    topLanguage: languages[0]?.language ?? null,
    languages,
  };
}

export type ConstellationNodeKind = 'category' | 'technology' | 'project';

export interface ConstellationNode {
  id: string;
  label: string;
  kind: ConstellationNodeKind;
  description: string;
  categoryTitle?: string;
  projectId?: string;
  githubUrl?: string;
  liveUrl?: string;
  technologies?: string[];
  x: number;
  y: number;
  z: number;
  connectedIds: string[];
}

export interface ConstellationEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relation: 'category_skill' | 'skill_project';
}

export interface TechConstellationGraph {
  nodes: ConstellationNode[];
  edges: ConstellationEdge[];
}

function normalizeTechKey(value: string): string {
  return value.trim().toLowerCase().replace(/\.js$/, '').replace(/[^a-z0-9+#]/g, '');
}

export function buildTechConstellationGraph(
  skillCategories: SkillCategory[],
  projects: CmsProject[]
): TechConstellationGraph {
  const nodes: ConstellationNode[] = [];
  const edges: ConstellationEdge[] = [];
  const nodeById = new Map<string, ConstellationNode>();
  const techIdByKey = new Map<string, string>();
  const edgeSet = new Set<string>();

  const addEdge = (
    sourceId: string,
    targetId: string,
    relation: ConstellationEdge['relation']
  ) => {
    const key = sourceId < targetId ? `${sourceId}::${targetId}` : `${targetId}::${sourceId}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ id: `edge_${edges.length + 1}`, sourceId, targetId, relation });

    const s = nodeById.get(sourceId);
    const t = nodeById.get(targetId);
    if (s && !s.connectedIds.includes(targetId)) s.connectedIds.push(targetId);
    if (t && !t.connectedIds.includes(sourceId)) t.connectedIds.push(sourceId);
  };

  const catCount = Math.max(1, skillCategories.length);
  skillCategories.forEach((category, cIdx) => {
    const angle = (cIdx / catCount) * Math.PI * 2;
    const catId = `cat_${normalizeTechKey(category.title) || cIdx}`;
    const catNode: ConstellationNode = {
      id: catId,
      label: category.title,
      kind: 'category',
      description: `${category.skills.length} engineering capabilities in ${category.title}.`,
      categoryTitle: category.title,
      x: Number((Math.cos(angle) * 2.15).toFixed(3)),
      y: Number((Math.sin(angle * 2) * 0.55).toFixed(3)),
      z: Number((Math.sin(angle) * 2.15).toFixed(3)),
      connectedIds: [],
    };
    nodes.push(catNode);
    nodeById.set(catId, catNode);

    const skillLen = Math.max(1, category.skills.length);
    category.skills.forEach((skill, sIdx) => {
      const normKey = normalizeTechKey(skill.name) || `skill_${cIdx}_${sIdx}`;
      let skillId = techIdByKey.get(normKey);
      if (!skillId) {
        skillId = `tech_${normKey}`;
        techIdByKey.set(normKey, skillId);
        const spread = ((sIdx - (skillLen - 1) / 2) / Math.max(1, skillLen)) * 0.9;
        const skillAngle = angle + spread;
        const radius = 3.85 + (sIdx % 2) * 0.45;
        const yOffset = ((sIdx % 3) - 1) * 0.65;
        const techNode: ConstellationNode = {
          id: skillId,
          label: skill.name,
          kind: 'technology',
          description: skill.description,
          categoryTitle: category.title,
          x: Number((Math.cos(skillAngle) * radius).toFixed(3)),
          y: Number(yOffset.toFixed(3)),
          z: Number((Math.sin(skillAngle) * radius).toFixed(3)),
          connectedIds: [],
        };
        nodes.push(techNode);
        nodeById.set(skillId, techNode);
      }
      addEdge(catId, skillId, 'category_skill');
    });
  });

  const publishedProjects = projects.filter((p) => p.status === 'published');
  const projCount = Math.max(1, publishedProjects.length);
  publishedProjects.forEach((project, pIdx) => {
    const angle = (pIdx / projCount) * Math.PI * 2 + 0.35;
    const radius = 5.4;
    const yOffset = pIdx % 2 === 0 ? 1.35 : -1.35;
    const projId = `proj_${project.id}`;
    const projNode: ConstellationNode = {
      id: projId,
      label: project.title,
      kind: 'project',
      description: project.tagline || project.description,
      projectId: project.id,
      githubUrl: project.githubUrl,
      liveUrl: project.liveUrl,
      technologies: project.technologies,
      x: Number((Math.cos(angle) * radius).toFixed(3)),
      y: Number(yOffset.toFixed(3)),
      z: Number((Math.sin(angle) * radius).toFixed(3)),
      connectedIds: [],
    };
    nodes.push(projNode);
    nodeById.set(projId, projNode);

    for (const tech of project.technologies || []) {
      const key = normalizeTechKey(tech);
      if (!key) continue;
      let techId = techIdByKey.get(key);
      if (!techId) {
        techId = `tech_${key}`;
        techIdByKey.set(key, techId);
        const techNode: ConstellationNode = {
          id: techId,
          label: tech,
          kind: 'technology',
          description: `Applied in ${project.title} and related portfolio builds.`,
          categoryTitle: 'Project Stack',
          x: Number((Math.cos(angle) * 3.9).toFixed(3)),
          y: Number((yOffset * 0.45).toFixed(3)),
          z: Number((Math.sin(angle) * 3.9).toFixed(3)),
          connectedIds: [],
        };
        nodes.push(techNode);
        nodeById.set(techId, techNode);
      }
      addEdge(techId, projId, 'skill_project');
    }
  });

  return { nodes, edges };
}

export type AuditSeverity = 'critical' | 'warning' | 'info';

export interface PortfolioAuditFinding {
  id: string;
  severity: AuditSeverity;
  area: string;
  targetTab:
    | 'profile'
    | 'projects'
    | 'skills'
    | 'experience'
    | 'certifications'
    | 'navigation'
    | 'design'
    | 'github';
  title: string;
  detail: string;
  fixHint: string;
}

export interface PortfolioTechnicalAuditReport {
  score: number;
  summary: {
    critical: number;
    warning: number;
    info: number;
  };
  findings: PortfolioAuditFinding[];
}

export function runPortfolioTechnicalAudit(dataset: {
  profile: PortfolioSiteConfig;
  designSettings: CmsDesignSettings;
  projects: CmsProject[];
  skills: CmsSkillItem[];
  experiences: CmsExperience[];
  certifications: CmsCertification[];
  navigation: CmsNavigationConfig;
  githubRepos?: NormalizedGithubRepo[];
}): PortfolioTechnicalAuditReport {
  const findings: PortfolioAuditFinding[] = [];
  const { profile, projects, skills, experiences, certifications, navigation, githubRepos } = dataset;

  if (!profile.name.trim() || !profile.bio.trim()) {
    findings.push({
      id: 'profile_core_missing',
      severity: 'critical',
      area: 'Profile & Bio',
      targetTab: 'profile',
      title: 'Core profile name or bio is empty',
      detail: 'Visitors and recruiters rely on your hero headline and bio for immediate context.',
      fixHint: 'Fill in your name, role, and summary bio under Profile & Media.',
    });
  }

  if (!profile.seoTitle?.trim() || !profile.seoDescription?.trim()) {
    findings.push({
      id: 'profile_seo_missing',
      severity: 'warning',
      area: 'SEO Metadata',
      targetTab: 'profile',
      title: 'Missing SEO title or meta description',
      detail: 'Search engines and social cards need explicit title and description metadata.',
      fixHint: 'Add an SEO title (50–60 chars) and meta description (120–160 chars) in Profile & Media.',
    });
  }

  if (profile.resumeVisible && !profile.resumeUrl?.trim()) {
    findings.push({
      id: 'resume_missing_url',
      severity: 'critical',
      area: 'Resume Pipeline',
      targetTab: 'profile',
      title: 'Resume CTA is enabled without an active resume file or URL',
      detail: 'Recruiters clicking Download Resume may encounter an empty link.',
      fixHint: 'Upload a verified PDF or attach a valid external resume URL in Profile & Media.',
    });
  }

  const publishedProjects = projects.filter((p) => p.status === 'published');
  const draftProjects = projects.filter((p) => p.status === 'draft');

  if (profile.visibleSections.projects && publishedProjects.length === 0) {
    findings.push({
      id: 'projects_empty_visible',
      severity: 'critical',
      area: 'Projects',
      targetTab: 'projects',
      title: 'Projects section is visible but has 0 published projects',
      detail: 'An empty showcase hurts technical credibility.',
      fixHint: 'Publish at least one project or toggle the Projects section visibility off.',
    });
  }

  const seenProjectTitles = new Set<string>();
  for (const project of publishedProjects) {
    const titleKey = project.title.trim().toLowerCase();
    if (seenProjectTitles.has(titleKey)) {
      findings.push({
        id: `dup_project_${project.id}`,
        severity: 'warning',
        area: 'Projects',
        targetTab: 'projects',
        title: `Duplicate published project title: "${project.title}"`,
        detail: 'Multiple live projects share the same title, which can confuse visitors.',
        fixHint: 'Rename or archive the duplicate entry in Projects CMS.',
      });
    }
    seenProjectTitles.add(titleKey);

    if (project.githubUrl && !sanitizeHttpUrl(project.githubUrl)) {
      findings.push({
        id: `bad_github_url_${project.id}`,
        severity: 'critical',
        area: 'Projects',
        targetTab: 'projects',
        title: `Invalid GitHub URL on "${project.title}"`,
        detail: 'The configured GitHub URL failed http/https protocol validation.',
        fixHint: 'Replace with a valid https://github.com/... link.',
      });
    }

    if (project.liveUrl && !sanitizeHttpUrl(project.liveUrl)) {
      findings.push({
        id: `bad_live_url_${project.id}`,
        severity: 'critical',
        area: 'Projects',
        targetTab: 'projects',
        title: `Invalid Live Demo URL on "${project.title}"`,
        detail: 'The configured liveUrl failed http/https protocol validation.',
        fixHint: 'Update or clear the Live URL field.',
      });
    }

    if (!project.seoDescription?.trim()) {
      findings.push({
        id: `proj_seo_${project.id}`,
        severity: 'info',
        area: 'Projects',
        targetTab: 'projects',
        title: `Missing SEO summary on "${project.title}"`,
        detail: 'Adding concise SEO descriptions improves discoverability and recruiter context.',
        fixHint: 'Use "Draft Case Study & Bio with AI" or add an SEO description in Projects.',
      });
    }
  }

  if (draftProjects.length > 0) {
    findings.push({
      id: 'draft_projects_pending',
      severity: 'info',
      area: 'Projects',
      targetTab: 'projects',
      title: `${draftProjects.length} project draft(s) unpublished`,
      detail: `Unpublished drafts: ${draftProjects.map((d) => d.title).slice(0, 3).join(', ')}.`,
      fixHint: 'Review and publish ready drafts or move unneeded ones to Recycle Bin.',
    });
  }

  if (profile.visibleSections.skills && skills.filter((s) => s.status === 'published').length === 0) {
    findings.push({
      id: 'skills_empty_visible',
      severity: 'warning',
      area: 'Skills',
      targetTab: 'skills',
      title: 'Skills section is visible with 0 published skills',
      detail: 'No published skills are available for the interactive constellation or cards.',
      fixHint: 'Publish skills under the Skills tab.',
    });
  }

  if (
    profile.visibleSections.experience &&
    experiences.filter((e) => e.status === 'published').length === 0
  ) {
    findings.push({
      id: 'experience_empty_visible',
      severity: 'warning',
      area: 'Experience',
      targetTab: 'experience',
      title: 'Experience section is visible with 0 published roles',
      detail: 'Consider adding experience items or hiding the Experience section until populated.',
      fixHint: 'Add or publish roles in the Experience tab.',
    });
  }

  if (
    profile.visibleSections.certifications &&
    certifications.filter((c) => c.status === 'published').length === 0
  ) {
    findings.push({
      id: 'certs_empty_visible',
      severity: 'warning',
      area: 'Certifications',
      targetTab: 'certifications',
      title: 'Certifications section is visible with 0 published certificates',
      detail: 'No published certifications will render.',
      fixHint: 'Publish verified certifications or toggle section visibility.',
    });
  }

  const visibleHeaderLinks = navigation.headerLinks.filter((l) => l.visible);
  if (visibleHeaderLinks.length > 7) {
    findings.push({
      id: 'nav_header_crowded',
      severity: 'info',
      area: 'Navigation',
      targetTab: 'navigation',
      title: `Header has ${visibleHeaderLinks.length} visible links`,
      detail: 'More than 7 top-level links can crowd smaller desktop viewports.',
      fixHint: 'Keep primary header navigation focused to 5–7 essential destinations.',
    });
  }

  if (githubRepos && githubRepos.length === 0 && profile.visibleSections.github) {
    findings.push({
      id: 'github_not_synced',
      severity: 'info',
      area: 'GitHub Sync',
      targetTab: 'github',
      title: 'No synced GitHub repositories stored yet',
      detail: 'Running GitHub Sync populates live star counts and repository language analytics.',
      fixHint: 'Open GitHub Sync and click Sync GitHub Now.',
    });
  }

  let critical = 0;
  let warning = 0;
  let info = 0;
  for (const f of findings) {
    if (f.severity === 'critical') critical += 1;
    else if (f.severity === 'warning') warning += 1;
    else info += 1;
  }

  const rawScore = 100 - critical * 18 - warning * 8 - info * 3;
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    summary: { critical, warning, info },
    findings,
  };
}

const VALID_INTENSITIES: readonly AnimationIntensity[] = ['full', 'balanced', 'minimal', 'off'];
const VALID_BACKGROUND_MODES: readonly BackgroundMode[] = [
  'cosmic',
  'aurora',
  'neural',
  'geometry',
  'grid',
  'holographic',
  'crystal',
  'obsidian',
  'particle_universe',
  'minimal',
];
const VALID_THREE_SCENE_PRESETS: readonly ThreeScenePreset[] = [
  'orbital_core',
  'neural_lattice',
  'prism_monolith',
  'nexus_helix',
];
const VALID_CARD_RADIUS = ['sharp', 'medium', 'rounded'] as const;
const VALID_CARD_STYLE = ['glass', 'solid', 'bordered'] as const;
const VALID_FONT_SCALE = ['compact', 'standard', 'comfortable'] as const;
const VALID_DENSITY = ['compact', 'normal', 'spacious'] as const;
const VALID_BUTTON_STYLE = ['rounded', 'square', 'pill'] as const;

export function sanitizeAiDesignPatch(
  rawPatch: Record<string, unknown> | null | undefined,
  current: CmsDesignSettings
): Partial<CmsDesignSettings> {
  if (!rawPatch || typeof rawPatch !== 'object') return {};
  const patch: Partial<CmsDesignSettings> = {};

  if (typeof rawPatch.presetId === 'string' && rawPatch.presetId.trim().length <= 48) {
    patch.presetId = rawPatch.presetId.trim();
  }
  if (typeof rawPatch.primaryColor === 'string') {
    patch.primaryColor = sanitizeHexColor(rawPatch.primaryColor, current.primaryColor);
  }
  if (typeof rawPatch.secondaryColor === 'string') {
    patch.secondaryColor = sanitizeHexColor(rawPatch.secondaryColor, current.secondaryColor);
  }
  if (typeof rawPatch.accentColor === 'string') {
    patch.accentColor = sanitizeHexColor(rawPatch.accentColor, current.accentColor);
  }
  if (rawPatch.defaultTheme === 'dark' || rawPatch.defaultTheme === 'light') {
    patch.defaultTheme = rawPatch.defaultTheme;
  }
  if (
    typeof rawPatch.cardRadius === 'string' &&
    (VALID_CARD_RADIUS as readonly string[]).includes(rawPatch.cardRadius)
  ) {
    patch.cardRadius = rawPatch.cardRadius as CmsDesignSettings['cardRadius'];
  }
  if (
    typeof rawPatch.cardStyle === 'string' &&
    (VALID_CARD_STYLE as readonly string[]).includes(rawPatch.cardStyle)
  ) {
    patch.cardStyle = rawPatch.cardStyle as CmsDesignSettings['cardStyle'];
  }
  if (
    typeof rawPatch.fontFamily === 'string' &&
    (DESIGN_FONT_OPTIONS as readonly string[]).includes(rawPatch.fontFamily)
  ) {
    patch.fontFamily = rawPatch.fontFamily as CmsDesignSettings['fontFamily'];
  }
  if (
    typeof rawPatch.headingFont === 'string' &&
    (DESIGN_HEADING_OPTIONS as readonly string[]).includes(rawPatch.headingFont)
  ) {
    patch.headingFont = rawPatch.headingFont as CmsDesignSettings['headingFont'];
  }
  if (
    typeof rawPatch.fontScale === 'string' &&
    (VALID_FONT_SCALE as readonly string[]).includes(rawPatch.fontScale)
  ) {
    patch.fontScale = rawPatch.fontScale as CmsDesignSettings['fontScale'];
  }
  if (
    typeof rawPatch.spacingDensity === 'string' &&
    (VALID_DENSITY as readonly string[]).includes(rawPatch.spacingDensity)
  ) {
    patch.spacingDensity = rawPatch.spacingDensity as CmsDesignSettings['spacingDensity'];
  }
  if (
    typeof rawPatch.buttonStyle === 'string' &&
    (VALID_BUTTON_STYLE as readonly string[]).includes(rawPatch.buttonStyle)
  ) {
    patch.buttonStyle = rawPatch.buttonStyle as CmsDesignSettings['buttonStyle'];
  }
  if (
    typeof rawPatch.backgroundMode === 'string' &&
    (VALID_BACKGROUND_MODES as readonly string[]).includes(rawPatch.backgroundMode)
  ) {
    patch.backgroundMode = rawPatch.backgroundMode as BackgroundMode;
  }
  if (
    typeof rawPatch.animationIntensity === 'string' &&
    (VALID_INTENSITIES as readonly string[]).includes(rawPatch.animationIntensity)
  ) {
    const intensity = rawPatch.animationIntensity as AnimationIntensity;
    patch.animationIntensity = intensity;
    patch.disableHeavyAnimations = intensity === 'minimal' || intensity === 'off';
    if (intensity === 'off') {
      patch.enableThreeBackground = false;
    }
  } else if (typeof rawPatch.disableHeavyAnimations === 'boolean') {
    patch.disableHeavyAnimations = rawPatch.disableHeavyAnimations;
    patch.animationIntensity = rawPatch.disableHeavyAnimations ? 'minimal' : 'full';
  }
  if (typeof rawPatch.enableThreeBackground === 'boolean') {
    patch.enableThreeBackground = rawPatch.enableThreeBackground;
  }
  if (
    typeof rawPatch.threeScenePreset === 'string' &&
    (VALID_THREE_SCENE_PRESETS as readonly string[]).includes(rawPatch.threeScenePreset)
  ) {
    patch.threeScenePreset = rawPatch.threeScenePreset as ThreeScenePreset;
  }
  if (typeof rawPatch.auroraIntensity === 'number' && Number.isFinite(rawPatch.auroraIntensity)) {
    patch.auroraIntensity = clampDesignPercentage(rawPatch.auroraIntensity, 75);
  }
  if (typeof rawPatch.particleIntensity === 'number' && Number.isFinite(rawPatch.particleIntensity)) {
    patch.particleIntensity = clampDesignPercentage(rawPatch.particleIntensity, 75);
  }
  if (typeof rawPatch.showBackgroundGrid === 'boolean') {
    patch.showBackgroundGrid = rawPatch.showBackgroundGrid;
  }
  if (typeof rawPatch.enableCursorLighting === 'boolean') {
    patch.enableCursorLighting = rawPatch.enableCursorLighting;
  }
  if (typeof rawPatch.enableCardTilt === 'boolean') {
    patch.enableCardTilt = rawPatch.enableCardTilt;
  }
  if (typeof rawPatch.enableScrollEffects === 'boolean') {
    patch.enableScrollEffects = rawPatch.enableScrollEffects;
  }

  return patch;
}

export function interpretDesignPromptToPatch(
  prompt: string,
  current: CmsDesignSettings = DEFAULT_DESIGN_SETTINGS
): { patch: Partial<CmsDesignSettings>; rationale: string; presetId?: string } {
  const text = prompt.toLowerCase();
  const patch: Partial<CmsDesignSettings> = {};
  const notes: string[] = [];

  if (/(holographic|hologram|prism|iridescent|obsidian aurora)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'holographic-space');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Holographic Space prism atmosphere.');
    }
  } else if (/(aurora|northern light|teal|emerald|curtain)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'aurora-studio');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Aurora Studio fluid light atmosphere.');
    }
  } else if (/(neural|constellation|node|synapse|network)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'neural-tech');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Neural Tech constellation mesh palette.');
    }
  } else if (/(midnight|spatial|glassmorphic)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'midnight-glass');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Midnight Glass translucent spatial design.');
    }
  } else if (/(future architecture|wireframe|blueprint)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'future-architecture');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Future Architecture coordinate grid theme.');
    }
  } else if (/(editorial|distraction|reading|matte)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'editorial-minimal');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Editorial Minimal reading layout.');
    }
  } else if (/(cyber|telemetry|neon|cyan|matrix|terminal)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'cyber-telemetry');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Cyber Telemetry palette and bordered surface tokens.');
    }
  } else if (/(obsidian|architect|monochrome|slate|steel|dark minimal)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'obsidian-architect');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Obsidian Architect solid surfaces and muted steel accents.');
    }
  } else if (/(daylight|clean light|paper|light mode|studio|professional)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'daylight-studio');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Switched to Clean Professional light theme.');
    }
  } else if (/(nebula|indigo|futuristic|cosmic|default|reset)/.test(text)) {
    const preset = DESIGN_PRESETS.find((p) => p.id === 'nebula-indigo');
    if (preset) {
      Object.assign(patch, preset.patch);
      notes.push('Applied Cosmic Premium flagship theme.');
    }
  }

  if (/\blight\b/.test(text) && !patch.defaultTheme) {
    patch.defaultTheme = 'light';
    notes.push('Set default theme to light.');
  } else if (/\bdark\b/.test(text) && !patch.defaultTheme) {
    patch.defaultTheme = 'dark';
    notes.push('Set default theme to dark.');
  }

  if (/\bgrid\b/.test(text)) {
    patch.backgroundMode = 'grid';
    notes.push('Set atmospheric background to perspective coordinate grid.');
  } else if (/\bcrystal\b|\bdiamond\b|\bfacet\b/.test(text)) {
    patch.backgroundMode = 'crystal';
    notes.push('Set atmospheric background to Crystal Atmosphere.');
  } else if (/\bstarfield\b|\bparticle universe\b|\bparticles\b/.test(text) && !patch.backgroundMode) {
    patch.backgroundMode = 'particle_universe';
    notes.push('Set atmospheric background to Particle Universe.');
  } else if (/\bgeometry\b|\bgeometric\b/.test(text)) {
    patch.backgroundMode = 'geometry';
    notes.push('Set atmospheric background to orbital geometry.');
  } else if (/\bobsidian\b/.test(text) && !patch.backgroundMode) {
    patch.backgroundMode = 'obsidian';
    notes.push('Applied Obsidian Minimal horizon depth.');
  } else if (/\bminimal\b/.test(text) && !patch.backgroundMode) {
    patch.backgroundMode = 'minimal';
  }

  if (/(helix|torus|knot|nexus helix)/.test(text)) {
    patch.threeScenePreset = 'nexus_helix';
    notes.push('Selected Nexus Helix parametric 3D sculpture.');
  } else if (/(neural lattice|lattice)/.test(text)) {
    patch.threeScenePreset = 'neural_lattice';
    notes.push('Selected Neural Lattice 3D geometry.');
  } else if (/(prism|monolith)/.test(text)) {
    patch.threeScenePreset = 'prism_monolith';
    notes.push('Selected Prism Monolith 3D sculpture.');
  } else if (/(orbital|sphere|core)/.test(text)) {
    patch.threeScenePreset = 'orbital_core';
  }

  if (/(sharp|brutal|crisp edge|square card)/.test(text)) {
    patch.cardRadius = 'sharp';
    patch.buttonStyle = 'square';
    notes.push('Tightened corner radii to sharp/square.');
  } else if (/\bpill\b/.test(text)) {
    patch.buttonStyle = 'pill';
    notes.push('Set button geometry to pill.');
  } else if (/\bglass\b/.test(text)) {
    patch.cardStyle = 'glass';
    notes.push('Selected frosted glass card surfaces.');
  } else if (/\bsolid\b/.test(text)) {
    patch.cardStyle = 'solid';
    notes.push('Selected solid high-contrast card surfaces.');
  }

  if (/\bcompact\b|\bdense\b/.test(text)) {
    patch.spacingDensity = 'compact';
    notes.push('Switched vertical density to compact.');
  } else if (/\bspacious\b|\bairy\b|\bwide\b/.test(text)) {
    patch.spacingDensity = 'spacious';
    notes.push('Increased vertical spacing to spacious.');
  }

  if (/(no animation|disable animation|motion off|static)/.test(text)) {
    patch.animationIntensity = 'off';
    patch.disableHeavyAnimations = true;
    patch.enableThreeBackground = false;
    notes.push('Disabled motion effects and 3D canvas for static mode.');
  } else if (/(minimal motion|reduce motion|subtle motion|calm)/.test(text)) {
    patch.animationIntensity = 'minimal';
    patch.disableHeavyAnimations = true;
    notes.push('Dialed animation intensity down to minimal.');
  } else if (/(balanced motion|moderate motion)/.test(text)) {
    patch.animationIntensity = 'balanced';
    patch.disableHeavyAnimations = false;
    notes.push('Set animation intensity to balanced.');
  } else if (/(full motion|immersive|max motion)/.test(text)) {
    patch.animationIntensity = 'full';
    patch.disableHeavyAnimations = false;
    patch.enableThreeBackground = true;
    notes.push('Enabled full immersive motion and 3D scene.');
  }

  if (text.includes('inter')) patch.fontFamily = 'Inter';
  if (text.includes('dm sans')) patch.fontFamily = 'DM Sans';
  if (text.includes('poppins')) patch.fontFamily = 'Poppins';
  if (text.includes('space grotesk')) patch.headingFont = 'Space Grotesk';

  const sanitized = sanitizeAiDesignPatch(patch as Record<string, unknown>, current);
  if (Object.keys(sanitized).length === 0) {
    sanitized.animationIntensity = 'balanced';
    sanitized.cardStyle = 'bordered';
    notes.push('Refined surface hierarchy with balanced motion and bordered cards.');
  }

  return {
    patch: sanitized,
    rationale: notes.join(' '),
    presetId: sanitized.presetId,
  };
}

export type ProjectSortOption = 'featured' | 'title' | 'stack_depth';

export function sortAndFilterProjects(
  projects: CmsProject[],
  options: {
    category: string;
    query: string;
    sortBy: ProjectSortOption;
  }
): CmsProject[] {
  const normalizedCategory = options.category.trim();
  const terms = options.query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const filtered = projects.filter((p) => {
    const matchesCategory =
      !normalizedCategory ||
      normalizedCategory === 'All' ||
      p.category === normalizedCategory ||
      (p.projectTypes as readonly string[] | undefined)?.includes(normalizedCategory);
    if (!matchesCategory) return false;

    if (terms.length === 0) return true;
    const haystack = [
      p.title,
      p.tagline,
      p.description,
      p.category,
      p.timeline,
      ...(p.technologies || []),
      ...(p.features || []),
      ...(p.highlights || []),
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });

  if (options.sortBy === 'title') {
    return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  }
  if (options.sortBy === 'stack_depth') {
    return [...filtered].sort(
      (a, b) =>
        (b.technologies?.length || 0) - (a.technologies?.length || 0) ||
        a.displayOrder - b.displayOrder
    );
  }
  return [...filtered].sort(
    (a, b) => Number(b.featured) - Number(a.featured) || a.displayOrder - b.displayOrder
  );
}

export interface PortfolioSearchResult {
  id: string;
  kind: 'project' | 'skill' | 'experience' | 'certification';
  title: string;
  subtitle: string;
  sectionHref: string;
  projectId?: string;
  score: number;
}

export function searchPortfolioQuery(
  rawQuery: string,
  data: {
    projects: CmsProject[];
    skills: CmsSkillItem[];
    experiences: CmsExperience[];
    certifications: CmsCertification[];
  }
): PortfolioSearchResult[] {
  const clean = rawQuery.trim().toLowerCase();
  if (!clean) return [];

  const tokens = clean.split(/\s+/).filter((t) => t.length >= 2);
  const effectiveTokens = tokens.length > 0 ? tokens : [clean];

  const scoreText = (primary: string, secondary: string): number => {
    const pLower = primary.toLowerCase();
    const sLower = secondary.toLowerCase();
    let score = 0;
    if (pLower.includes(clean)) score += 12;
    if (sLower.includes(clean)) score += 5;
    for (const tok of effectiveTokens) {
      if (pLower.includes(tok)) score += 5;
      if (sLower.includes(tok)) score += 2;
    }
    return score;
  };

  const results: PortfolioSearchResult[] = [];

  for (const project of data.projects) {
    const secondary = [
      project.tagline,
      project.category,
      project.description,
      ...(project.technologies || []),
    ].join(' ');
    const score = scoreText(project.title, secondary);
    if (score > 0) {
      results.push({
        id: `search_proj_${project.id}`,
        kind: 'project',
        title: project.title,
        subtitle: `${project.category} · ${project.technologies.slice(0, 3).join(', ')}`,
        sectionHref: '#projects',
        projectId: project.id,
        score,
      });
    }
  }

  for (const exp of data.experiences) {
    const secondary = [exp.organization, exp.description, ...(exp.technologies || [])].join(' ');
    const score = scoreText(`${exp.role} ${exp.organization}`, secondary);
    if (score > 0) {
      results.push({
        id: `search_exp_${exp.id}`,
        kind: 'experience',
        title: `${exp.role} — ${exp.organization}`,
        subtitle: `${exp.period} · ${exp.type}`,
        sectionHref: '#experience',
        score,
      });
    }
  }

  for (const skill of data.skills) {
    const score = scoreText(skill.name, `${skill.categoryTitle} ${skill.description}`);
    if (score > 0) {
      results.push({
        id: `search_skill_${skill.id}`,
        kind: 'skill',
        title: skill.name,
        subtitle: skill.categoryTitle,
        sectionHref: '#skills',
        score,
      });
    }
  }

  for (const cert of data.certifications) {
    const secondary = [cert.issuer, cert.description, ...(cert.skillsGained || [])].join(' ');
    const score = scoreText(cert.title, secondary);
    if (score > 0) {
      results.push({
        id: `search_cert_${cert.id}`,
        kind: 'certification',
        title: cert.title,
        subtitle: `${cert.issuer} · ${cert.date}`,
        sectionHref: '#certificates',
        score,
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 12);
}

export interface ProjectComparisonField {
  label: string;
  values: string[];
}

export function buildProjectComparisonRows(
  selectedProjects: CmsProject[],
  architectures: ProjectArchitecture[]
): ProjectComparisonField[] {
  const archById = new Map(architectures.map((a) => [a.projectId, a]));

  return [
    {
      label: 'Category',
      values: selectedProjects.map((p) => p.category),
    },
    {
      label: 'Timeline',
      values: selectedProjects.map((p) => p.timeline || p.dateCompleted || 'Documented'),
    },
    {
      label: 'Architecture Pattern',
      values: selectedProjects.map(
        (p) => archById.get(p.id)?.architecturePattern || 'Modular Application Stack'
      ),
    },
    {
      label: 'Storage Engine',
      values: selectedProjects.map(
        (p) => archById.get(p.id)?.databaseEngine || 'Application Persistence Layer'
      ),
    },
    {
      label: 'Primary Focus',
      values: selectedProjects.map(
        (p) => (p.primaryTechnologies && p.primaryTechnologies.join(' · ')) || p.technologies.slice(0, 3).join(' · ')
      ),
    },
    {
      label: 'Full Stack Count',
      values: selectedProjects.map(
        (p) => `${p.technologies.length} verified technologies (${p.technologies.slice(0, 5).join(', ')})`
      ),
    },
    {
      label: 'Core Capabilities',
      values: selectedProjects.map(
        (p) => (p.features || []).slice(0, 2).join(' • ') || p.tagline
      ),
    },
    {
      label: 'Engineering Role',
      values: selectedProjects.map(
        (p) => p.myContribution || p.caseStudy?.role || 'End-to-End Implementation'
      ),
    },
  ];
}

export interface RelatedProjectMatch<T extends Project = Project> {
  project: T;
  sharedTechnologies: string[];
  score: number;
}

export function findRelatedProjects<T extends Project>(
  target: T | null | undefined,
  allProjects: readonly T[],
  limit = 3
): RelatedProjectMatch<T>[] {
  if (!target || !Array.isArray(allProjects) || allProjects.length === 0 || limit <= 0) {
    return [];
  }

  const targetTechs = new Map<string, string>();
  for (const tech of target.technologies || []) {
    const clean = tech.trim();
    if (clean) targetTechs.set(clean.toLowerCase(), clean);
  }

  const matches: RelatedProjectMatch<T>[] = [];
  for (const candidate of allProjects) {
    if (candidate.id === target.id) continue;
    const status = (candidate as { status?: string }).status;
    if (status && status !== 'published') continue;

    const sharedTechnologies: string[] = [];
    for (const tech of candidate.technologies || []) {
      const clean = tech.trim();
      if (clean && targetTechs.has(clean.toLowerCase()) && !sharedTechnologies.includes(clean)) {
        sharedTechnologies.push(clean);
      }
    }

    let score = sharedTechnologies.length * 3;
    if (candidate.category && candidate.category === target.category) {
      score += 2;
    }
    if ((candidate as { featured?: boolean }).featured) {
      score += 0.5;
    }

    if (score > 0) {
      matches.push({ project: candidate, sharedTechnologies, score });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score || a.project.title.localeCompare(b.project.title))
    .slice(0, limit);
}

export type RecruiterRoleLens = 'fullstack' | 'ai' | 'frontend';

export interface RecruiterRoleLensConfig {
  id: RecruiterRoleLens;
  label: string;
  shortLabel: string;
  pitchHeadline: string;
  keywords: string[];
  preferredCategories: string[];
  preferredSkillCategories: string[];
}

export const RECRUITER_ROLE_LENSES: Record<RecruiterRoleLens, RecruiterRoleLensConfig> = {
  fullstack: {
    id: 'fullstack',
    label: 'Full Stack SWE',
    shortLabel: 'Full Stack',
    pitchHeadline: 'End-to-end TypeScript, React, Node.js, and database systems shipped with live deployments.',
    keywords: ['node', 'express', 'mongodb', 'sqlite', 'sql', 'rest', 'api', 'firebase', 'rbac', 'multi-vendor', 'gst', 'razorpay', 'typescript', 'full stack'],
    preferredCategories: ['Full Stack', 'E-commerce', 'Team Project', 'AI & Web'],
    preferredSkillCategories: ['Frontend', 'Backend', 'Database', 'Tools', 'Languages'],
  },
  ai: {
    id: 'ai',
    label: 'AI & Applied ML',
    shortLabel: 'AI / ML',
    pitchHeadline: 'Applied AI platforms combining grounded decision support, intelligent workflows, and full-stack product delivery.',
    keywords: ['ai', 'gemini', 'ml', 'grounded', 'intelligent', 'analytics', 'risk', 'recall', 'concierge', 'quiz', 'adaptive', 'nlp', 'roadmap'],
    preferredCategories: ['AI & Web'],
    preferredSkillCategories: ['AI', 'Programming', 'Backend', 'Frontend', 'Database', 'Tools'],
  },
  frontend: {
    id: 'frontend',
    label: 'Frontend / UI',
    shortLabel: 'Frontend',
    pitchHeadline: 'Responsive React & TypeScript interfaces with interactive 3D visualizations, accessibility, and clean product architecture.',
    keywords: ['react', 'typescript', 'tailwind', 'three.js', '3d', 'ui', 'html5', 'css3', 'recharts', 'dashboard', 'visualization', 'responsive', 'arena', 'spa'],
    preferredCategories: ['AI & Web', 'E-commerce', 'Full Stack'],
    preferredSkillCategories: ['Frontend', 'Languages', 'Tools', 'Backend'],
  },
};

export function parseRecruiterLensParam(raw?: string | null): RecruiterRoleLens | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'fullstack' || normalized === 'swe' || normalized === 'full-stack') {
    return 'fullstack';
  }
  if (normalized === 'ai' || normalized === 'ml' || normalized === 'ai-ml') {
    return 'ai';
  }
  if (normalized === 'frontend' || normalized === 'ui' || normalized === 'fe') {
    return 'frontend';
  }
  return null;
}

export interface RankedRecruiterProject<T extends PortfolioLiveData['projects'][number]> {
  project: T;
  score: number;
  matchTag: string;
}

export function rankProjectsForRoleLens<T extends PortfolioLiveData['projects'][number]>(
  projects: readonly T[],
  lens: RecruiterRoleLens,
  limit = 4
): RankedRecruiterProject<T>[] {
  const cfg = RECRUITER_ROLE_LENSES[lens];
  const published = projects.filter((p) => !p.status || p.status === 'published');

  const ranked = published.map((project) => {
    const haystack = [
      project.title,
      project.tagline,
      project.description,
      project.category,
      ...project.technologies,
      ...(project.highlights || []),
    ]
      .join(' ')
      .toLowerCase();

    const matchedKeywords: string[] = [];
    for (const kw of cfg.keywords) {
      if (haystack.includes(kw)) {
        matchedKeywords.push(kw);
      }
    }

    let score = matchedKeywords.length * 2;
    if (cfg.preferredCategories.includes(project.category)) {
      score += 3;
    }
    if (project.liveUrl) {
      score += 2.5;
    }
    if (project.featured) {
      score += 1;
    }

    let matchTag = project.category;
    if (project.liveUrl && matchedKeywords.length >= 2) {
      matchTag = `Live · ${cfg.shortLabel} match`;
    } else if (project.liveUrl) {
      matchTag = 'Live Demo';
    } else if (matchedKeywords.length >= 2) {
      matchTag = `${cfg.shortLabel} match`;
    }

    return { project, score, matchTag };
  });

  return ranked
    .sort((a, b) => b.score - a.score || a.project.title.localeCompare(b.project.title))
    .slice(0, limit);
}

export function buildRecruiterExecutiveSummary(
  portfolio: Pick<
    PortfolioLiveData,
    'profile' | 'projects' | 'experiences' | 'education' | 'skillCategories' | 'certifications'
  >
): string {
  return buildRoleTailoredSummary(portfolio, 'fullstack');
}

export function buildRoleTailoredSummary(
  portfolio: Pick<
    PortfolioLiveData,
    'profile' | 'projects' | 'experiences' | 'education' | 'skillCategories' | 'certifications'
  >,
  lens: RecruiterRoleLens,
  shareUrl?: string
): string {
  const { profile, projects, experiences, education, skillCategories, certifications } = portfolio;
  const cfg = RECRUITER_ROLE_LENSES[lens];
  const primaryEdu = education[0];
  const topRoles = experiences
    .slice(0, 4)
    .map((exp) => `- ${exp.role} @ ${exp.organization} (${exp.period})`)
    .join('\n');
  const topProjects = rankProjectsForRoleLens(projects, lens, 4)
    .map(({ project }) => {
      const livePart = project.liveUrl ? ` | Live: ${project.liveUrl}` : '';
      return `- ${project.title}: ${project.tagline} [${project.technologies.slice(0, 4).join(', ')}]${livePart}`;
    })
    .join('\n');

  const orderedCategories = [...skillCategories].sort((a, b) => {
    const aIdx = cfg.preferredSkillCategories.findIndex((k) =>
      a.title.toLowerCase().includes(k.toLowerCase())
    );
    const bIdx = cfg.preferredSkillCategories.findIndex((k) =>
      b.title.toLowerCase().includes(k.toLowerCase())
    );
    const aRank = aIdx === -1 ? 99 : aIdx;
    const bRank = bIdx === -1 ? 99 : bIdx;
    return aRank - bRank;
  });

  const skillSummary = orderedCategories
    .slice(0, 5)
    .map((cat) => `${cat.title}: ${cat.skills.slice(0, 6).map((s) => s.name).join(', ')}`)
    .join('\n');

  return [
    `${profile.name} — ${profile.role}`,
    `Role Focus: ${cfg.label}`,
    cfg.pitchHeadline,
    `Location: ${profile.location}`,
    primaryEdu ? `Education: ${primaryEdu.degree} · ${primaryEdu.institution} (${primaryEdu.period})` : '',
    `Certifications: ${certifications.length} verified`,
    shareUrl ? `Shareable Dossier: ${shareUrl}` : '',
    '',
    'CORE TECHNICAL STACK:',
    skillSummary,
    '',
    'VERIFIED EXPERIENCE:',
    topRoles,
    '',
    'FEATURED DELIVERABLES:',
    topProjects,
    '',
    `GitHub: ${profile.github}`,
    `LinkedIn: ${profile.linkedin}`,
    `Email: ${profile.email}`,
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface DesignRevisionEntry {
  id: string;
  label: string;
  createdAt: string;
  createdBy: string;
  settings: CmsDesignSettings;
}

export function extractDesignRevisions(
  snapshots: readonly CmsSnapshot[],
  fallbackDesign: CmsDesignSettings = DEFAULT_DESIGN_SETTINGS
): DesignRevisionEntry[] {
  if (!Array.isArray(snapshots)) return [];
  const revisions: DesignRevisionEntry[] = [];

  for (const snap of snapshots) {
    const data = snap.snapshotData;
    if (!data || typeof data !== 'object' || data.kind !== 'design_revision') continue;
    const rawSettings = data.designSettings as Record<string, unknown> | undefined;
    if (!rawSettings || typeof rawSettings !== 'object') continue;
    const sanitized = sanitizeAiDesignPatch(rawSettings, fallbackDesign);
    const merged: CmsDesignSettings = {
      ...fallbackDesign,
      ...sanitized,
    };
    revisions.push({
      id: snap.id,
      label: snap.label,
      createdAt: snap.createdAt,
      createdBy: snap.createdBy,
      settings: merged,
    });
  }

  return revisions.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}
