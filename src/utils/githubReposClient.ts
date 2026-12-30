import type { NormalizedGithubRepo } from '../types/cms';

export interface GithubReposApiResponse {
  repos?: NormalizedGithubRepo[];
  status?: string;
  isComplete?: boolean;
  pagesFetched?: number;
  lastSyncedAt?: string;
  [key: string]: unknown;
}

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;

let cachedResponse: GithubReposApiResponse | null = null;
let cachedAtMs = 0;
let inflightPromise: Promise<GithubReposApiResponse | null> | null = null;

/**
 * Fetches /api/github/repos once and shares both the in-flight promise
 * and short-lived cached response across sections to prevent duplicate calls.
 */
export function fetchGithubReposShared(force = false): Promise<GithubReposApiResponse | null> {
  const now = Date.now();
  if (!force && cachedResponse && now - cachedAtMs < CLIENT_CACHE_TTL_MS) {
    return Promise.resolve(cachedResponse);
  }
  if (!force && inflightPromise) {
    return inflightPromise;
  }

  const req = fetch('/api/github/repos')
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as GithubReposApiResponse;
      if (data && Array.isArray(data.repos)) {
        cachedResponse = data;
        cachedAtMs = Date.now();
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      if (inflightPromise === req) {
        inflightPromise = null;
      }
    });

  inflightPromise = req;
  return req;
}

export function resetGithubReposClientCacheForTests(): void {
  cachedResponse = null;
  cachedAtMs = 0;
  inflightPromise = null;
}
