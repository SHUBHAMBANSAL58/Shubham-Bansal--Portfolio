import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CmsProject } from '../types/cms';
import {
  findProjectsUsingTechnology,
  normalizeTechToken,
} from './techProjectLinks.ts';

function makeProject(id: string, techs: string[], status: CmsProject['status'] = 'published'): CmsProject {
  return {
    id,
    title: id,
    tagline: 'Test project',
    description: 'Description',
    image: '',
    githubUrl: 'https://github.com/example/repo',
    technologies: techs,
    primaryTechnologies: techs.slice(0, 2),
    features: [],
    highlights: [],
    category: 'Full Stack',
    dateCompleted: '2026-12',
    status,
    ownership: 'manual',
    displayOrder: 0,
    featured: false,
    caseStudy: {
      overview: 'Overview',
      problem: 'Problem',
      role: 'Author',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
  };
}

describe('Technology to Project Cross-Linker', () => {
  it('normalizes .js, plural APIs, and parenthetical labels cleanly', () => {
    assert.equal(normalizeTechToken('React.js'), 'react');
    assert.equal(normalizeTechToken('REST APIs'), 'rest api');
    assert.equal(normalizeTechToken('JavaScript (ES6+)'), 'javascript');
    assert.equal(normalizeTechToken('SQL (Learning)'), 'sql');
  });

  it('matches only published projects and avoids false positives across unrelated names', () => {
    const projects = [
      makeProject('p1', ['React.js', 'Node.js', 'REST API'], 'published'),
      makeProject('p2', ['React', 'Tailwind CSS', 'Firebase'], 'published'),
      makeProject('p3', ['Python', 'SQLite'], 'draft'),
    ];

    const reactMatch = findProjectsUsingTechnology('React.js', projects);
    assert.equal(reactMatch.count, 2);
    assert.deepEqual(reactMatch.projectIds, ['p1', 'p2']);

    const restMatch = findProjectsUsingTechnology('REST APIs', projects);
    assert.equal(restMatch.count, 1);
    assert.deepEqual(restMatch.projectIds, ['p1']);

    // Draft project must never be counted on public Skills cards
    const pythonMatch = findProjectsUsingTechnology('Python', projects);
    assert.equal(pythonMatch.count, 0);

    // Non-overlapping skill returns 0 honestly
    const rustMatch = findProjectsUsingTechnology('Rust', projects);
    assert.equal(rustMatch.count, 0);
  });
});
