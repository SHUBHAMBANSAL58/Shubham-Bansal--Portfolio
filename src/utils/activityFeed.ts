import type {
  ActivitySourceType,
  CmsAchievement,
  CmsActivityEvent,
  CmsCertification,
  CmsExperience,
  CmsLinkedInUpdate,
  CmsProject,
  NormalizedGithubRepo,
} from '../types/cms';
import type { JourneyMilestone } from '../types/portfolio';

export interface UnifiedActivityInput {
  explicitEvents?: CmsActivityEvent[];
  githubRepos?: NormalizedGithubRepo[];
  linkedinUpdates?: CmsLinkedInUpdate[];
  achievements?: CmsAchievement[];
  certifications?: CmsCertification[];
  experiences?: CmsExperience[];
  projects?: CmsProject[];
  milestones?: JourneyMilestone[];
  suppressedEventIds?: string[];
}

function parseSortableTimestamp(raw: string): number {
  if (!raw) return 0;
  const isoTry = Date.parse(raw);
  if (!Number.isNaN(isoTry)) return isoTry;

  const yearMatch = raw.match(/(20\d{2})/);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    const lower = raw.toLowerCase();
    let month = 6;
    if (lower.includes('jan')) month = 0;
    else if (lower.includes('feb')) month = 1;
    else if (lower.includes('mar')) month = 2;
    else if (lower.includes('apr')) month = 3;
    else if (lower.includes('may')) month = 4;
    else if (lower.includes('jun')) month = 5;
    else if (lower.includes('jul')) month = 6;
    else if (lower.includes('aug')) month = 7;
    else if (lower.includes('sep')) month = 8;
    else if (lower.includes('oct')) month = 9;
    else if (lower.includes('nov')) month = 10;
    else if (lower.includes('dec')) month = 11;
    else if (lower.includes('late')) month = 10;
    else if (lower.includes('mid')) month = 6;
    return Date.UTC(year, month, 1);
  }
  return 0;
}

export function buildUnifiedActivityFeed(input: UnifiedActivityInput): CmsActivityEvent[] {
  const suppressed = new Set(input.suppressedEventIds || []);
  const eventsByKey = new Map<string, CmsActivityEvent>();

  const register = (ev: CmsActivityEvent) => {
    if (suppressed.has(ev.id) || ev.status !== 'published') return;
    const dedupKey = ev.relatedId
      ? `${ev.sourceType}::${ev.relatedId.toLowerCase()}`
      : `${ev.sourceType}::${ev.title.trim().toLowerCase()}`;
    if (!eventsByKey.has(dedupKey)) {
      eventsByKey.set(dedupKey, ev);
    }
  };

  // 1. Explicit owner-curated or persisted activity records take precedence
  for (const ev of input.explicitEvents || []) {
    register(ev);
  }

  // 2. Live synced GitHub repositories (verified GitHub source)
  for (const repo of input.githubRepos || []) {
    if (repo.hidden || repo.unavailable) continue;
    register({
      id: `act_gh_${repo.repoName.toLowerCase().replace(/[^a-z0-9_-]/g, '_')}`,
      sourceType: 'github',
      verifiedSource: true,
      title: `Updated repository: ${repo.repoName}`,
      summary: `${repo.description || 'Repository activity synced via GitHub REST API.'} (${repo.language || 'Code'} · ${repo.stars} stars)`,
      occurredAt: repo.pushedAt.slice(0, 10),
      externalUrl: repo.htmlUrl,
      relatedId: repo.repoName,
      status: 'published',
    });
  }

  // 3. Published LinkedIn updates (curated via Admin LinkedIn Manager)
  for (const post of input.linkedinUpdates || []) {
    if (post.status !== 'published') continue;
    register({
      id: `act_li_${post.id}`,
      sourceType: 'linkedin',
      verifiedSource: false,
      title: post.title,
      summary: post.summary,
      occurredAt: post.publishedDate,
      externalUrl: post.postUrl,
      relatedId: post.id,
      status: 'published',
    });
  }

  // 4. Published Achievements
  for (const ach of input.achievements || []) {
    if (ach.status !== 'published') continue;
    register({
      id: `act_ach_${ach.id}`,
      sourceType: 'achievement',
      verifiedSource: Boolean(ach.proofUrl),
      title: `${ach.title} — ${ach.issuerOrEvent}`,
      summary: ach.description,
      occurredAt: ach.date,
      externalUrl: ach.proofUrl,
      relatedId: ach.id,
      status: 'published',
    });
  }

  // 5. Published Certifications
  for (const cert of input.certifications || []) {
    if (cert.status !== 'published') continue;
    register({
      id: `act_cert_${cert.id}`,
      sourceType: 'certification',
      verifiedSource: Boolean(cert.verificationUrl),
      title: `${cert.title} (${cert.issuer})`,
      summary: cert.description,
      occurredAt: cert.date || '2026',
      externalUrl: cert.verificationUrl,
      relatedId: cert.id,
      status: 'published',
    });
  }

  // 6. Published Featured Projects (beyond raw GitHub)
  for (const proj of input.projects || []) {
    if (proj.status !== 'published') continue;
    register({
      id: `act_proj_${proj.id}`,
      sourceType: 'project',
      verifiedSource: true,
      title: `Shipped ${proj.title}`,
      summary: proj.tagline,
      occurredAt: proj.dateCompleted || '2026',
      externalUrl: proj.liveUrl || proj.githubUrl,
      relatedId: proj.id,
      status: 'published',
    });
  }

  // 7. Published Experiences
  for (const exp of input.experiences || []) {
    if (exp.status !== 'published') continue;
    register({
      id: `act_exp_${exp.id}`,
      sourceType: 'experience',
      verifiedSource: true,
      title: `${exp.role} at ${exp.organization}`,
      summary: exp.description,
      occurredAt: exp.period,
      relatedId: exp.id,
      status: 'published',
    });
  }

  // 8. Selected Milestones
  for (const ms of input.milestones || []) {
    register({
      id: `act_ms_${ms.year}_${ms.title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 32)}`,
      sourceType: 'milestone',
      verifiedSource: true,
      title: `${ms.title} (${ms.organization})`,
      summary: ms.description,
      occurredAt: ms.year,
      relatedId: ms.title,
      status: 'published',
    });
  }

  return Array.from(eventsByKey.values()).sort(
    (a, b) => parseSortableTimestamp(b.occurredAt) - parseSortableTimestamp(a.occurredAt)
  );
}

export function getActivitySourceLabel(sourceType: ActivitySourceType): string {
  switch (sourceType) {
    case 'github':
      return 'GitHub Repo';
    case 'linkedin':
      return 'LinkedIn Update';
    case 'certification':
      return 'Certification';
    case 'achievement':
      return 'Achievement';
    case 'experience':
      return 'Experience';
    case 'project':
      return 'Project Launch';
    case 'milestone':
      return 'Milestone';
  }
}
