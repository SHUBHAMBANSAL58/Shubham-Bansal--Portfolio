import type { CmsProject } from '../types/cms';

export interface TechMatchResult {
  count: number;
  projectIds: string[];
  queryToken: string;
}

/**
 * Normalizes technology labels so variations like "REST APIs" / "REST API",
 * "React.js" / "React", or "JavaScript (ES6+)" match real published project
 * technologies accurately without fuzzy false positives.
 */
export function normalizeTechToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/\.js\b/g, '')
    .replace(/\bapis\b/g, 'api')
    .replace(/[^a-z0-9+#\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findProjectsUsingTechnology(
  skillName: string,
  projects: ReadonlyArray<CmsProject>
): TechMatchResult {
  const token = normalizeTechToken(skillName);
  if (!token || token.length < 2) {
    return { count: 0, projectIds: [], queryToken: skillName.trim() };
  }

  const published = projects.filter((p) => p.status === 'published');
  const matchedIds: string[] = [];

  for (const project of published) {
    const projectTokens = [
      ...(project.technologies || []),
      ...(project.primaryTechnologies || []),
    ].map(normalizeTechToken);

    const isMatch = projectTokens.some((pt) => {
      if (!pt) return false;
      if (pt === token) return true;
      // Only allow word-bounded match for tokens of >= 3 characters to prevent "c" or "ai" noise
      if (token.length >= 3 && pt.length >= 3) {
        const words = pt.split(' ');
        if (words.includes(token)) return true;
        if (token.includes(' ') && pt.includes(token)) return true;
      }
      return false;
    });

    if (isMatch && !matchedIds.includes(project.id)) {
      matchedIds.push(project.id);
    }
  }

  const searchToken = skillName
    .replace(/\(.*?\)/g, '')
    .replace(/\.js\b/gi, '')
    .replace(/\bAPIs\b/g, 'API')
    .trim();

  return {
    count: matchedIds.length,
    projectIds: matchedIds,
    queryToken: searchToken || skillName.trim(),
  };
}
