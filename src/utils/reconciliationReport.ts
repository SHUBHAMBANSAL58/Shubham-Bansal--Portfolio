import type {
  CmsCertification,
  CmsExperience,
  CmsProject,
  NormalizedGithubRepo,
} from '../types/cms.ts';
import type { SkillCategory } from '../types/portfolio.ts';
import { normalizeTechToken } from './techProjectLinks.ts';

export interface ReconciliationIssue {
  id: string;
  severity: 'verified' | 'review' | 'action_needed';
  area: 'github' | 'projects' | 'skills' | 'certifications' | 'linkedin';
  title: string;
  detail: string;
}

export interface ReconciliationReport {
  githubRepoCount: number;
  liveDemoRepoCount: number;
  linkedProjectCount: number;
  unlinkedGithubRepos: string[];
  projectsWithoutDirectRepo: string[];
  duplicateSkills: string[];
  certificationsWithUrl: number;
  certificationsMissingUrl: string[];
  pendingLinkedinIssuers: string[];
  issues: ReconciliationIssue[];
}

/**
 * Public issuers acknowledged by the portfolio owner as present on LinkedIn
 * that should never be fabricated and only added via official LinkedIn export
 * import or manual owner CMS entry with real dates/credential IDs.
 */
export const OWNER_MENTIONED_CREDENTIAL_ISSUERS = [
  'Cisco',
  'Google',
  'IBM SkillsBuild',
  'Infosys',
  'MyGov India',
  'MongoDB',
  'Hacktoberfest',
  'CodeAlpha',
  'Thiranex',
  'CodSoft',
] as const;

