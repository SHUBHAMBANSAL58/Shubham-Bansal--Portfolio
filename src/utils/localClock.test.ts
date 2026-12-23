import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDeveloperLocalTime } from './localClock.ts';

describe('formatDeveloperLocalTime', () => {
  it('formats a UTC timestamp into exact IST wall-clock time', () => {
    // 2026-12-20T08:30:00Z === 02:00 PM IST (UTC+5:30)
    const sample = new Date('2026-12-20T08:30:00Z');
    const out = formatDeveloperLocalTime(sample, 'Asia/Kolkata');
    assert.ok(out.includes('02:00'), `Expected 02:00 in "${out}"`);
    assert.ok(out.includes('PM'), `Expected PM in "${out}"`);
    assert.ok(out.endsWith('IST'), `Expected IST suffix in "${out}"`);
  });

  it('returns empty string cleanly on invalid time zone', () => {
    const sample = new Date('2026-12-20T08:30:00Z');
    assert.equal(formatDeveloperLocalTime(sample, 'Invalid/Zone_XYZ'), '');
  });
});
