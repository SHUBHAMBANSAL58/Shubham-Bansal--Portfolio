import type { CmsProject } from '../types/cms';

const INTENT_SYNONYMS: Record<string, readonly string[]> = {
  ai: ['artificial intelligence', 'gemini', 'ml', 'machine learning', 'llm', 'smart', 'career', 'recommendation', 'agent'],
  frontend: ['ui', 'react', 'tailwind', 'css', 'html', 'responsive', 'interface', 'web'],
  backend: ['api', 'node', 'express', 'server', 'rest', 'firebase', 'auth', 'database'],
  database: ['mongodb', 'sqlite', 'sql', 'firestore', 'storage', 'schema', 'persistence'],
  ecommerce: ['store', 'shop', 'cart', 'checkout', 'marketplace', 'product', 'commerce', 'payment'],
  productivity: ['kanban', 'task', 'agile', 'board', 'workflow', 'project management', 'pm'],
  career: ['resume', 'ats', 'job', 'skills', 'skillsync', 'interview'],
  safety: ['recall', 'inventory', 'tracenest', 'tracking'],
  quiz: ['learning', 'assessment', 'quizverse', 'education', 'multiplayer'],
  climate: ['weather', 'air quality', 'aethergrid', 'earth', 'environment', 'risk'],
  portfolio: ['personal', 'showcase', 'developer', 'three.js', 'webgl'],
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'show', 'me', 'find', 'projects', 'project', 'built',
  'with', 'using', 'that', 'uses', 'for', 'and', 'or', 'in', 'of', 'to', 'on', 'his', 'any',
]);

export interface SemanticProjectMatch {
  project: CmsProject;
  score: number;
  matchedTerms: string[];
}

export function extractSemanticTokens(rawQuery: string): string[] {
  const cleaned = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9.+#\s-]/g, ' ')
    .trim();
  if (!cleaned) return [];

  const tokens = cleaned
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
  return tokens.length > 0 ? Array.from(new Set(tokens)) : cleaned.split(/\s+/).filter(Boolean);
}

export function semanticRankProjects(
  projects: readonly CmsProject[],
  rawQuery: string
): SemanticProjectMatch[] {
  const cleanQuery = rawQuery.trim().toLowerCase();
  if (!cleanQuery) {
    return projects.map((project) => ({ project, score: 1, matchedTerms: [] }));
  }

  const tokens = extractSemanticTokens(cleanQuery);
  const expandedByToken = tokens.map((token) => {
    const expansions = new Set<string>([token]);
    for (const [key, list] of Object.entries(INTENT_SYNONYMS)) {
      if (token === key || list.some((w) => w === token || (token.length >= 3 && w.includes(token)))) {
        expansions.add(key);
        for (const item of list) expansions.add(item);
      }
    }
    return { token, expansions: Array.from(expansions) };
  });

  const matches: SemanticProjectMatch[] = [];

  for (const project of projects) {
    const title = (project.title || '').toLowerCase();
    const tagline = (project.tagline || '').toLowerCase();
    const techs = (project.technologies || []).map((t) => t.toLowerCase());
    const category = (project.category || '').toLowerCase();
    const body = [
      project.description || '',
      ...(project.features || []),
      ...(project.highlights || []),
      project.timeline || '',
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    const matchedTerms = new Set<string>();

    if (title.includes(cleanQuery)) {
      score += 18;
      matchedTerms.add(project.title);
    } else if (tagline.includes(cleanQuery)) {
      score += 10;
    }

    for (const { token, expansions } of expandedByToken) {
      let tokenMatched = false;
      if (title.includes(token)) {
        score += 10;
        tokenMatched = true;
        matchedTerms.add(token);
      }
      if (techs.some((t) => t.includes(token))) {
        score += 9;
        tokenMatched = true;
        matchedTerms.add(token);
      }
      if (category.includes(token)) {
        score += 6;
        tokenMatched = true;
        matchedTerms.add(token);
      }
      if (tagline.includes(token)) {
        score += 5;
        tokenMatched = true;
        matchedTerms.add(token);
      }
      if (body.includes(token)) {
        score += 3;
        tokenMatched = true;
        matchedTerms.add(token);
      }

      if (!tokenMatched) {
        for (const syn of expansions) {
          if (syn === token) continue;
          if (title.includes(syn) || techs.some((t) => t.includes(syn))) {
            score += 5;
            matchedTerms.add(syn);
            break;
          }
          if (tagline.includes(syn) || body.includes(syn) || category.includes(syn)) {
            score += 2.5;
            matchedTerms.add(syn);
            break;
          }
        }
      }
    }

    if (score > 0) {
      matches.push({
        project,
        score: Number(score.toFixed(2)),
        matchedTerms: Array.from(matchedTerms).slice(0, 4),
      });
    }
  }

  return matches.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.project.featured) - Number(a.project.featured) ||
      a.project.displayOrder - b.project.displayOrder
  );
}
