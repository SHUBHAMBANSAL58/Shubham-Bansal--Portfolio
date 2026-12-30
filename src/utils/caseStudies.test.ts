import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FEATURED_CASE_STUDY_IDS,
  isFeaturedCaseStudyId,
  getCaseStudyPath,
  parseCaseStudySlug,
  getAdjacentCaseStudies,
  getResponsiveProjectWebpSource,
  isConceptMockupImage,
} from './caseStudies';

test('featured case studies include all 8 active CV projects', () => {
  assert.deepEqual([...FEATURED_CASE_STUDY_IDS], [
    'skillsync-ai',
    'aethergrid',
    'tracenest',
    'nexora-v3',
    'quizverse-nexus',
    'quantum-core-x',
    'inkwave-nexus',
    'developer-portfolio',
  ]);
  assert.equal(isFeaturedCaseStudyId('skillsync-ai'), true);
  assert.equal(isFeaturedCaseStudyId('AETHERGRID'), true);
  assert.equal(isFeaturedCaseStudyId('tracenest'), true);
  assert.equal(isFeaturedCaseStudyId('nexora-v3'), true);
  assert.equal(isFeaturedCaseStudyId('QUIZVERSE-NEXUS'), true);
  assert.equal(isFeaturedCaseStudyId('quantum-core-x'), true);
  assert.equal(isFeaturedCaseStudyId('INKWAVE-NEXUS'), true);
  assert.equal(isFeaturedCaseStudyId('developer-portfolio'), true);
  assert.equal(isFeaturedCaseStudyId('hrms-system'), false);
  assert.equal(isFeaturedCaseStudyId('simple-ecommerce-store'), false);
  assert.equal(isFeaturedCaseStudyId('project-management-tool'), false);
  assert.equal(isFeaturedCaseStudyId(null), false);
});

test('case study route parsing and building handle trailing slashes and case', () => {
  assert.equal(getCaseStudyPath('skillsync-ai'), '/case-study/skillsync-ai');
  assert.equal(parseCaseStudySlug('/case-study/aethergrid'), 'aethergrid');
  assert.equal(parseCaseStudySlug('/case-study/TRACENEST/'), 'tracenest');
  assert.equal(parseCaseStudySlug('/case-study/nexora-v3'), 'nexora-v3');
  assert.equal(parseCaseStudySlug('/case-study/quizverse-nexus/'), 'quizverse-nexus');
  assert.equal(parseCaseStudySlug('/case-study/quantum-core-x'), 'quantum-core-x');
  assert.equal(parseCaseStudySlug('/case-study/INKWAVE-NEXUS/'), 'inkwave-nexus');
  assert.equal(parseCaseStudySlug('/case-study/developer-portfolio'), 'developer-portfolio');
  assert.equal(parseCaseStudySlug('/p/about'), null);
  assert.equal(parseCaseStudySlug('/'), null);
});

test('getAdjacentCaseStudies cycles through all 8 featured projects cleanly', () => {
  assert.deepEqual(getAdjacentCaseStudies('skillsync-ai'), {
    prevId: 'developer-portfolio',
    nextId: 'aethergrid',
  });
  assert.deepEqual(getAdjacentCaseStudies('aethergrid'), {
    prevId: 'skillsync-ai',
    nextId: 'tracenest',
  });
  assert.deepEqual(getAdjacentCaseStudies('developer-portfolio'), {
    prevId: 'inkwave-nexus',
    nextId: 'skillsync-ai',
  });
  assert.deepEqual(getAdjacentCaseStudies('unknown'), {
    prevId: null,
    nextId: null,
  });
});

test('getResponsiveProjectWebpSource maps local project JPEGs and ignores external URLs', () => {
  const mapped = getResponsiveProjectWebpSource('/assets/images/project_aethergrid.jpg');
  assert.ok(mapped);
  assert.equal(mapped.preloadUrl, '/assets/images/project_aethergrid-960.webp');
  assert.match(mapped.srcSet, /project_aethergrid-640\.webp 640w/);
  assert.equal(getResponsiveProjectWebpSource('https://example.com/demo.jpg'), null);
});

test('isConceptMockupImage flags timestamped local mockups and skips named captures', () => {
  assert.equal(isConceptMockupImage('/assets/images/project_skillsync_ai_1793725440448.jpg'), true);
  assert.equal(isConceptMockupImage('/assets/images/project_skillsync_ai_1793725440448-960.webp'), true);
  assert.equal(isConceptMockupImage('/assets/images/project_quantum_core_x_1798538636308.jpg'), true);
  assert.equal(isConceptMockupImage('/assets/images/project_inkwave_nexus_1798538636916-960.webp'), true);
  assert.equal(isConceptMockupImage('/assets/images/project_developer_portfolio_1798538635567-640.webp'), true);
  assert.equal(isConceptMockupImage('/assets/images/project_aethergrid.jpg'), false);
  assert.equal(isConceptMockupImage('/assets/images/project_tracenest-1280.webp'), false);
  assert.equal(isConceptMockupImage('https://example.com/screen.png'), false);
  assert.equal(isConceptMockupImage(''), false);
});
