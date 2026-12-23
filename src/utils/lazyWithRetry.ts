import React, { lazy, type ComponentType } from 'react';

const RELOAD_GUARD_PREFIX = 'sb_lazy_reload_v1_';

/**
 * Detects browser dynamic-import / stale-chunk errors caused by server restarts,
 * Vite dependency re-optimization, or transient preview network blips.
 */
export function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : String(error);

  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed|Failed to load module script/i.test(
    message
  );
}

export interface RetryImporterOptions {
  maxRetries?: number;
  retryDelayMs?: number;
  delayFn?: (ms: number) => Promise<void>;
  shouldReloadOnStale?: () => boolean;
  onReload?: () => void;
}

const defaultDelay = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * Pure retry wrapper around dynamic module loaders. Retries transient failures
 * with a short backoff and optionally triggers a guarded one-time reload when
 * a stale module bundle is detected.
 */
export function createRetryImporter<T>(
  importer: () => Promise<T>,
  options: RetryImporterOptions = {}
): () => Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const retryDelayMs = options.retryDelayMs ?? 250;
  const delayFn = options.delayFn ?? defaultDelay;

  return async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (!isDynamicImportError(err) || attempt === maxRetries) {
          break;
        }
        await delayFn(retryDelayMs * (attempt + 1));
      }
    }

    if (
      isDynamicImportError(lastError) &&
      options.shouldReloadOnStale &&
      options.shouldReloadOnStale()
    ) {
      options.onReload?.();
      // Keep the Promise pending briefly while the browser reloads cleanly
      return new Promise<T>(() => {});
    }

    throw lastError;
  };
}

function canAttemptSessionReload(cacheKey: string): boolean {
  if (typeof window === 'undefined' || !window.sessionStorage) return false;
  const storageKey = `${RELOAD_GUARD_PREFIX}${cacheKey}`;
  try {
    const prev = window.sessionStorage.getItem(storageKey);
    const now = Date.now();
    // Allow at most one automatic reload per 30 seconds for a given lazy module
    if (prev && now - Number(prev) < 30_000) {
      return false;
    }
    window.sessionStorage.setItem(storageKey, String(now));
    return true;
  } catch {
    return false;
  }
}

export function clearLazyReloadGuard(cacheKey?: string): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    if (cacheKey) {
      window.sessionStorage.removeItem(`${RELOAD_GUARD_PREFIX}${cacheKey}`);
      return;
    }
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(RELOAD_GUARD_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Drop-in replacement for React.lazy that automatically retries transient
 * dynamic-import failures and performs a single guarded reload if a dev/prod
 * bundle changed mid-session.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  cacheKey: string
): React.LazyExoticComponent<T> {
  return lazy(
    createRetryImporter(
      async () => {
        const mod = await importer();
        clearLazyReloadGuard(cacheKey);
        return mod;
      },
      {
        maxRetries: 3,
        retryDelayMs: 350,
        shouldReloadOnStale: () => canAttemptSessionReload(cacheKey),
        onReload: () => {
          if (typeof window !== 'undefined') {
            window.location.reload();
          }
        },
      }
    )
  );
}
