import { sanitizeHttpUrl } from './urlSanitizer';

export const DEFAULT_IMAGE_CACHE_LIMIT = 64;

export interface ImageCacheEntry {
  url: string;
  status: 'loading' | 'loaded' | 'error';
  lastAccessedAt: number;
}

/**
 * Validates whether an image URL is safe to preload (local root-relative assets
 * or sanitized http/https URLs). Rejects javascript:, data:text/html, etc.
 */
export function resolveSafePreloadUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}

/**
 * Pure LRU-bounded image preload cache adapted for flicker-free project galleries.
 * Safe to instantiate in both browser and Node unit-test environments.
 */
export class BoundedImageCache {
  private readonly maxEntries: number;
  private readonly entries = new Map<string, ImageCacheEntry>();
  private readonly inFlight = new Map<string, Promise<boolean>>();

  constructor(maxEntries = DEFAULT_IMAGE_CACHE_LIMIT) {
    this.maxEntries = Math.max(4, Math.floor(maxEntries));
  }

  get size(): number {
    return this.entries.size;
  }

  getStatus(rawUrl: string | null | undefined): ImageCacheEntry['status'] | 'miss' {
    const safeUrl = resolveSafePreloadUrl(rawUrl);
    if (!safeUrl) return 'miss';
    const existing = this.entries.get(safeUrl);
    if (!existing) return 'miss';
    existing.lastAccessedAt = Date.now();
    // Refresh insertion order for O(1) LRU eviction
    this.entries.delete(safeUrl);
    this.entries.set(safeUrl, existing);
    return existing.status;
  }

  markStatus(rawUrl: string | null | undefined, status: ImageCacheEntry['status']): boolean {
    const safeUrl = resolveSafePreloadUrl(rawUrl);
    if (!safeUrl) return false;

    if (this.entries.has(safeUrl)) {
      this.entries.delete(safeUrl);
    } else if (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey !== undefined) {
        this.entries.delete(oldestKey);
      }
    }

    this.entries.set(safeUrl, {
      url: safeUrl,
      status,
      lastAccessedAt: Date.now(),
    });
    return true;
  }

  preload(rawUrl: string | null | undefined): Promise<boolean> {
    const safeUrl = resolveSafePreloadUrl(rawUrl);
    if (!safeUrl) return Promise.resolve(false);

    const status = this.getStatus(safeUrl);
    if (status === 'loaded') return Promise.resolve(true);
    if (status === 'error') return Promise.resolve(false);

    const active = this.inFlight.get(safeUrl);
    if (active) return active;

    if (typeof Image === 'undefined') {
      this.markStatus(safeUrl, 'loaded');
      return Promise.resolve(true);
    }

    this.markStatus(safeUrl, 'loading');

    const promise = new Promise<boolean>((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      const cleanup = (ok: boolean) => {
        img.onload = null;
        img.onerror = null;
        this.inFlight.delete(safeUrl);
        this.markStatus(safeUrl, ok ? 'loaded' : 'error');
        resolve(ok);
      };
      img.onload = () => cleanup(true);
      img.onerror = () => cleanup(false);
      img.src = safeUrl;
    });

    this.inFlight.set(safeUrl, promise);
    return promise;
  }

  preloadMany(urls: readonly (string | null | undefined)[]): Promise<boolean[]> {
    const unique: string[] = [];
    for (const raw of urls) {
      const safe = resolveSafePreloadUrl(raw);
      if (safe && !unique.includes(safe)) unique.push(safe);
    }
    return Promise.all(unique.map((u) => this.preload(u)));
  }

  clear(): void {
    this.entries.clear();
    this.inFlight.clear();
  }
}

export const portfolioImageCache = new BoundedImageCache(DEFAULT_IMAGE_CACHE_LIMIT);
