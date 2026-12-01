/**
 * Pure sliding-window in-memory rate limiter for Express API endpoints.
 * Keeps per-key request timestamps inside a bounded rolling window.
 */

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly buckets: Map<string, number[]> = new Map();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = Math.max(1, maxRequests);
    this.windowMs = Math.max(1000, windowMs);
  }

  public check(key: string, now: number = Date.now()): RateLimitDecision {
    const safeKey = key.trim() || 'anonymous';
    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(safeKey) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldestActive = recent[0] ?? now;
      const retryAfterMs = Math.max(1000, oldestActive + this.windowMs - now);
      this.buckets.set(safeKey, recent);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    recent.push(now);
    this.buckets.set(safeKey, recent);

    // Prevent unbounded growth by pruning stale buckets when map grows large
    if (this.buckets.size > 500) {
      this.prune(now);
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }

  public prune(now: number = Date.now()): number {
    const cutoff = now - this.windowMs;
    let removed = 0;
    for (const [k, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.buckets.delete(k);
        removed++;
      } else {
        this.buckets.set(k, active);
      }
    }
    return removed;
  }

  public getBucketCount(): number {
    return this.buckets.size;
  }
}
