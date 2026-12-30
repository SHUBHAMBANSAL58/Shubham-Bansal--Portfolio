export const FEATURED_CASE_STUDY_IDS = [
  'skillsync-ai',
  'aethergrid',
  'tracenest',
  'nexora-v3',
  'quizverse-nexus',
  'quantum-core-x',
  'inkwave-nexus',
  'developer-portfolio',
] as const;

export type FeaturedCaseStudyId = (typeof FEATURED_CASE_STUDY_IDS)[number];

export function isFeaturedCaseStudyId(id: string | null | undefined): id is FeaturedCaseStudyId {
  if (!id) return false;
  return (FEATURED_CASE_STUDY_IDS as readonly string[]).includes(id.toLowerCase());
}

export function getCaseStudyPath(projectId: string): string {
  return `/case-study/${encodeURIComponent(projectId.toLowerCase())}`;
}

export function parseCaseStudySlug(pathname: string): string | null {
  if (!pathname) return null;
  const match = pathname.match(/^\/case-study\/([a-z0-9-]+)\/?$/i);
  return match ? match[1].toLowerCase() : null;
}

export function getAdjacentCaseStudies(slug: string): {
  prevId: FeaturedCaseStudyId | null;
  nextId: FeaturedCaseStudyId | null;
} {
  const idx = FEATURED_CASE_STUDY_IDS.indexOf(slug.toLowerCase() as FeaturedCaseStudyId);
  if (idx === -1) {
    return { prevId: null, nextId: null };
  }
  const len = FEATURED_CASE_STUDY_IDS.length;
  return {
    prevId: FEATURED_CASE_STUDY_IDS[(idx - 1 + len) % len],
    nextId: FEATURED_CASE_STUDY_IDS[(idx + 1) % len],
  };
}

export function getResponsiveProjectWebpSource(src: string | undefined): {
  srcSet: string;
  sizes: string;
  preloadUrl: string;
} | null {
  if (!src) return null;
  const match = /^(\/assets\/images\/project_[a-zA-Z0-9_-]+)\.jpg$/.exec(src);
  if (!match) return null;
  const base = match[1];
  return {
    srcSet: `${base}-640.webp 640w, ${base}-960.webp 960w, ${base}-1280.webp 1280w`,
    sizes: '(max-width: 1024px) 100vw, 72vw',
    preloadUrl: `${base}-960.webp`,
  };
}

/**
 * Identifies local timestamped concept mockup renders (e.g.
 * `/assets/images/project_skillsync_ai_1793725440448.jpg`) so the UI can
 * label them transparently until live product screenshots replace them.
 */
export function isConceptMockupImage(src: string | undefined | null): boolean {
  if (!src) return false;
  return /^\/assets\/images\/project_[a-zA-Z0-9_]+_\d{10,}(?:-\d+)?\.(?:jpg|jpeg|webp|png)$/i.test(
    src.trim()
  );
}

