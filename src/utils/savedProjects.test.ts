import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSavedProjectIds,
  toggleSavedProjectId,
  buildShortlistMarkdown,
  appendProjectsToMessage,
  removeProjectsFromMessage,
  parseSavedIdsFromSearch,
  buildShortlistShareUrl,
  parseCompareIdsFromSearch,
  buildCompareShareUrl,
  buildComparisonMarkdown,
  parseArchIdFromSearch,
  buildArchitectureShareUrl,
  parseProjectIdFromSearch,
  buildProjectShareUrl,
  parseProjectFiltersFromSearch,
  buildProjectFilterShareUrl,
} from './savedProjects.js';
import type { Project } from '../types/portfolio.js';

const MOCK_PROJECTS: Project[] = [
  {
    id: 'alpha',
    title: 'Alpha Platform',
    tagline: 'AI analytics engine',
    category: 'AI & Web',
    description: 'Platform desc',
    technologies: ['TypeScript', 'React', 'Node.js'],
    githubUrl: 'https://github.com/example/alpha',
    liveUrl: 'https://alpha.example.com',
    image: '',
    features: [],
    highlights: [],
    caseStudy: {
      overview: '',
      problem: '',
      role: '',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
  },
  {
    id: 'beta',
    title: 'Beta Tool',
    tagline: 'CLI helper',
    category: 'Tools',
    description: 'Tool desc',
    technologies: ['Python'],
    githubUrl: 'https://github.com/example/beta',
    image: '',
    features: [],
    highlights: [],
    caseStudy: {
      overview: '',
      problem: '',
      role: '',
      architecture: [],
      challenges: [],
      futureImprovements: [],
    },
  },
];

describe('savedProjects utilities', () => {
  it('parses valid JSON arrays and deduplicates ids safely', () => {
    assert.deepEqual(parseSavedProjectIds('["a","b","a",123,""]'), ['a', 'b']);
    assert.deepEqual(parseSavedProjectIds('not-json'), []);
    assert.deepEqual(parseSavedProjectIds(null), []);
  });

  it('toggles project ids cleanly', () => {
    const added = toggleSavedProjectId(['a'], 'b');
    assert.deepEqual(added, { next: ['a', 'b'], saved: true });
    const removed = toggleSavedProjectId(added.next, 'a');
    assert.deepEqual(removed, { next: ['b'], saved: false });
  });

  it('builds crisp markdown shortlist with live and repo links', () => {
    const md = buildShortlistMarkdown(MOCK_PROJECTS, 'https://portfolio.example.com/');
    assert.match(md, /Shortlisted Projects \(2\)/);
    assert.match(md, /\[Live Demo\]\(https:\/\/alpha\.example\.com\)/);
    assert.match(md, /\[Portfolio Card\]\(https:\/\/portfolio\.example\.com\/#project-card-alpha\)/);
    assert.doesNotMatch(md, /Beta Tool.*Live Demo/);
  });

  it('appends, replaces, and removes Referenced Projects block cleanly', () => {
    const first = appendProjectsToMessage('Hi Shubham!', [MOCK_PROJECTS[0]]);
    assert.equal(
      first,
      'Hi Shubham!\n\nReferenced Projects:\n- Alpha Platform (https://alpha.example.com)'
    );

    const replaced = appendProjectsToMessage(first, MOCK_PROJECTS);
    assert.equal(
      replaced,
      'Hi Shubham!\n\nReferenced Projects:\n- Alpha Platform (https://alpha.example.com)\n- Beta Tool (https://github.com/example/beta)'
    );

    const removed = removeProjectsFromMessage(replaced);
    assert.equal(removed, 'Hi Shubham!');
  });

  it('parses shareable ?saved= query params with deduplication and validation', () => {
    assert.deepEqual(
      parseSavedIdsFromSearch('?saved=alpha,beta,alpha,,unknown', ['alpha', 'beta']),
      ['alpha', 'beta']
    );
    assert.deepEqual(parseSavedIdsFromSearch('saved=alpha,beta'), ['alpha', 'beta']);
    assert.deepEqual(parseSavedIdsFromSearch('?other=1'), []);
    assert.deepEqual(parseSavedIdsFromSearch(''), []);
  });

  it('builds shareable shortlist URL cleanly and handles empty list', () => {
    assert.equal(
      buildShortlistShareUrl('https://portfolio.example.com/', ['alpha', 'beta', 'alpha']),
      'https://portfolio.example.com/?saved=alpha,beta#projects'
    );
    assert.equal(buildShortlistShareUrl('https://portfolio.example.com', []), '');
  });

  it('parses and builds shareable ?compare= URLs (capped at 3, minimum 2 for link)', () => {
    assert.deepEqual(
      parseCompareIdsFromSearch('?compare=alpha,beta,alpha,unknown,gamma,delta', ['alpha', 'beta', 'gamma', 'delta']),
      ['alpha', 'beta', 'gamma']
    );
    assert.equal(
      buildCompareShareUrl('https://portfolio.example.com/', ['alpha', 'beta', 'alpha']),
      'https://portfolio.example.com/?compare=alpha,beta#projects'
    );
    assert.equal(buildCompareShareUrl('https://portfolio.example.com', ['alpha']), '');
  });

  it('builds escaped Markdown comparison table with share link', () => {
    const md = buildComparisonMarkdown(
      MOCK_PROJECTS,
      [{ label: 'Category', values: ['AI | Web', 'Tools'] }],
      'https://portfolio.example.com/'
    );
    assert.match(md, /## Project Comparison \(2\)/);
    assert.match(md, /\| Dimension \| Alpha Platform \| Beta Tool \|/);
    assert.match(md, /\| \*\*Category\*\* \| AI \\\| Web \| Tools \|/);
    assert.match(md, /Share link: https:\/\/portfolio\.example\.com\/\?compare=alpha,beta#projects/);
  });

  it('escapes Markdown backslashes before pipe characters', () => {
    const projects = [
      { ...MOCK_PROJECTS[0], title: 'Alpha \\ Platform' },
      MOCK_PROJECTS[1],
    ];
    const md = buildComparisonMarkdown(projects, [{ label: 'Category', values: ['AI', 'Tools'] }]);
    assert.ok(md.includes('Alpha \\\\ Platform'));
  });

  it('parses and builds shareable ?arch= URLs cleanly', () => {
    assert.equal(parseArchIdFromSearch('?arch=alpha', ['alpha', 'beta']), 'alpha');
    assert.equal(parseArchIdFromSearch('?arch=missing', ['alpha', 'beta']), null);
    assert.equal(parseArchIdFromSearch('?other=1'), null);
    assert.equal(
      buildArchitectureShareUrl('https://portfolio.example.com/', 'alpha'),
      'https://portfolio.example.com/?arch=alpha#projects'
    );
    assert.equal(buildArchitectureShareUrl('https://portfolio.example.com', ''), '');
  });

  it('parses and builds shareable ?project= URLs cleanly', () => {
    assert.equal(parseProjectIdFromSearch('?project=alpha', ['alpha', 'beta']), 'alpha');
    assert.equal(parseProjectIdFromSearch('?project=missing', ['alpha', 'beta']), null);
    assert.equal(parseProjectIdFromSearch('?other=1'), null);
    assert.equal(
      buildProjectShareUrl('https://portfolio.example.com/', 'alpha'),
      'https://portfolio.example.com/?project=alpha#projects'
    );
    assert.equal(buildProjectShareUrl('https://portfolio.example.com', ''), '');
  });

  it('parses and builds shareable project filter, sort, search, and view URLs', () => {
    const parsed = parseProjectFiltersFromSearch(
      '?category=AI%20%26%20Web&tech=React&tags=AI,3D,AI&q=AETHERGRID&sort=title&view=galaxy'
    );
    assert.deepEqual(parsed, {
      category: 'AI & Web',
      tech: 'React',
      tags: ['AI', '3D'],
      q: 'AETHERGRID',
      sort: 'title',
      view: 'galaxy',
    });

    assert.deepEqual(parseProjectFiltersFromSearch('?sort=bogus&view=list'), {});

    assert.equal(
      buildProjectFilterShareUrl('https://portfolio.example.com/', {
        category: 'AI & Web',
        tech: 'React',
        tags: ['AI', '3D', 'AI'],
        q: 'AETHERGRID',
        sort: 'title',
        view: 'galaxy',
      }),
      'https://portfolio.example.com/?category=AI+%26+Web&tech=React&tags=AI%2C3D&q=AETHERGRID&sort=title&view=galaxy#projects'
    );

    assert.equal(
      buildProjectFilterShareUrl('https://portfolio.example.com/', {
        category: 'All',
        tech: 'All',
        tags: [],
        q: '',
        sort: 'featured',
        view: 'cards',
      }),
      'https://portfolio.example.com/#projects'
    );
  });
});
