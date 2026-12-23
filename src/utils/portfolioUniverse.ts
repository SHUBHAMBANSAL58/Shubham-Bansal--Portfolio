import type { PortfolioLiveData } from '../types/cms';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';

export type PresentationSlideKind =
  | 'hero'
  | 'profile'
  | 'project'
  | 'architecture'
  | 'journey'
  | 'skills_certs'
  | 'contact';

export interface PresentationSlide {
  id: string;
  kind: PresentationSlideKind;
  eyebrow: string;
  title: string;
  subtitle: string;
  summary: string;
  highlights: string[];
  tags: string[];
  stats?: { label: string; value: string }[];
  targetHref: string;
  projectId?: string;
  imageUrl?: string;
}

export function buildPresentationSlides(portfolio: PortfolioLiveData): PresentationSlide[] {
  const { profile, projects, skillCategories, experiences, certifications, milestones } = portfolio;
  const slides: PresentationSlide[] = [];

  // 1. Hero / Identity Intro
  slides.push({
    id: 'slide-hero',
    kind: 'hero',
    eyebrow: profile.tagline || 'Portfolio Universe Presentation',
    title: profile.name,
    subtitle: `${profile.role} · ${profile.location}`,
    summary: profile.bio,
    highlights: profile.aboutHighlights.slice(0, 4),
    tags: profile.heroFocusStack && profile.heroFocusStack.length > 0
      ? profile.heroFocusStack
      : ['React.js', 'TypeScript', 'Node.js', 'AI Integration'],
    stats: profile.stats.slice(0, 4),
    targetHref: '#home',
    imageUrl: profile.heroImage,
  });

  // 2. Engineering Profile & Experience Overview
  const activeExperiences = experiences.filter((e) => e.status === 'published');
  if (profile.aboutDetailed.length > 0 || activeExperiences.length > 0) {
    slides.push({
      id: 'slide-profile',
      kind: 'profile',
      eyebrow: 'Engineering Profile & Internships',
      title: 'Background & Applied Experience',
      summary: profile.aboutDetailed[0] || profile.bio,
      subtitle: activeExperiences.length > 0
        ? `${activeExperiences.length} verified roles across web development & cloud programs`
        : 'Full-Stack & AI Systems Focus',
      highlights: [
        ...activeExperiences.slice(0, 4).map(
          (e) => `${e.role} @ ${e.organization} (${e.period})`
        ),
        ...(activeExperiences.length === 0 ? profile.aboutHighlights.slice(0, 3) : []),
      ],
      tags: Array.from(
        new Set(activeExperiences.flatMap((e) => e.technologies || []).slice(0, 8))
      ),
      targetHref: '#experience',
    });
  }

  // 3..N Published Featured Projects
  const publishedProjects = projects
    .filter((p) => p.status === 'published')
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.displayOrder - b.displayOrder);

  for (const proj of publishedProjects.slice(0, 6)) {
    slides.push({
      id: `slide-proj-${proj.id}`,
      kind: 'project',
      eyebrow: `${proj.category} · ${proj.featured ? 'Featured Build' : 'Project Showcase'}`,
      title: proj.title,
      subtitle: proj.tagline,
      summary: proj.solution || proj.description,
      highlights: proj.features.slice(0, 4),
      tags: proj.technologies.slice(0, 7),
      targetHref: '#projects',
      projectId: proj.id,
      imageUrl: proj.image,
    });
  }

  // Architecture Overview
  if (PROJECT_ARCHITECTURES.length > 0) {
    slides.push({
      id: 'slide-architecture',
      kind: 'architecture',
      eyebrow: 'System Design Blueprints',
      title: '4-Tier Engineering Architecture',
      subtitle: `${PROJECT_ARCHITECTURES.length} documented production blueprints`,
      summary:
        'Each flagship build separates presentation UI, API routing & validation, domain services, and durable database persistence with clear failure boundaries.',
      highlights: PROJECT_ARCHITECTURES.slice(0, 4).map(
        (arch) => `${arch.projectTitle}: ${arch.architecturePattern} (${arch.databaseEngine})`
      ),
      tags: Array.from(
        new Set(PROJECT_ARCHITECTURES.map((a) => a.databaseEngine))
      ),
      targetHref: '#projects',
      projectId: PROJECT_ARCHITECTURES[0].projectId,
    });
  }

  // Developer Journey Timeline
  if (milestones.length > 0) {
    slides.push({
      id: 'slide-journey',
      kind: 'journey',
      eyebrow: 'Growth Trajectory',
      title: 'Developer Journey Timeline',
      subtitle: `${milestones.length} key engineering milestones`,
      summary:
        'Iterative progression from core computer science foundations to full-stack web engineering, AI workflows, and real-world internships.',
      highlights: milestones.slice(0, 5).map(
        (m) => `${m.year} — ${m.title} (${m.organization || m.category})`
      ),
      tags: Array.from(
        new Set(milestones.flatMap((m) => [m.category, ...(m.badges || [])]).filter(Boolean))
      ).slice(0, 6),
      targetHref: '#journey',
    });
  }

  // Core Skills & Verified Certifications
  const publishedCerts = certifications.filter((c) => c.status === 'published');
  if (skillCategories.length > 0 || publishedCerts.length > 0) {
    slides.push({
      id: 'slide-skills-certs',
      kind: 'skills_certs',
      eyebrow: 'Capabilities & Credentials',
      title: 'Technical Stack & Certifications',
      subtitle: `${skillCategories.length} skill domains · ${publishedCerts.length} verified credentials`,
      summary:
        'Grounded proficiency across frontend React/TypeScript interfaces, Express/Node APIs, relational/NoSQL databases, and generative AI integrations.',
      highlights: [
        ...skillCategories.slice(0, 3).map(
          (cat) => `${cat.title}: ${cat.skills.slice(0, 4).map((s) => s.name).join(', ')}`
        ),
        ...publishedCerts.slice(0, 3).map((c) => `Credential: ${c.title} — ${c.issuer}`),
      ],
      tags: skillCategories.flatMap((c) => c.skills.map((s) => s.name)).slice(0, 10),
      targetHref: '#skills',
    });
  }

  // Contact / Next Step
  slides.push({
    id: 'slide-contact',
    kind: 'contact',
    eyebrow: 'Direct Collaboration',
    title: `Connect with ${profile.name}`,
    subtitle: profile.contactAvailabilityNote || 'Open to Full Stack & Software Engineering Opportunities',
    summary:
      profile.contactIntro ||
      'Reach out directly for full-time engineering roles, internships, or technical collaborations.',
    highlights: [
      `Email: ${profile.email}`,
      `GitHub: ${profile.github}`,
      `LinkedIn: ${profile.linkedin}`,
    ],
    tags: ['Full Stack Development', 'AI Integration', 'TypeScript', 'React'],
    targetHref: '#contact',
  });

  return slides;
}

