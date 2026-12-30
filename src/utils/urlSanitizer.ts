/**
 * Validates and normalizes external URLs to safe HTTP/HTTPS schemes only.
 * Rejects javascript:, data:, vbscript:, file:, or malformed URLs.
 */
export function sanitizeHttpUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Extracts a safe official LinkedIn embed iframe URL ONLY from recognized LinkedIn post URLs
 * containing an activity, ugcPost, or share URN/ID. Returns null otherwise.
 */
export function extractLinkedInEmbedUrl(rawPostUrl: unknown): string | null {
  const safeUrl = sanitizeHttpUrl(rawPostUrl);
  if (!safeUrl) return null;

  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
      return null;
    }

    const urnMatch = safeUrl.match(/urn:li:(activity|ugcPost|share):([0-9]{10,25})/);
    if (urnMatch) {
      return `https://www.linkedin.com/embed/feed/update/urn:li:${urnMatch[1]}:${urnMatch[2]}`;
    }

    const activityMatch = parsed.pathname.match(/activity-([0-9]{10,25})/);
    if (activityMatch) {
      return `https://www.linkedin.com/embed/feed/update/urn:li:activity:${activityMatch[1]}`;
    }

    return null;
  } catch {
    return null;
  }
}

export function isProfileRootUrl(rawUrl: unknown): boolean {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return true;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (host === 'github.com') {
      return parts.length < 2;
    }
    if (host === 'linkedin.com') {
      return parts.length === 0 || parts[0] === 'in';
    }
    return false;
  } catch {
    return true;
  }
}

export function isRealRepoUrl(rawUrl: unknown): boolean {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'github.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      return parts.length >= 2;
    }
    return true;
  } catch {
    return false;
  }
}


