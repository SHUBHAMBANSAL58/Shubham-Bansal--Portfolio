import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { PERSONAL_INFO, PROJECTS, JOURNEY_MILESTONES, EXPERIENCES, EDUCATION, CERTIFICATIONS } from '../data/portfolioData';
import { PROJECT_ARCHITECTURES } from '../data/projectArchitectures';
import { validateContactForm, filterProjects } from './validation';
import { getScrollRevealConfig } from '../hooks/useScrollReveal';
import { computeScrollLinkedCardTransform } from './scrollProgress';
import { INITIAL_PROJECT_VIEWS } from './projectViewCounter';
import { generateGroundedPortfolioReply } from '../lib/gemini';

test('All referenced portfolio and project images resolve to real files in public/', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  const assertPublicAsset = (assetUrl: string, label: string) => {
    assert.ok(
      assetUrl.startsWith('/assets/images/') || assetUrl.startsWith('/assets/aistudio/'),
      `${label} must be served from /assets/images/ or /assets/aistudio/, got: ${assetUrl}`
    );
    const filePath = path.join(publicDir, assetUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(filePath), `${label} missing on disk at ${filePath}`);
    assert.ok(fs.statSync(filePath).size > 1000, `${label} appears empty at ${filePath}`);
  };

  assertPublicAsset(PERSONAL_INFO.heroImage, 'PERSONAL_INFO.heroImage');
  PROJECTS.forEach((project) => {
    if (project.image) {
      assertPublicAsset(project.image, `project(${project.id}).image`);
    }
    project.previewSnippets?.forEach((snippet) => {
      if (snippet.type === 'ui_screenshot' && snippet.image) {
        assertPublicAsset(snippet.image, `project(${project.id}).snippet(${snippet.id}).image`);
      }
    });
  });
});

test('Each featured project includes a comprehensive case study and architecture layers', () => {
  assert.equal(PROJECTS.length, 8);
  for (const removedId of ['simple-ecommerce-store', 'project-management-tool', 'hrms-system']) {
    assert.equal(
      PROJECTS.some((p) => p.id === removedId),
      false,
      `Permanently removed project ${removedId} must not exist in PROJECTS`
    );
  }

  PROJECTS.forEach((project) => {
    assert.ok(project.title, 'Project must have a title');
    assert.ok(project.githubUrl.startsWith('https://github.com/'), 'Must have valid GitHub link');
    assert.ok(project.caseStudy, `Project ${project.id} must have caseStudy`);
    assert.ok(project.caseStudy.problem, 'Must define problem solved');
    assert.ok(project.caseStudy.role, 'Must define exact role');
    assert.ok(project.caseStudy.architecture.length >= 3, 'Must have at least 3 architecture layers');
    assert.ok(project.caseStudy.challenges.length >= 1, 'Must have documented challenges and solutions');
    assert.ok(project.caseStudy.futureImprovements.length >= 1, 'Must have future roadmap improvements');
  });
});

test('PROJECT_ARCHITECTURES contains complete 4-tier stacks (Frontend, API, Backend, DB) and data flow steps for all projects', () => {
  assert.equal(PROJECT_ARCHITECTURES.length, 8, 'Must have architecture data for all 8 CV featured projects');
  for (const removedId of ['simple-ecommerce-store', 'project-management-tool', 'hrms-system']) {
    assert.equal(
      PROJECT_ARCHITECTURES.some((a) => a.projectId === removedId),
      false,
      `Permanently removed project ${removedId} must not exist in PROJECT_ARCHITECTURES`
    );
  }

  PROJECT_ARCHITECTURES.forEach((arch) => {
    assert.ok(arch.projectId, 'Must have projectId');
    assert.ok(arch.projectTitle, 'Must have projectTitle');
    assert.ok(arch.architecturePattern, 'Must define architecture pattern');
    assert.ok(arch.databaseEngine, 'Must define database engine');

    // Tiers
    assert.equal(arch.tiers.frontend.name, 'Frontend');
    assert.ok(arch.tiers.frontend.technologies.length >= 2);
    assert.ok(arch.tiers.frontend.keyComponents.length >= 2);

    assert.equal(arch.tiers.api.name, 'API Gateway');
    assert.ok(arch.tiers.api.technologies.length >= 2);
    assert.ok(arch.tiers.api.keyComponents.length >= 2);

    assert.equal(arch.tiers.backend.name, 'Backend');
    assert.ok(arch.tiers.backend.technologies.length >= 2);
    assert.ok(arch.tiers.backend.keyComponents.length >= 2);

    assert.equal(arch.tiers.database.name, 'Database');
    assert.ok(arch.tiers.database.technologies.length >= 1);
    assert.ok(arch.tiers.database.keyComponents.length >= 2);

    // Data flow steps
    assert.ok(arch.dataFlowSteps.length >= 5, 'Must have at least 5 end-to-end data flow steps');
    arch.dataFlowSteps.forEach((step, idx) => {
      assert.equal(step.step, idx + 1);
      assert.ok(step.source);
      assert.ok(step.target);
      assert.ok(step.action);
      assert.ok(step.payloadType);
    });
  });
});

test('Developer journey milestones are chronologically ordered with valid metadata', () => {
  assert.ok(JOURNEY_MILESTONES.length >= 6);

  JOURNEY_MILESTONES.forEach((m) => {
    assert.ok(m.year, 'Milestone must have a year');
    assert.ok(m.title, 'Milestone must have a title');
    assert.ok(m.description, 'Milestone must have descriptive content');
    assert.ok(m.badges.length >= 1, 'Milestone must have informative badges');
  });
});

