import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BoundedImageCache, resolveSafePreloadUrl } from './imageCache';

describe('BoundedImageCache', () => {
  it('allows local root-relative paths and valid https URLs, rejects unsafe schemes', () => {
    assert.equal(resolveSafePreloadUrl('/assets/aistudio/photo.jpg'), '/assets/aistudio/photo.jpg');
    assert.equal(resolveSafePreloadUrl('https://example.com/img.png'), 'https://example.com/img.png');
    assert.equal(resolveSafePreloadUrl('//evil.example/x.png'), null);
    assert.equal(resolveSafePreloadUrl('javascript:alert(1)'), null);
    assert.equal(resolveSafePreloadUrl('   '), null);
  });

  it('evicts the least-recently-used entry when capacity is reached', () => {
    const cache = new BoundedImageCache(4);
    cache.markStatus('/a.png', 'loaded');
    cache.markStatus('/b.png', 'loaded');
    cache.markStatus('/c.png', 'loaded');
    cache.markStatus('/d.png', 'loaded');
    // Touch /a.png so /b.png becomes oldest
    assert.equal(cache.getStatus('/a.png'), 'loaded');
    cache.markStatus('/e.png', 'loaded');

    assert.equal(cache.size, 4);
    assert.equal(cache.getStatus('/b.png'), 'miss');
    assert.equal(cache.getStatus('/a.png'), 'loaded');
    assert.equal(cache.getStatus('/e.png'), 'loaded');
  });

  it('returns false cleanly on preload for invalid URLs', async () => {
    const cache = new BoundedImageCache(4);
    const ok = await cache.preload('javascript:void(0)');
    assert.equal(ok, false);
    assert.equal(cache.size, 0);
  });
});
