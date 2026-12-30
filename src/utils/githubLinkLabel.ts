export interface GitHubLinkCopy {
  isProfileOnly: boolean;
  shortLabel: string;
  buttonLabel: string;
  statusBadge: string;
  modalFooterLabel: string;
  cursorLabel: string;
  titlePrefix: string;
  ariaDescriptor: string;
}

/**
 * Returns true when a URL points to a GitHub user/org profile root rather than
 * a specific repository (e.g. `https://github.com/SHUBHAMBANSAL58`).
 */
export function isGitHubProfileOnlyUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host !== 'github.com') return false;
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments.length === 1;
  } catch {
    return false;
  }
}

export function getGitHubLinkCopy(url: string | undefined | null): GitHubLinkCopy {
  if (isGitHubProfileOnlyUrl(url)) {
    return {
      isProfileOnly: true,
      shortLabel: 'Profile',
      buttonLabel: 'GitHub Profile',
      statusBadge: 'Profile',
      modalFooterLabel: 'Open GitHub Profile',
      cursorLabel: 'PROFILE',
      titlePrefix: 'Open GitHub Profile',
      ariaDescriptor: 'GitHub profile',
    };
  }
  return {
    isProfileOnly: false,
    shortLabel: 'Repo',
    buttonLabel: 'View Repository',
    statusBadge: 'Repo',
    modalFooterLabel: 'Explore Code on GitHub',
    cursorLabel: 'REPO',
    titlePrefix: 'View Repository',
    ariaDescriptor: 'GitHub repository',
  };
}
