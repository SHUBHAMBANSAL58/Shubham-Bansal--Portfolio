import crypto from 'node:crypto';
import type { CmsCertification, CmsExperience } from '../types/cms.ts';
import {
  parseLinkedinExport,
  type LinkedinExportParseResult,
  type SyncRecordTracking,
} from '../utils/syncEngine.ts';
import { sanitizeHttpUrl } from '../utils/urlSanitizer.ts';

// Official LinkedIn OAuth 2.0 endpoints (OpenID Connect sign-in)
const LINKEDIN_AUTHORIZE_URL = 'https://www.linkedin.com/oauth/v2/authorization';
const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken';
const LINKEDIN_USERINFO_URL = 'https://api.linkedin.com/v2/userinfo';
const LINKEDIN_CALLBACK_PATH = '/auth/linkedin/callback';

// Standard LinkedIn self-serve scopes (does NOT include full Positions/Certifications API)
const DEFAULT_LINKEDIN_SCOPES = 'openid profile email';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 200;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 200;

export const LINKEDIN_STATE_COOKIE = 'li_oauth_state_nonce';
export const LINKEDIN_SESSION_COOKIE = 'li_oauth_session';

interface PendingOAuthState {
  nonceHash: string;
  expiresAt: number;
}

interface LinkedinSessionEntry {
  accessToken: string;
  scopes: string[];
  connectedAt: string;
  expiresAt: number;
  profile?: {
    sub: string;
    name?: string;
    email?: string;
    picture?: string;
  };
}

const globalStore = globalThis as typeof globalThis & {
  __liOAuthStates?: Map<string, PendingOAuthState>;
  __liOAuthSessions?: Map<string, LinkedinSessionEntry>;
};

const pendingStates = (globalStore.__liOAuthStates ??= new Map());
const sessions = (globalStore.__liOAuthSessions ??= new Map());

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

export function isAllowedOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

export function getLinkedinRedirectUri(): string {
  return `${getAppUrl()}${LINKEDIN_CALLBACK_PATH}`;
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createLinkedinOAuthState(): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeLinkedinOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return (
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf)
  );
}

export function buildLinkedinAuthorizeUrl(state: string): string | null {
  const clientId = process.env['LINKEDIN_CLIENT_ID']?.trim();
  const clientSecret = process.env['LINKEDIN_CLIENT_SECRET']?.trim();

  // Do not start an OAuth flow that cannot complete its server-side code exchange.
  if (!clientId || !clientSecret) return null;

  const requestedScopes = process.env['LINKEDIN_SCOPES']?.trim() || DEFAULT_LINKEDIN_SCOPES;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: getLinkedinRedirectUri(),
    state,
    scope: requestedScopes,
  });
  return `${LINKEDIN_AUTHORIZE_URL}?${params.toString()}`;
}

export async function exchangeLinkedinCode(code: string): Promise<{
  accessToken: string;
  scopes: string[];
  expiresInSec: number;
  profile?: LinkedinSessionEntry['profile'];
}> {
  const clientId = process.env['LINKEDIN_CLIENT_ID']?.trim() || '';
  const clientSecret = process.env['LINKEDIN_CLIENT_SECRET']?.trim() || '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  const tokenResp = await fetch(LINKEDIN_TOKEN_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getLinkedinRedirectUri(),
      client_id: clientId,
      client_secret: clientSecret,
    }),
    signal: controller.signal,
  }).finally(() => clearTimeout(timeout));

  const tokenData = (await tokenResp.json().catch(() => ({}))) as {
    access_token?: string;
    scope?: string;
    expires_in?: number;
    error?: string;
    error_description?: string;
  };

  if (!tokenResp.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || `LinkedIn token exchange HTTP ${tokenResp.status}`);
  }

  const scopes = (tokenData.scope || '')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let profile: LinkedinSessionEntry['profile'];
  try {
    const infoController = new AbortController();
    const infoTimeout = setTimeout(() => infoController.abort(), 10000);
    const infoRes = await fetch(LINKEDIN_USERINFO_URL, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: infoController.signal,
    }).finally(() => clearTimeout(infoTimeout));
    if (infoRes.ok) {
      const info = (await infoRes.json()) as {
        sub?: string;
        name?: string;
        email?: string;
        picture?: string;
      };
      if (info.sub) {
        profile = {
          sub: String(info.sub),
          name: info.name ? String(info.name).slice(0, 160) : undefined,
          email: info.email ? String(info.email).slice(0, 200) : undefined,
          picture: sanitizeHttpUrl(info.picture || '') || undefined,
        };
      }
    }
  } catch {
    // Non-fatal: userinfo call failed; scopes remain honestly inspected
  }

  return {
    accessToken: tokenData.access_token,
    scopes,
    expiresInSec: Number(tokenData.expires_in) || 3600,
    profile,
  };
}

