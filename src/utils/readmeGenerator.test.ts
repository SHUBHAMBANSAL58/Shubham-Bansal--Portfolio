import test from 'node:test';
import assert from 'node:assert/strict';
import { generateProjectReadme, generateShortlistPackReadme } from './readmeGenerator';
import type { Project } from '../types/portfolio';

test('generateProjectReadme generates complete markdown with sections', () => {
  const md = generateProjectReadme({
    projectTitle: 'SkillSync AI',
    tagline: 'Intelligent Career Readiness Platform',
    description: 'An AI-powered career assistant',
    technologies: ['React', 'Node.js', 'AI'],
    features: ['Resume Matcher', 'Skill Gap Analyzer'],
    problem: 'Job seekers lack tailored insights',
    solution: 'Built neural embedding engine',
  });

  assert.ok(md.includes('# SkillSync AI'));
  assert.ok(md.includes('> Intelligent Career Readiness Platform'));
  assert.ok(md.includes('## ✨ Key Features'));
  assert.ok(md.includes('- **Resume Matcher**'));
  assert.ok(md.includes('## 🛠️ Technology Stack'));
  assert.ok(md.includes('## 🚀 Getting Started'));
  assert.ok(md.includes('Shubham Bansal'));
});

test('generateShortlistPackReadme combines multiple shortlisted projects with share links', () => {
  const mockProjects: Project[] = [
    {
      id: 'alpha',
      title: 'Alpha Platform',
      tagline: 'AI analytics tool',
      category: 'AI & Web',
      description: 'Desc A',
      technologies: ['React', 'TypeScript'],
      githubUrl: 'https://github.com/example/alpha',
      liveUrl: 'https://alpha.example.com',
      image: '',
      features: ['Fast indexing'],
      highlights: [],
      caseStudy: { overview: '', problem: '', role: '', architecture: [], challenges: [], futureImprovements: [] },
    },
    {
      id: 'beta',
      title: 'Beta Console',
      tagline: 'Workflow runner',
      category: 'Full Stack',
      description: 'Desc B',
      technologies: ['Node.js'],
      githubUrl: 'https://github.com/example/beta',
      image: '',
      features: ['Batch mode'],
      highlights: [],
      caseStudy: { overview: '', problem: '', role: '', architecture: [], challenges: [], futureImprovements: [] },
    },
  ];
  const md = generateShortlistPackReadme(mockProjects, 'https://portfolio.example.com/');
  assert.ok(md.includes('# Shortlisted Projects Pack (2)'));
  assert.ok(md.includes('https://portfolio.example.com/?saved=alpha,beta#projects'));
  assert.ok(md.includes('https://portfolio.example.com/?project=alpha#projects'));
  assert.ok(md.includes('https://portfolio.example.com/?arch=beta#projects'));
  assert.ok(md.includes('## Alpha Platform'));
  assert.ok(md.includes('## Beta Console'));
});