test('All verified experiences and credentials are documented without missing attributes', () => {
  assert.equal(EXPERIENCES.length, 5);
  assert.equal(EDUCATION.length, 3);
  assert.equal(CERTIFICATIONS.length, 10);

  const ibmCert = CERTIFICATIONS.find((c) => c.id === 'cert-ibm-ai');
  assert.ok(ibmCert?.verificationUrl?.includes('credly.com'), 'IBM cert must link to verified Credly badge');

  const googleCert = CERTIFICATIONS.find((c) => c.id === 'cert-google-skills');
  assert.ok(googleCert?.verificationUrl?.includes('skills.google'), 'Google cert must link to public profile');
});

test('useScrollReveal config generates valid compositor properties', () => {
  const normalConfig = getScrollRevealConfig({ distance: 28, duration: 0.65 });
  assert.equal(normalConfig.initial.y, 28);
  assert.equal(normalConfig.animate.y, 0);

  const reducedConfig = getScrollRevealConfig({ distance: 28 }, true);
  assert.equal(reducedConfig.initial.y, 0, 'Must not translate when reduced motion is preferred');
});

test('Each featured project has interactive preview snippets (code and architecture, no fake UI mockups)', () => {
  PROJECTS.forEach((project) => {
    assert.ok(project.previewSnippets && project.previewSnippets.length >= 2, `Project ${project.id} must have >= 2 preview snippets`);
    const types = project.previewSnippets.map((s) => s.type);
    assert.equal(types.includes('ui_screenshot'), false, `${project.id} must not include fabricated ui_screenshot mockup snippet`);
    assert.ok(types.includes('code_snippet'), `${project.id} must include code_snippet snippet`);
    assert.ok(types.includes('architecture_diagram'), `${project.id} must include architecture_diagram snippet`);
  });
});

test('computeScrollLinkedCardTransform generates subtle scale and opacity shifts for project cards entering viewport', () => {
  const atZero = computeScrollLinkedCardTransform(0);
  assert.equal(atZero.opacity, 0.6, 'Initial opacity should be subtly reduced to 0.6');
  assert.equal(atZero.scale, 0.95, 'Initial scale should be subtly reduced to 0.95');
  assert.equal(atZero.y, 32, 'Initial Y offset should start at 32px');

  const atFull = computeScrollLinkedCardTransform(1);
  assert.equal(atFull.opacity, 1, 'Full opacity should reach 1.0 at reading focal plane');
  assert.equal(atFull.scale, 1, 'Full scale should reach 1.0 at reading focal plane');
  assert.equal(atFull.y, 0, 'Y offset should settle smoothly to 0px');
});

test('INITIAL_PROJECT_VIEWS contains no fabricated seeded counts', () => {
  assert.equal(Object.keys(INITIAL_PROJECT_VIEWS).length, 0, 'INITIAL_PROJECT_VIEWS must stay empty so only real Firestore counts display');
  PROJECTS.forEach((project) => {
    assert.equal(INITIAL_PROJECT_VIEWS[project.id], undefined, `No fake initial count should exist for ${project.id}`);
  });
});

test('generateGroundedPortfolioReply produces accurate URLs and verified credentials', () => {
  const contactReply = generateGroundedPortfolioReply('How can I contact him?', 'portfolio_guide');
  assert.equal(contactReply.reply.includes('https://https://'), false, 'Must never produce double https:// URLs');
  assert.ok(contactReply.reply.includes('https://github.com/SHUBHAMBANSAL58'));
  contactReply.groundingSources.forEach((src) => {
    assert.equal(src.url.includes('https://https://'), false);
    assert.equal(src.url.includes('shubhambansal.dev'), false);
  });

  const certReply = generateGroundedPortfolioReply('What certifications does he hold?', 'portfolio_guide');
  assert.ok(certReply.reply.includes('IBM SkillsBuild'));
  assert.equal(certReply.reply.includes('HackerRank'), false);
  assert.equal(certReply.reply.includes('freeCodeCamp'), false);

  const eduReply = generateGroundedPortfolioReply('Which college is he attending?', 'fast_qa');
  assert.ok(eduReply.reply.includes('2025–2029') || eduReply.reply.includes('2025 – 2029'));
  assert.equal(eduReply.reply.includes('2023–2027'), false);
});

test('Official downloadable CV PDF matches the exact uploaded resume', () => {
  const resumePath = path.resolve(process.cwd(), 'public', 'Shubham_Bansal_Resume.pdf');
  assert.ok(fs.existsSync(resumePath), 'public/Shubham_Bansal_Resume.pdf must exist');
  const bytes = fs.readFileSync(resumePath);
  assert.equal(bytes.byteLength, 120547, 'Resume PDF byte length must match latest uploaded CV exactly');
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256, '16b857482631e8816edb2a92242fbebc7a835db7c8952ef326475dd031d3580d');
});

test('validateContactForm rejects invalid fields and accepts valid submissions', () => {
  const invalidErrors = validateContactForm({
    name: 'A',
    email: 'invalid-email',
    subject: 'Hi',
    message: 'Short'
  });
  assert.ok(invalidErrors.name);
  assert.ok(invalidErrors.email);
  assert.ok(invalidErrors.subject);
  assert.ok(invalidErrors.message);

  const validErrors = validateContactForm({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    subject: 'Full Stack Internship Opportunity',
    message: 'Hi Shubham, we reviewed your SkillSync AI project and would love to chat.'
  });
  assert.deepEqual(validErrors, {});
});


