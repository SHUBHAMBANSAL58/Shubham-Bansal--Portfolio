import type { CmsProject } from '../types/cms';

export interface GalaxyNode {
  id: string;
  title: string;
  category: string;
  tagline: string;
  x: number;
  y: number;
  orbitRadius: number;
  nodeRadius: number;
  technologies: string[];
  sharedCount: number;
}

export interface GalaxyEdge {
  id: string;
  sourceId: string;
  targetId: string;
  sharedTechs: string[];
  weight: number;
}

export interface ProjectGalaxyGraph {
  centerX: number;
  centerY: number;
  orbits: number[];
  nodes: GalaxyNode[];
  edges: GalaxyEdge[];
  uniqueTechCount: number;
}

export function normalizeTechToken(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'react.js' || cleaned === 'reactjs') return 'react';
  if (cleaned === 'node.js' || cleaned === 'nodejs') return 'node.js';
  if (cleaned === 'express.js' || cleaned === 'expressjs') return 'express.js';
  if (cleaned === 'tailwind' || cleaned === 'tailwindcss') return 'tailwind css';
  if (cleaned === 'sqlite3') return 'sqlite';
  return cleaned;
}

export function buildProjectGalaxyGraph(
  projects: readonly CmsProject[],
  centerX = 360,
  centerY = 250
): ProjectGalaxyGraph {
  if (!projects.length) {
    return {
      centerX,
      centerY,
      orbits: [120, 200],
      nodes: [],
      edges: [],
      uniqueTechCount: 0,
    };
  }

  const uniqueTechs = new Set<string>();
  const normalizedByProject = projects.map((project) => {
    const map = new Map<string, string>();
    for (const tech of project.technologies || []) {
      const key = normalizeTechToken(tech);
      if (!key) continue;
      uniqueTechs.add(key);
      if (!map.has(key)) {
        map.set(key, tech.trim());
      }
    }
    return map;
  });

  const edges: GalaxyEdge[] = [];
  const sharedDegree = new Map<string, number>();

  for (let i = 0; i < projects.length; i++) {
    for (let j = i + 1; j < projects.length; j++) {
      const sharedTechs: string[] = [];
      for (const [key, displayLabel] of normalizedByProject[i].entries()) {
        if (normalizedByProject[j].has(key)) {
          sharedTechs.push(displayLabel);
        }
      }
      if (sharedTechs.length > 0) {
        const sourceId = projects[i].id;
        const targetId = projects[j].id;
        edges.push({
          id: `${sourceId}__${targetId}`,
          sourceId,
          targetId,
          sharedTechs,
          weight: sharedTechs.length,
        });
        sharedDegree.set(sourceId, (sharedDegree.get(sourceId) || 0) + 1);
        sharedDegree.set(targetId, (sharedDegree.get(targetId) || 0) + 1);
      }
    }
  }

  const innerOrbit = 122;
  const outerOrbit = projects.length > 4 ? 198 : 168;
  const useTwoOrbits = projects.length > 5;
  const orbits = useTwoOrbits ? [innerOrbit, outerOrbit] : [148];

  const nodes: GalaxyNode[] = projects.map((project, idx) => {
    const isInner = !useTwoOrbits || idx < Math.ceil(projects.length / 2);
    const ringItems = useTwoOrbits
      ? isInner
        ? Math.ceil(projects.length / 2)
        : Math.floor(projects.length / 2)
      : projects.length;
    const ringIndex = useTwoOrbits
      ? isInner
        ? idx
        : idx - Math.ceil(projects.length / 2)
      : idx;
    const orbitRadius = useTwoOrbits ? (isInner ? innerOrbit : outerOrbit) : 148;
    const angleOffset = isInner ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / Math.max(ringItems, 1);
    const angle = angleOffset + (ringIndex / Math.max(ringItems, 1)) * Math.PI * 2;
    const sharedCount = sharedDegree.get(project.id) || 0;
    const nodeRadius = Math.min(28, 17 + Math.min(project.technologies.length, 8));

    return {
      id: project.id,
      title: project.title,
      category: project.category,
      tagline: project.tagline,
      x: Math.round((centerX + Math.cos(angle) * orbitRadius * 1.18) * 10) / 10,
      y: Math.round((centerY + Math.sin(angle) * orbitRadius * 0.9) * 10) / 10,
      orbitRadius,
      nodeRadius,
      technologies: project.technologies,
      sharedCount,
    };
  });

  return {
    centerX,
    centerY,
    orbits,
    nodes,
    edges,
    uniqueTechCount: uniqueTechs.size,
  };
}
