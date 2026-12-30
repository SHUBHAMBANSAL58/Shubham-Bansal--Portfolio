import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getGitHubLinkCopy, isGitHubProfileOnlyUrl } from './githubLinkLabel.ts';

describe('githubLinkLabel', () => {
  it('identifies GitHub profile-only URLs accurately', () => {
    assert.equal(isGitHubProfileOnlyUrl('https://github.com/SHUBHAMBANSAL58'), true);
    assert.equal(isGitHubProfileOnlyUrl('https://github.com/SHUBHAMBANSAL58/'), true);
    assert.equal(isGitHubProfileOnlyUrl('https://www.github.com/SHUBHAMBANSAL58?tab=repositories'), true);
  });

  it('returns false for specific repository URLs and invalid inputs', () => {
    assert.equal(isGitHubProfileOnlyUrl('https://github.com/SHUBHAMBANSAL58/SKILLSYNC-AI'), false);
    assert.equal(isGitHubProfileOnlyUrl('https://github.com/SHUBHAMBANSAL58/AETHERGRID/'), false);
    assert.equal(isGitHubProfileOnlyUrl('https://example.com/user'), false);
    assert.equal(isGitHubProfileOnlyUrl(''), false);
    assert.equal(isGitHubProfileOnlyUrl(undefined), false);
  });

  it('returns honest labels for profile vs repo URLs', () => {
    const profileCopy = getGitHubLinkCopy('https://github.com/SHUBHAMBANSAL58');
    assert.equal(profileCopy.isProfileOnly, true);
    assert.equal(profileCopy.buttonLabel, 'GitHub Profile');
    assert.equal(profileCopy.shortLabel, 'Profile');
    assert.equal(profileCopy.statusBadge, 'Profile');

    const repoCopy = getGitHubLinkCopy('https://github.com/SHUBHAMBANSAL58/TRACENEST');
    assert.equal(repoCopy.isProfileOnly, false);
    assert.equal(repoCopy.buttonLabel, 'View Repository');
    assert.equal(repoCopy.shortLabel, 'Repo');
    assert.equal(repoCopy.statusBadge, 'Repo');
  });
});
