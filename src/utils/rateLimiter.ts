/**
 * In-process sliding-window rate limiter for Express API endpoints.
 * Tracks per-client request timestamps and caps its memory footprint.
 *
 * Note: limits are per server process. They are not a distributed quota
 * across multiple instances and reset when a process restarts.
 */

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface TrustedClientAddress {
  ip?: string | null;
  socket?: {
    remoteAddress?: string | null;
  } | null;
}

/**
 * Use Express's resolved client IP. Do not read X-Forwarded-For directly:
 * Express resolves that header according to the configured trusted-proxy chain.
 */
export function getTrustedClientKey(request: TrustedClientAddress): string {
  const resolvedIp = request.ip?.trim();
  if (resolvedIp) return resolvedIp;

  const remoteAddress = request.socket?.remoteAddress?.trim();
  return remoteAddress || 'unknown';
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxBuckets: number;
  private readonly buckets: Map<string, number[]> = new Map();

  constructor(maxRequests: number, windowMs: number, maxBuckets = 5_000) {
    this.maxRequests = Math.max(1, Math.floor(Number.isFinite(maxRequests) ? maxRequests : 1));
    this.windowMs = Math.max(1_000, Math.floor(Number.isFinite(windowMs) ? windowMs : 60_000));
    this.maxBuckets = Math.max(1, Math.floor(Number.isFinite(maxBuckets) ? maxBuckets : 5_000));
  }

  public check(key: string, now: number = Date.now()): RateLimitDecision {
    const safeKey = key.trim() || 'anonymous';
    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(safeKey) ?? [];
    const recent = existing.filter((timestamp) => timestamp > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldestActive = recent[0] ?? now;
      const retryAfterMs = Math.max(1_000, oldestActive + this.windowMs - now);
      this.storeBucket(safeKey, recent, now);

      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1_000),
      };
    }

    recent.push(now);
    this.storeBucket(safeKey, recent, now);

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }

  private storeBucket(key: string, timestamps: number[], now: number): void {
    // Refresh insertion order so the oldest entry is the least recently used.
    this.buckets.delete(key);
    this.buckets.set(key, timestamps);

    if (this.buckets.size <= this.maxBuckets) return;

    this.prune(now);

    // Stale buckets are removed first. If all entries are still active, cap
    // memory by evicting the least-recently-used buckets.
    while (this.buckets.size > this.maxBuckets) {
      const oldestKey = this.buckets.keys().next().value;
      if (typeof oldestKey !== 'string') break;
      this.buckets.delete(oldestKey);
    }
  }

  public prune(now: number = Date.now()): number {
    const cutoff = now - this.windowMs;
    let removed = 0;

    for (const [key, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((timestamp) => timestamp > cutoff);
      if (active.length === 0) {
        this.buckets.delete(key);
        removed++;
      } else {
        this.buckets.set(key, active);
      }
    }

    return removed;
  }

  public getBucketCount(): number {
    return this.buckets.size;
  }
}
