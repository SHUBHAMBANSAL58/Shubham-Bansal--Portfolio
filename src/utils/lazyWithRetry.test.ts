import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRetryImporter, isDynamicImportError } from './lazyWithRetry.ts';

describe('isDynamicImportError', () => {
  it('detects Chromium, Vite, Safari, and Firefox module fetch errors', () => {
    assert.equal(
      isDynamicImportError(
        new TypeError('Failed to fetch dynamically imported module: https://example.com/src/components/admin/AdminDashboard.tsx')
      ),
      true
    );
    assert.equal(
      isDynamicImportError(new Error('Importing a module script failed.')),
      true
    );
    assert.equal(
      isDynamicImportError(new Error('error loading dynamically imported module')),
      true
    );
    assert.equal(
      isDynamicImportError(new Error('Loading chunk 42 failed.')),
      true
    );
  });

  it('returns false for standard application runtime errors', () => {
    assert.equal(isDynamicImportError(new TypeError('Cannot read properties of undefined')), false);
    assert.equal(isDynamicImportError(new Error('Network timeout')), false);
    assert.equal(isDynamicImportError(null), false);
  });
});

describe('createRetryImporter', () => {
  it('retries transient dynamic import errors and succeeds', async () => {
    let attempts = 0;
    const delays: number[] = [];
    const load = createRetryImporter(
      async () => {
        attempts += 1;
        if (attempts < 2) {
          throw new TypeError('Failed to fetch dynamically imported module: /AdminDashboard.tsx');
        }
        return { default: 'ok' };
      },
      {
        maxRetries: 2,
        retryDelayMs: 100,
        delayFn: async (ms) => {
          delays.push(ms);
        },
      }
    );

    const res = await load();
    assert.deepEqual(res, { default: 'ok' });
    assert.equal(attempts, 2);
    assert.deepEqual(delays, [100]);
  });

  it('does not retry non-module runtime errors', async () => {
    let attempts = 0;
    const load = createRetryImporter(
      async () => {
        attempts += 1;
        throw new Error('Syntax or runtime failure');
      },
      {
        maxRetries: 2,
        delayFn: async () => {},
      }
    );

    await assert.rejects(() => load(), /Syntax or runtime failure/);
    assert.equal(attempts, 1);
  });

  it('rethrows after exhausting retries when reload guard returns false', async () => {
    let attempts = 0;
    let reloaded = false;
    const load = createRetryImporter(
      async () => {
        attempts += 1;
        throw new TypeError('Failed to fetch dynamically imported module: /AdminDashboard.tsx');
      },
      {
        maxRetries: 2,
        retryDelayMs: 50,
        delayFn: async () => {},
        shouldReloadOnStale: () => false,
        onReload: () => {
          reloaded = true;
        },
      }
    );

    await assert.rejects(() => load(), /Failed to fetch dynamically imported module/);
    assert.equal(attempts, 3);
    assert.equal(reloaded, false);
  });
});
