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

const CONVERSATIONAL_PREFIX = /^(show|find|list|get|which|what|give|any)\b/i;

function hasWholeWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(text);
}

export function semanticRankProjects(
  projects: readonly CmsProject[],
  rawQuery: string
): SemanticProjectMatch[] {
  const cleanQuery = rawQuery.trim().toLowerCase();
  if (!cleanQuery) {
    return projects.map((project) => ({ project, score: 1, matchedTerms: [] }));
  }

  const isConversational = CONVERSATIONAL_PREFIX.test(cleanQuery);
  const rawTokens = cleanQuery
    .replace(/[^a-z0-9.+#\s-]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);
  const semanticTokens = extractSemanticTokens(cleanQuery);
  const tokens =
    !isConversational && rawTokens.length >= 2 && rawTokens.length <= 3
      ? Array.from(new Set(rawTokens))
      : semanticTokens;

  const expandedByToken = tokens.map((token) => {
    const expansions = new Set<string>([token]);
    for (const [key, list] of Object.entries(INTENT_SYNONYMS)) {
      if (token === key || list.some((w) => w === token || hasWholeWord(w, token))) {
        expansions.add(key);
        for (const item of list) expansions.add(item);
      }
    }
    return { token, expansions: Array.from(expansions) };
  });

  const minTokensRequired =
    !isConversational && tokens.length >= 2 ? Math.ceil(tokens.length * 0.65) : 1;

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

    const exactPhraseInTitle = title.includes(cleanQuery);
    const exactPhraseInTagline = tagline.includes(cleanQuery);
    const exactPhraseInBody =
      cleanQuery.includes(' ') &&
      (category.includes(cleanQuery) || body.includes(cleanQuery) || techs.some((t) => t.includes(cleanQuery)));

    let score = 0;
    let matchedTokenCount = 0;
    const matchedTerms = new Set<string>();

    if (exactPhraseInTitle) {
      score += 18;
      matchedTerms.add(project.title);
    } else if (exactPhraseInTagline) {
      score += 10;
    } else if (exactPhraseInBody) {
      score += 6;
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
      if (hasWholeWord(body, token) || (token.length >= 4 && body.includes(token))) {
        score += 3;
        tokenMatched = true;
        matchedTerms.add(token);
      }

      const isExactSynonymEntry =
        Object.prototype.hasOwnProperty.call(INTENT_SYNONYMS, token) ||
        Object.values(INTENT_SYNONYMS).some((list) => list.includes(token));
      if (!tokenMatched && (isConversational || tokens.length === 1 || isExactSynonymEntry)) {
        for (const syn of expansions) {
          if (syn === token) continue;
          if (title.includes(syn) || techs.some((t) => t.includes(syn))) {
            score += 5;
            tokenMatched = true;
            matchedTerms.add(syn);
            break;
          }
          if (tagline.includes(syn) || body.includes(syn) || category.includes(syn)) {
            score += 2.5;
            tokenMatched = true;
            matchedTerms.add(syn);
            break;
          }
        }
      }

      if (tokenMatched) {
        matchedTokenCount += 1;
      }
    }

    const passesPrecision =
      exactPhraseInTitle ||
      exactPhraseInTagline ||
      exactPhraseInBody ||
      matchedTokenCount >= minTokensRequired;

    if (score > 0 && passesPrecision) {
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
