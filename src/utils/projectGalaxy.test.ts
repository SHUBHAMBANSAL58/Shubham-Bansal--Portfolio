import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProjectGalaxyGraph,
  normalizeTechToken,
} from './projectGalaxy';
import type { CmsProject } from '../types/cms';

function mockProject(id: string, title: string, technologies: string[]): CmsProject {
  return {
    id,
    title,
    tagline: `${title} tagline`,
    description: `${title} description`,
    image: '',
    githubUrl: `https://github.com/example/${id}`,
    technologies,
    features: [],
    highlights: [],
    category: 'Full Stack',
    caseStudy: {
      overview: 'o',
      problem: 'p',
      role: 'r',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
    status: 'published',
    ownership: 'manual',
    displayOrder: 0,
    featured: false,
  };
}

test('normalizeTechToken merges common framework aliases', () => {
  assert.equal(normalizeTechToken('React.js'), 'react');
  assert.equal(normalizeTechToken('ReactJS'), 'react');
  assert.equal(normalizeTechToken('TailwindCSS'), 'tailwind css');
  assert.equal(normalizeTechToken('SQLite3'), 'sqlite');
});

test('buildProjectGalaxyGraph handles empty project list gracefully', () => {
  const empty = buildProjectGalaxyGraph([]);
  assert.equal(empty.nodes.length, 0);
  assert.equal(empty.edges.length, 0);
  assert.equal(empty.uniqueTechCount, 0);
});

test('buildProjectGalaxyGraph creates shared-technology edges without duplicates', () => {
  const p1 = mockProject('a', 'Alpha', ['React.js', 'Node.js', 'MongoDB']);
  const p2 = mockProject('b', 'Beta', ['React', 'Express.js', 'SQLite']);
  const p3 = mockProject('c', 'Gamma', ['Python', 'Flask']);

  const graph = buildProjectGalaxyGraph([p1, p2, p3]);
  assert.equal(graph.nodes.length, 3);
  assert.equal(graph.edges.length, 1);
  assert.equal(graph.edges[0].sourceId, 'a');
  assert.equal(graph.edges[0].targetId, 'b');
  assert.deepEqual(graph.edges[0].sharedTechs, ['React.js']);
  assert.equal(graph.nodes.find((n) => n.id === 'a')?.sharedCount, 1);
  assert.equal(graph.nodes.find((n) => n.id === 'c')?.sharedCount, 0);
  assert.equal(graph.uniqueTechCount, 7);
});