export type KnowledgeMapCategory =
  | 'section'
  | 'project'
  | 'technology'
  | 'certification'
  | 'experience';

export interface KnowledgeMapNode {
  id: string;
  category: KnowledgeMapCategory;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  targetHref: string;
  projectId?: string;
  weight: number;
}

export interface KnowledgeMapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface PortfolioKnowledgeMap {
  nodes: KnowledgeMapNode[];
  edges: KnowledgeMapEdge[];
}

function distributeRow(
  count: number,
  xStart: number,
  xEnd: number,
  index: number
): number {
  if (count <= 1) return (xStart + xEnd) / 2;
  return Math.round(xStart + ((xEnd - xStart) * index) / (count - 1));
}

export function buildPortfolioKnowledgeMap(portfolio: PortfolioLiveData): PortfolioKnowledgeMap {
  const nodes: KnowledgeMapNode[] = [];
  const edges: KnowledgeMapEdge[] = [];
  const nodeIds = new Set<string>();
  const edgeKeys = new Set<string>();

  const addNode = (node: KnowledgeMapNode) => {
    if (nodeIds.has(node.id)) return;
    nodeIds.add(node.id);
    nodes.push(node);
  };

  const addEdge = (source: string, target: string, label?: string) => {
    if (!nodeIds.has(source) || !nodeIds.has(target) || source === target) return;
    const key = `${source}->${target}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ id: `edge-${edges.length}`, source, target, label });
  };

  // Row 1 (y = 85): Core Sections
  const sections: Array<{ id: string; label: string; subtitle: string; href: string }> = [
    { id: 'sec-about', label: 'Profile & About', subtitle: portfolio.profile.role, href: '#about' },
    { id: 'sec-skills', label: 'Technical Skills', subtitle: `${portfolio.skillCategories.length} Domains`, href: '#skills' },
    { id: 'sec-projects', label: 'Projects Showcase', subtitle: 'Production Builds', href: '#projects' },
    { id: 'sec-experience', label: 'Experience', subtitle: 'Internships & Roles', href: '#experience' },
    { id: 'sec-certs', label: 'Certifications', subtitle: 'Verified Credentials', href: '#certificates' },
  ];
  sections.forEach((sec, idx) => {
    addNode({
      id: sec.id,
      category: 'section',
      label: sec.label,
      subtitle: sec.subtitle,
      x: distributeRow(sections.length, 130, 870, idx),
      y: 78,
      targetHref: sec.href,
      weight: 3,
    });
  });

  // Row 2 (y = 220): Published Projects (max 6)
  const publishedProjects = portfolio.projects
    .filter((p) => p.status === 'published')
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.displayOrder - b.displayOrder)
    .slice(0, 6);

  publishedProjects.forEach((proj, idx) => {
    const pid = `proj-${proj.id}`;
    addNode({
      id: pid,
      category: 'project',
      label: proj.title,
      subtitle: proj.category,
      x: distributeRow(publishedProjects.length, 130, 870, idx),
      y: 218,
      targetHref: '#projects',
      projectId: proj.id,
      weight: proj.featured ? 4 : 3,
    });
    addEdge('sec-projects', pid, 'showcases');
  });

  // Row 3 (y = 370): Top Technologies linked to Projects & Skills (max 10)
  const techCounts = new Map<string, number>();
  for (const proj of publishedProjects) {
    for (const tech of proj.technologies) {
      const clean = tech.trim();
      if (!clean) continue;
      techCounts.set(clean, (techCounts.get(clean) || 0) + 1);
    }
  }
  const topTechs = Array.from(techCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  topTechs.forEach((tech, idx) => {
    const tid = `tech-${tech.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    addNode({
      id: tid,
      category: 'technology',
      label: tech.name,
      subtitle: `${tech.count} project${tech.count > 1 ? 's' : ''}`,
      x: distributeRow(topTechs.length, 90, 910, idx),
      y: 368,
      targetHref: '#skills',
      weight: 2 + Math.min(2, tech.count),
    });
    addEdge('sec-skills', tid, 'includes');

    for (const proj of publishedProjects) {
      if (proj.technologies.some((t) => t.trim().toLowerCase() === tech.name.toLowerCase())) {
        addEdge(`proj-${proj.id}`, tid, 'built with');
      }
    }
  });

  // Row 4 (y = 515): Experience (Left half) & Certifications (Right half)
  const publishedExps = portfolio.experiences
    .filter((e) => e.status === 'published')
    .slice(0, 4);
  publishedExps.forEach((exp, idx) => {
    const eid = `exp-${exp.id}`;
    addNode({
      id: eid,
      category: 'experience',
      label: exp.organization,
      subtitle: exp.role,
      x: distributeRow(publishedExps.length, 95, 455, idx),
      y: 518,
      targetHref: '#experience',
      weight: 2,
    });
    addEdge('sec-experience', eid, 'role');
    addEdge('sec-about', eid, 'milestone');
  });

  const publishedCerts = portfolio.certifications
    .filter((c) => c.status === 'published')
    .slice(0, 4);
  publishedCerts.forEach((cert, idx) => {
    const cid = `cert-${cert.id}`;
    addNode({
      id: cid,
      category: 'certification',
      label: cert.title.length > 26 ? `${cert.title.slice(0, 24)}…` : cert.title,
      subtitle: cert.issuer,
      x: distributeRow(publishedCerts.length, 545, 905, idx),
      y: 518,
      targetHref: '#certificates',
      weight: 2,
    });
    addEdge('sec-certs', cid, 'issued by');
  });

  return { nodes, edges };
}

export function filterPortfolioKnowledgeMap(
  map: PortfolioKnowledgeMap,
  options: { category: KnowledgeMapCategory | 'all'; query: string }
): PortfolioKnowledgeMap {
  const q = options.query.trim().toLowerCase();
  const keptNodes = map.nodes.filter((node) => {
    if (options.category !== 'all' && node.category !== options.category) {
      return false;
    }
    if (q) {
      const text = `${node.label} ${node.subtitle} ${node.category}`.toLowerCase();
      return text.includes(q);
    }
    return true;
  });

  const keptIds = new Set(keptNodes.map((n) => n.id));
  const keptEdges = map.edges.filter((e) => keptIds.has(e.source) && keptIds.has(e.target));
  return { nodes: keptNodes, edges: keptEdges };
}
