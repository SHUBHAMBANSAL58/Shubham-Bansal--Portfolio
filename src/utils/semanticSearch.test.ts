import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractSemanticTokens, semanticRankProjects } from './semanticSearch';
import type { CmsProject } from '../types/cms';

const SAMPLE_PROJECTS: CmsProject[] = [
  {
    id: 'skillsync-ai',
    title: 'SkillSync AI',
    tagline: 'AI-powered career intelligence and ATS resume scoring platform',
    description: 'Uses React 19, TypeScript, Gemini API, and Firebase.',
    category: 'AI/ML',
    technologies: ['React', 'TypeScript', 'Firebase', 'Gemini API'],
    features: ['ATS resume scoring', 'Skill growth analytics'],
    highlights: [],
    image: '',
    githubUrl: 'https://github.com/example/skillsync',
    featured: true,
    displayOrder: 1,
    status: 'published',
  } as unknown as CmsProject,
  {
    id: 'kanban-tool',
    title: 'Agile Kanban Board',
    tagline: 'Task workflow and sprint tracker',
    description: 'Persistent board built with Node.js, Express, and SQLite.',
    category: 'Web',
    technologies: ['Node.js', 'Express.js', 'SQLite'],
    features: ['Drag and drop tasks'],
    highlights: [],
    image: '',
    githubUrl: 'https://github.com/example/kanban',
    featured: false,
    displayOrder: 2,
    status: 'published',
  } as unknown as CmsProject,
];

describe('semanticSearch', () => {
  it('strips natural-language stop words when extracting intent tokens', () => {
    assert.deepEqual(extractSemanticTokens('Show me projects built with React and AI'), ['react', 'ai']);
  });

  it('ranks projects by natural-language synonym intent without API latency', () => {
    const resumeMatches = semanticRankProjects(SAMPLE_PROJECTS, 'find job interview helper');
    assert.equal(resumeMatches[0]?.project.id, 'skillsync-ai');

    const dbMatches = semanticRankProjects(SAMPLE_PROJECTS, 'database persistence backend');
    assert.equal(dbMatches[0]?.project.id, 'kanban-tool');
  });

  it('returns empty array when no project matches an unrelated query', () => {
    assert.deepEqual(semanticRankProjects(SAMPLE_PROJECTS, 'quantum astrophysics telescope'), []);
  });

  it('prevents false positives on multi-token queries missing qualifiers', () => {
    const activeSample: CmsProject[] = [
      {
        id: 'tracenest',
        title: 'TRACENEST',
        tagline: 'AI product safety and recall monitoring',
        description: 'Tracks household inventory management and recall alerts.',
        category: 'AI & Web',
        technologies: ['TypeScript', 'React', 'Inventory Management'],
        features: ['Recall monitoring'],
        highlights: [],
        image: '',
        githubUrl: 'https://github.com/example/tracenest',
        featured: true,
        displayOrder: 1,
        status: 'published',
      } as unknown as CmsProject,
      {
        id: 'nexora-v3',
        title: 'NEXORA V3',
        tagline: 'Multi-vendor e-commerce marketplace',
        description: 'AI concierge e-commerce platform with GST invoicing.',
        category: 'E-commerce',
        technologies: ['TypeScript', 'React', 'AI Concierge'],
        features: ['Multi-vendor portals'],
        highlights: [],
        image: '',
        githubUrl: 'https://github.com/example/nexora',
        featured: true,
        displayOrder: 2,
        status: 'published',
      } as unknown as CmsProject,
    ];

    assert.deepEqual(semanticRankProjects(activeSample, 'project management'), []);
    assert.deepEqual(semanticRankProjects(activeSample, 'simple e-commerce'), []);
    assert.deepEqual(semanticRankProjects(activeSample, 'hrms'), []);
    assert.equal(semanticRankProjects(activeSample, 'e-commerce')[0]?.project.id, 'nexora-v3');
    assert.equal(semanticRankProjects(activeSample, 'inventory management')[0]?.project.id, 'tracenest');
  });
});