export function saveLinkedinSession(entry: Omit<LinkedinSessionEntry, 'expiresAt' | 'connectedAt'>, ttlSec?: number): string {
  const now = Date.now();
  for (const [key, item] of sessions.entries()) {
    if (item.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value;
    if (!oldest) break;
    sessions.delete(oldest);
  }
  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresMs = ttlSec ? Math.min(SESSION_TTL_MS, ttlSec * 1000) : SESSION_TTL_MS;
  sessions.set(sessionId, {
    ...entry,
    connectedAt: new Date(now).toISOString(),
    expiresAt: now + expiresMs,
  });
  return sessionId;
}

export function getLinkedinSession(sessionId: string | undefined): LinkedinSessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteLinkedinSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export interface LinkedinCapabilityStatus {
  mode: 'oauth_connected' | 'env_token_configured' | 'oauth_ready_not_connected' | 'export_and_manual_only';
  connected: boolean;
  oauthAppConfigured: boolean;
  envTokenConfigured: boolean;
  callbackUrl: string;
  profileUrl: string;
  scrapingDisabled: true;
  tokenSource: 'popup_session' | 'server_env' | 'none';
  connectedAt: string | null;
  expiresAt: string | null;
  profile: LinkedinSessionEntry['profile'] | null;
  grantedScopes: string[];
  permissions: {
    basicProfile: { granted: boolean; label: string; note: string };
    email: { granted: boolean; label: string; note: string };
    experienceApi: { granted: boolean; label: string; note: string };
    certificationsApi: { granted: boolean; label: string; note: string };
  };
  alternatives: {
    officialApi: string;
    accountDataExport: string;
    manualSourceLinking: string;
  };
  explanation: string;
}

export function getLinkedinStatus(sessionId: string | undefined): LinkedinCapabilityStatus {
  const oauthAppConfigured = Boolean(
    process.env['LINKEDIN_CLIENT_ID']?.trim() && process.env['LINKEDIN_CLIENT_SECRET']?.trim()
  );
  const envToken = process.env['LINKEDIN_ACCESS_TOKEN']?.trim();
  const envTokenConfigured = Boolean(envToken);
  const session = getLinkedinSession(sessionId);

  const activeScopes = session
    ? session.scopes
    : envTokenConfigured
    ? (process.env['LINKEDIN_SCOPES'] || '')
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const lowerScopes = new Set(activeScopes.map((s) => s.toLowerCase()));
  const hasBasicProfile = lowerScopes.has('openid') || lowerScopes.has('profile') || lowerScopes.has('r_liteprofile') || lowerScopes.has('r_basicprofile');
  const hasEmail = lowerScopes.has('email') || lowerScopes.has('r_emailaddress');
  // Standard LinkedIn self-serve apps do NOT receive r_fullprofile / experience / certification scopes
  const hasExperienceScope = lowerScopes.has('r_fullprofile') || lowerScopes.has('r_positions');
  const hasCertScope = lowerScopes.has('r_fullprofile') || lowerScopes.has('r_certifications');

  let mode: LinkedinCapabilityStatus['mode'] = 'export_and_manual_only';
  if (session) mode = 'oauth_connected';
  else if (envTokenConfigured) mode = 'env_token_configured';
  else if (oauthAppConfigured) mode = 'oauth_ready_not_connected';

  const explanation = session
    ? 'LinkedIn OAuth session is active. Only scopes explicitly granted by LinkedIn are marked active; experience and certifications require approved partner scopes or official CSV/JSON export import.'
    : envTokenConfigured
    ? 'A server-side LINKEDIN_ACCESS_TOKEN is present. Standard LinkedIn tokens usually only allow basic identity/email; use Export Import (Alternative B) for full experience and certifications unless partner scopes are verified.'
    : oauthAppConfigured
    ? 'LinkedIn OAuth credentials are configured. Connect your account to verify granted permissions, or upload your official LinkedIn data export (CSV/JSON) below.'
    : 'LinkedIn restricts personal experience, education, and certification feeds to approved partner programs. Scraping is disabled. Use Official OAuth (Alternative A when approved), Official LinkedIn Data Export CSV/JSON Import (Alternative B — recommended free method), or Manual Source Linking (Alternative C).';

  return {
    mode,
    connected: Boolean(session || envTokenConfigured),
    oauthAppConfigured,
    envTokenConfigured,
    callbackUrl: getLinkedinRedirectUri(),
    profileUrl: 'https://www.linkedin.com/in/shubham-bansal-600099424',
    scrapingDisabled: true,
    tokenSource: session ? 'popup_session' : envTokenConfigured ? 'server_env' : 'none',
    connectedAt: session?.connectedAt || null,
    expiresAt: session ? new Date(session.expiresAt).toISOString() : null,
    profile: session?.profile || null,
    grantedScopes: activeScopes,
    permissions: {
      basicProfile: {
        granted: Boolean((session || envTokenConfigured) && hasBasicProfile),
        label: 'Basic Identity (openid / profile)',
        note: hasBasicProfile
          ? 'Permitted by LinkedIn OAuth.'
          : 'Not currently granted. Requires OAuth connection with openid/profile scope.',
      },
      email: {
        granted: Boolean((session || envTokenConfigured) && hasEmail),
        label: 'Email Address',
        note: hasEmail
          ? 'Permitted by LinkedIn OAuth.'
          : 'Not currently granted.',
      },
      experienceApi: {
        granted: Boolean((session || envTokenConfigured) && hasExperienceScope),
        label: 'Positions / Experience API',
        note: hasExperienceScope
          ? 'Partner scope detected.'
          : 'Unavailable on standard LinkedIn apps. Existing records stay UNVERIFIED (never marked missing). Use CSV/JSON export import.',
      },
      certificationsApi: {
        granted: Boolean((session || envTokenConfigured) && hasCertScope),
        label: 'Certifications API',
        note: hasCertScope
          ? 'Partner scope detected.'
          : 'Unavailable on standard LinkedIn apps. Existing records stay UNVERIFIED (never marked missing). Use CSV/JSON export import.',
      },
    },
    alternatives: {
      officialApi: 'Alternative A: Approved LinkedIn OAuth 2.0 API (syncs only explicitly granted scopes).',
      accountDataExport: 'Alternative B: Official LinkedIn Data Export (Settings → Data Privacy → Get a copy of your data → Positions.csv / Certifications.csv or JSON).',
      manualSourceLinking: 'Alternative C: Manual source links in Experience, Certifications, and LinkedIn Posts tabs.',
    },
    explanation,
  };
}

export async function runPermittedLinkedinSync(sessionId: string | undefined) {
  const status = getLinkedinStatus(sessionId);
  const nowIso = new Date().toISOString();

  if (!status.connected) {
    return {
      ok: false,
      apiStatus: 'auth_failed' as const,
      isComplete: false,
      message: 'No active LinkedIn OAuth session or server token. Connect LinkedIn OAuth or import your official CSV/JSON export.',
      profile: null,
      unverifiedCategories: ['experiences', 'certifications'],
      checkedAt: nowIso,
    };
  }

  const session = getLinkedinSession(sessionId);
  const token = session?.accessToken || process.env['LINKEDIN_ACCESS_TOKEN']?.trim() || '';

  let freshProfile = session?.profile || null;
  if (token && status.permissions.basicProfile.granted) {
    try {
      const syncController = new AbortController();
      const syncTimeout = setTimeout(() => syncController.abort(), 10000);
      const res = await fetch(LINKEDIN_USERINFO_URL, {
        headers: { Authorization: `Bearer ${token}` },
        signal: syncController.signal,
      }).finally(() => clearTimeout(syncTimeout));
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          apiStatus: 'auth_failed' as const,
          isComplete: false,
          message: `LinkedIn returned HTTP ${res.status} (token expired or permission denied). Reconnect LinkedIn OAuth. No portfolio records were modified or marked missing.`,
          profile: null,
          unverifiedCategories: ['experiences', 'certifications'],
          checkedAt: nowIso,
        };
      }
      if (res.ok) {
        const info = (await res.json()) as {
          sub?: string;
          name?: string;
          email?: string;
          picture?: string;
        };
        if (info.sub) {
          freshProfile = {
            sub: String(info.sub),
            name: info.name ? String(info.name).slice(0, 160) : undefined,
            email: info.email ? String(info.email).slice(0, 200) : undefined,
            picture: sanitizeHttpUrl(info.picture || '') || undefined,
          };
        }
      }
    } catch {
      return {
        ok: false,
        apiStatus: 'network_failed' as const,
        isComplete: false,
        message: 'Network error contacting LinkedIn API. Existing records remain UNVERIFIED and untouched.',
        profile: null,
        unverifiedCategories: ['experiences', 'certifications'],
        checkedAt: nowIso,
      };
    }
  }

  const unverifiedCategories: string[] = [];
  if (!status.permissions.experienceApi.granted) unverifiedCategories.push('experiences');
  if (!status.permissions.certificationsApi.granted) unverifiedCategories.push('certifications');

  return {
    ok: true,
    apiStatus: unverifiedCategories.length > 0 ? ('permission_denied' as const) : ('success' as const),
    isComplete: unverifiedCategories.length === 0,
    message:
      unverifiedCategories.length > 0
        ? `Verified permitted LinkedIn identity. ${unverifiedCategories.join(' & ')} scopes are not granted on this app, so existing records remain UNVERIFIED (never marked missing). Use CSV/JSON export import to update them.`
        : 'LinkedIn sync completed for all granted scopes.',
    profile: freshProfile,
    grantedScopes: status.grantedScopes,
    unverifiedCategories,
    checkedAt: nowIso,
  };
}

export function previewLinkedinExportUpload(params: {
  filename: string;
  content: string;
  existingExperiences?: Array<CmsExperience & SyncRecordTracking>;
  existingCertifications?: Array<CmsCertification & SyncRecordTracking>;
}): LinkedinExportParseResult {
  return parseLinkedinExport({
    filename: params.filename,
    content: params.content,
    existingExperiences: Array.isArray(params.existingExperiences) ? params.existingExperiences : [],
    existingCertifications: Array.isArray(params.existingCertifications) ? params.existingCertifications : [],
  });
}

export function renderLinkedinCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: 'linkedin' }
    : { type: 'OAUTH_AUTH_ERROR', provider: 'linkedin', error: errorMessage || 'LinkedIn authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'LinkedIn connected successfully. This window will close automatically.'
    : 'LinkedIn authentication failed. You can close this window and retry.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>LinkedIn OAuth Callback</title></head>
  <body style="font-family:system-ui,sans-serif;padding:2rem;background:#030712;color:#e2e8f0">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/admin/integrations';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