export function buildReconciliationReport(input: {
  githubRepos: ReadonlyArray<NormalizedGithubRepo>;
  projects: ReadonlyArray<CmsProject>;
  experiences: ReadonlyArray<CmsExperience>;
  certifications: ReadonlyArray<CmsCertification>;
  skillCategories: ReadonlyArray<SkillCategory>;
  mentionedIssuers?: ReadonlyArray<string>;
}): ReconciliationReport {
  const {
    githubRepos,
    projects,
    experiences,
    certifications,
    skillCategories,
    mentionedIssuers = OWNER_MENTIONED_CREDENTIAL_ISSUERS,
  } = input;

  const publicRepos = githubRepos.filter((r) => !r.unavailable && r.visibility !== 'private');
  const liveDemoRepoCount = publicRepos.filter((r) => Boolean(r.homepageUrl)).length;

  const repoUrlSet = new Set(publicRepos.map((r) => r.htmlUrl.toLowerCase().replace(/\/$/, '')));
  const repoNameSet = new Set(publicRepos.map((r) => r.repoName.toLowerCase()));

  const linkedRepoNames = new Set<string>();
  const projectsWithoutDirectRepo: string[] = [];

  for (const proj of projects) {
    const cleanUrl = (proj.githubUrl || '').toLowerCase().replace(/\/$/, '');
    const explicitName = (proj.githubRepoName || '').toLowerCase();
    const matchedByName = explicitName && repoNameSet.has(explicitName);
    const matchedByUrl = repoUrlSet.has(cleanUrl);

    if (matchedByName || matchedByUrl) {
      if (matchedByName) linkedRepoNames.add(explicitName);
      if (matchedByUrl) {
        const hit = publicRepos.find((r) => r.htmlUrl.toLowerCase().replace(/\/$/, '') === cleanUrl);
        if (hit) linkedRepoNames.add(hit.repoName.toLowerCase());
      }
    } else {
      projectsWithoutDirectRepo.push(proj.title);
    }
  }

  const unlinkedGithubRepos = publicRepos
    .filter((r) => !linkedRepoNames.has(r.repoName.toLowerCase()) && r.repoName.toLowerCase() !== 'shubhambansal58')
    .map((r) => r.repoName);

  // Detect duplicate normalized skill tokens across categories
  const seenSkills = new Map<string, string>();
  const duplicateSkills: string[] = [];
  for (const cat of skillCategories) {
    for (const skill of cat.skills) {
      const token = normalizeTechToken(skill.name);
      if (!token) continue;
      if (seenSkills.has(token)) {
        duplicateSkills.push(`${skill.name} (duplicates ${seenSkills.get(token)})`);
      } else {
        seenSkills.set(token, skill.name);
      }
    }
  }

  const certificationsWithUrl = certifications.filter((c) => Boolean(c.verificationUrl?.trim())).length;
  const certificationsMissingUrl = certifications
    .filter((c) => !c.verificationUrl?.trim())
    .map((c) => `${c.title} (${c.issuer})`);

  // Identify owner-mentioned issuers not yet represented in experiences OR certifications
  const existingIssuerCorpus = [
    ...experiences.map((e) => e.organization.toLowerCase()),
    ...certifications.map((c) => c.issuer.toLowerCase()),
  ];

  const pendingLinkedinIssuers = mentionedIssuers.filter((issuer) => {
    const needle = issuer.toLowerCase();
    const firstWord = needle.split(' ')[0];
    return !existingIssuerCorpus.some((entry) => entry.includes(needle) || entry.includes(firstWord));
  });

  const issues: ReconciliationIssue[] = [];

  issues.push({
    id: 'gh-live-count',
    severity: 'verified',
    area: 'github',
    title: `${publicRepos.length} public GitHub repositories indexed`,
    detail: `${liveDemoRepoCount} repositories advertise live demo homepage URLs; ${linkedRepoNames.size} directly linked to case-study projects.`,
  });

  if (unlinkedGithubRepos.length > 0) {
    issues.push({
      id: 'gh-unlinked',
      severity: 'review',
      area: 'github',
      title: `${unlinkedGithubRepos.length} public repos not yet promoted to case studies`,
      detail: unlinkedGithubRepos.join(', '),
    });
  }

  if (projectsWithoutDirectRepo.length > 0) {
    issues.push({
      id: 'proj-no-direct-repo',
      severity: 'review',
      area: 'projects',
      title: `${projectsWithoutDirectRepo.length} case studies link to GitHub profile only`,
      detail: `${projectsWithoutDirectRepo.join(', ')} — verify standalone repository visibility or link directly in CMS.`,
    });
  }

  if (duplicateSkills.length > 0) {
    issues.push({
      id: 'skills-duplicates',
      severity: 'action_needed',
      area: 'skills',
      title: `${duplicateSkills.length} duplicate skill entries detected`,
      detail: duplicateSkills.join('; '),
    });
  } else {
    issues.push({
      id: 'skills-clean',
      severity: 'verified',
      area: 'skills',
      title: 'Skill taxonomy deduplicated across categories',
      detail: 'No overlapping normalized skill names detected.',
    });
  }

  if (certificationsMissingUrl.length > 0) {
    issues.push({
      id: 'certs-missing-url',
      severity: 'review',
      area: 'certifications',
      title: `${certificationsMissingUrl.length} certifications missing public verification URLs`,
      detail: certificationsMissingUrl.join('; '),
    });
  }

  if (pendingLinkedinIssuers.length > 0) {
    issues.push({
      id: 'li-pending-issuers',
      severity: 'action_needed',
      area: 'linkedin',
      title: `${pendingLinkedinIssuers.length} mentioned issuers awaiting owner verification / CSV import`,
      detail: `${pendingLinkedinIssuers.join(', ')} — never fabricated; import official LinkedIn Certifications.csv or add verified entries in Admin CMS.`,
    });
  }

  return {
    githubRepoCount: publicRepos.length,
    liveDemoRepoCount,
    linkedProjectCount: linkedRepoNames.size,
    unlinkedGithubRepos,
    projectsWithoutDirectRepo,
    duplicateSkills,
    certificationsWithUrl,
    certificationsMissingUrl,
    pendingLinkedinIssuers,
    issues,
  };
}
