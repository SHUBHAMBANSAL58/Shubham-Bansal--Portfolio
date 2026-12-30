import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildReconciliationReport } from './reconciliationReport.ts';
import { FALLBACK_GITHUB_REPOS } from '../lib/githubSync.ts';
import { CERTIFICATIONS, EXPERIENCES, PROJECTS, SKILL_CATEGORIES } from '../data/portfolioData.ts';

describe('buildReconciliationReport', () => {
  it('audits real baseline portfolio data honestly with zero duplicate skills and accurate repo links', () => {
    const report = buildReconciliationReport({
      githubRepos: FALLBACK_GITHUB_REPOS,
      projects: PROJECTS.map((p, idx) => ({
        ...p,
        status: 'published',
        ownership: p.githubUrl.includes('SHUBHAMBANSAL58/') ? 'hybrid' : 'manual',
        displayOrder: idx + 1,
        featured: idx < 3,
        githubRepoName: p.githubUrl.includes('SHUBHAMBANSAL58/')
          ? p.githubUrl.split('SHUBHAMBANSAL58/')[1]?.replace(/\/$/, '')
          : undefined,
      })),
      experiences: EXPERIENCES.map((e, idx) => ({
        ...e,
        status: 'published',
        displayOrder: idx + 1,
      })),
      certifications: CERTIFICATIONS.map((c, idx) => ({
        ...c,
        status: 'published',
        displayOrder: idx + 1,
      })),
      skillCategories: SKILL_CATEGORIES,
    });

    assert.equal(report.githubRepoCount, 10);
    assert.equal(report.liveDemoRepoCount, 8);
    assert.equal(report.linkedProjectCount, 8);
    assert.deepEqual(report.duplicateSkills, []);
    assert.equal(report.certificationsWithUrl, 2);
    assert.equal(report.certificationsMissingUrl.length, 8);
    assert.equal(report.pendingLinkedinIssuers.includes('Cisco'), false);
    assert.equal(report.pendingLinkedinIssuers.includes('Infosys'), false);
    assert.equal(report.pendingLinkedinIssuers.includes('MongoDB'), false);
    assert.ok(report.pendingLinkedinIssuers.includes('Hacktoberfest'));
    assert.equal(report.pendingLinkedinIssuers.includes('IBM SkillsBuild'), false);
    assert.equal(report.pendingLinkedinIssuers.includes('CodSoft'), false);
  });

  it('detects duplicate normalized skills across categories', () => {
    const report = buildReconciliationReport({
      githubRepos: [],
      projects: [],
      experiences: [],
      certifications: [],
      skillCategories: [
        { title: 'Frontend', skills: [{ name: 'JavaScript (ES6+)', description: 'a' }] },
        { title: 'Foundations', skills: [{ name: 'JavaScript', description: 'b' }] },
      ],
      mentionedIssuers: [],
    });
    assert.equal(report.duplicateSkills.length, 1);
    assert.ok(report.issues.some((i) => i.id === 'skills-duplicates' && i.severity === 'action_needed'));
  });
});
