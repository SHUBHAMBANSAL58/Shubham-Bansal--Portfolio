import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLinkedinAuthorizeUrl,
  consumeLinkedinOAuthState,
  createLinkedinOAuthState,
  getLinkedinRedirectUri,
  parseCookieHeader,
} from './linkedinSync';

test('LinkedIn OAuth URL is unavailable unless both app credentials are configured', () => {
  const previousClientId = process.env['LINKEDIN_CLIENT_ID'];
  const previousClientSecret = process.env['LINKEDIN_CLIENT_SECRET'];

  try {
    process.env['LINKEDIN_CLIENT_ID'] = 'test-client-id';
    delete process.env['LINKEDIN_CLIENT_SECRET'];
    assert.equal(buildLinkedinAuthorizeUrl('test-state'), null);

    process.env['LINKEDIN_CLIENT_SECRET'] = 'test-client-secret';
    const authorizeUrl = buildLinkedinAuthorizeUrl('test-state');
    assert.ok(authorizeUrl);

    const parsed = new URL(authorizeUrl);
    assert.equal(parsed.origin, 'https://www.linkedin.com');
    assert.equal(parsed.pathname, '/oauth/v2/authorization');
    assert.equal(parsed.searchParams.get('client_id'), 'test-client-id');
    assert.equal(parsed.searchParams.get('state'), 'test-state');
    assert.equal(parsed.searchParams.get('redirect_uri'), getLinkedinRedirectUri());
  } finally {
    if (previousClientId === undefined) delete process.env['LINKEDIN_CLIENT_ID'];
    else process.env['LINKEDIN_CLIENT_ID'] = previousClientId;

    if (previousClientSecret === undefined) delete process.env['LINKEDIN_CLIENT_SECRET'];
    else process.env['LINKEDIN_CLIENT_SECRET'] = previousClientSecret;
  }
});

test('LinkedIn OAuth state is single-use and rejects a mismatched nonce', () => {
  const { state, nonce } = createLinkedinOAuthState();

  assert.equal(consumeLinkedinOAuthState(state, 'wrong-nonce'), false);
  assert.equal(consumeLinkedinOAuthState(state, nonce), false);

  const second = createLinkedinOAuthState();
  assert.equal(consumeLinkedinOAuthState(second.state, second.nonce), true);
  assert.equal(consumeLinkedinOAuthState(second.state, second.nonce), false);
});

test('LinkedIn cookie parser handles encoded values and ignores malformed fragments', () => {
  assert.deepEqual(parseCookieHeader('a=one%20two; malformed; b=x%3Dy'), {
    a: 'one two',
    b: 'x=y',
  });
});
