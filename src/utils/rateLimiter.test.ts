import test from 'node:test';
import assert from 'node:assert/strict';
import { getTrustedClientKey, SlidingWindowRateLimiter } from './rateLimiter';

test('SlidingWindowRateLimiter allows requests up to limit and blocks excess', () => {
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  const t0 = 1_000_000;

  const r1 = limiter.check('127.0.0.1', t0);
  const r2 = limiter.check('127.0.0.1', t0 + 100);
  const r3 = limiter.check('127.0.0.1', t0 + 200);
  const r4 = limiter.check('127.0.0.1', t0 + 300);

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 2);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 1);
  assert.equal(r3.allowed, true);
  assert.equal(r3.remaining, 0);
  assert.equal(r4.allowed, false);
  assert.equal(r4.remaining, 0);
  assert.ok(r4.retryAfterSeconds >= 1);
});

test('SlidingWindowRateLimiter isolates keys and resets after window expires', () => {
  const limiter = new SlidingWindowRateLimiter(2, 10_000);
  const t0 = 2_000_000;

  assert.equal(limiter.check('client-a', t0).allowed, true);
  assert.equal(limiter.check('client-a', t0 + 500).allowed, true);
  assert.equal(limiter.check('client-a', t0 + 600).allowed, false);

  // Separate client key remains unaffected.
  assert.equal(limiter.check('client-b', t0 + 600).allowed, true);

  // After window expires, client-a is allowed again.
  assert.equal(limiter.check('client-a', t0 + 10_501).allowed, true);
});

test('SlidingWindowRateLimiter prune removes expired buckets', () => {
  const limiter = new SlidingWindowRateLimiter(2, 5_000);
  const t0 = 5_000_000;

  limiter.check('stale-ip', t0);
  limiter.check('active-ip', t0 + 4_000);
  assert.equal(limiter.getBucketCount(), 2);

  const pruned = limiter.prune(t0 + 6_000);
  assert.equal(pruned, 1);
  assert.equal(limiter.getBucketCount(), 1);
});

test('SlidingWindowRateLimiter keeps its bucket map under the configured cap', () => {
  const limiter = new SlidingWindowRateLimiter(2, 60_000, 3);
  const t0 = 6_000_000;

  for (let index = 0; index < 20; index++) {
    limiter.check(`client-${index}`, t0 + index);
  }

  assert.equal(limiter.getBucketCount(), 3);
});

test('getTrustedClientKey prefers the IP resolved by Express', () => {
  assert.equal(
    getTrustedClientKey({
      ip: '203.0.113.10',
      socket: { remoteAddress: '10.0.0.5' },
    }),
    '203.0.113.10'
  );
});

test('getTrustedClientKey falls back to the socket address and then unknown', () => {
  assert.equal(
    getTrustedClientKey({ ip: '  ', socket: { remoteAddress: '10.0.0.5' } }),
    '10.0.0.5'
  );
  assert.equal(getTrustedClientKey({}), 'unknown');
});
