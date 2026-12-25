import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs/promises';
import { existsSync } from 'fs';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { optionalAuth, requireAdmin, AuthRequest } from './src/middleware/auth.ts';
import { db, createPool } from './src/db/index.ts';
import { contactMessages, users } from './src/db/schema.ts';
import {
  executeGeminiChat,
  executeAdminAiPolish,
  executeAdminAiCopilot,
  executeAdminAiDesignSuggest,
  executeAdminAiProjectDraft,
  ChatRole,
  GeminiModelId,
} from './src/lib/gemini.ts';
import { getTrustedClientKey, SlidingWindowRateLimiter } from './src/utils/rateLimiter.ts';
import {
  syncGithubRepositories,
  getGithubSyncDiagnostics,
  getServerSyncEnvDefaults,
} from './src/lib/githubSync.ts';
import {
  LINKEDIN_SESSION_COOKIE,
  LINKEDIN_STATE_COOKIE,
  buildLinkedinAuthorizeUrl,
  consumeLinkedinOAuthState,
  createLinkedinOAuthState,
  deleteLinkedinSession,
  exchangeLinkedinCode,
  getLinkedinStatus,
  isAllowedOrigin,
  parseCookieHeader,
  previewLinkedinExportUpload,
  renderLinkedinCallbackHtml,
  runPermittedLinkedinSync,
  saveLinkedinSession,
} from './src/lib/linkedinSync.ts';
import {
  MAX_RESUME_PDF_BYTES,
  MAX_IMAGE_UPLOAD_BYTES,
  decodeBase64Payload,
  isPdfMagicBytes,
  detectSafeImageExtension,
  sanitizeFilename,
} from './src/lib/uploadValidation.ts';
import { PROJECTS, PERSONAL_INFO } from './src/data/portfolioData.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;
const STORAGE_DIR = path.resolve(__dirname, 'storage');
const CUSTOM_RESUME_PATH = path.join(STORAGE_DIR, 'custom-resume.pdf');
const DEFAULT_RESUME_PATH = path.resolve(__dirname, 'public', 'Shubham_Bansal_Resume.pdf');

const chatLimiter = new SlidingWindowRateLimiter(30, 60_000);
const contactLimiter = new SlidingWindowRateLimiter(15, 60_000);
const adminActionLimiter = new SlidingWindowRateLimiter(30, 60_000);
const apiLimiter = new SlidingWindowRateLimiter(100, 60_000);

function validateRuntimeConfig() {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
    console.info('[startup] GEMINI_API_KEY not set — /api/chat will serve grounded portfolio fallback responses.');
  }
  if (!process.env.GITHUB_TOKEN || process.env.GITHUB_TOKEN.trim() === '') {
    console.info('[startup] GITHUB_TOKEN not set — GitHub sync uses unauthenticated REST API with ETag caching (60 req/hr).');
  }
  if (process.env.SQL_HOST && (!process.env.SQL_USER || !process.env.SQL_DB_NAME)) {
    console.warn('[startup] SQL_HOST is set without SQL_USER or SQL_DB_NAME; Cloud SQL persistence may fail.');
  }
}

async function ensureStorageDir() {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

async function startServer() {
  validateRuntimeConfig();
  await ensureStorageDir().catch((err) => console.warn('[startup] storage dir init warning:', err));

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    // req.ip uses Express's configured trusted-proxy chain; do not trust a
    // client-supplied X-Forwarded-For value directly.
    const decision = apiLimiter.check(getTrustedClientKey(req));
    res.setHeader('RateLimit-Policy', '100;w=60');
    res.setHeader('RateLimit-Limit', '100');
    res.setHeader('RateLimit-Remaining', String(decision.remaining));

    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return;
    }

    next();
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    const reqId = randomUUID();
    res.setHeader('X-Request-Id', reqId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    // Report-Only CSP with explicit allowlists (safe with iframe preview while auditing violations)
    res.setHeader(
      'Content-Security-Policy-Report-Only',
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.googletagmanager.com https://challenges.cloudflare.com https://platform.linkedin.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://avatars.githubusercontent.com https://*.googleusercontent.com https://images.unsplash.com https://platform.linkedin.com https://static.licdn.com",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://api.github.com https://challenges.cloudflare.com",
        "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://challenges.cloudflare.com https://www.linkedin.com",
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'none'",
      ].join('; ')
    );
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    if (req.path === '/admin' || req.path.startsWith('/admin/')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    next();
  });

  // Upload endpoints accept up to 3mb base64-encoded JSON payloads and require verified Owner Admin token
  app.post(
    '/api/admin/resume/upload',
    express.json({ limit: '3mb' }),
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const rate = adminActionLimiter.check(getTrustedClientKey(req));
        if (!rate.allowed) {
          return res.status(429).json({ error: 'Too many admin upload requests.' });
        }
        const { filename, contentBase64 } = req.body ?? {};
        if (typeof contentBase64 !== 'string') {
          return res.status(400).json({ error: 'Missing PDF content payload.' });
        }
        const bytes = decodeBase64Payload(contentBase64);
        if (!bytes || bytes.byteLength === 0) {
          return res.status(400).json({ error: 'Invalid base64 PDF payload.' });
        }
        if (bytes.byteLength > MAX_RESUME_PDF_BYTES) {
          return res.status(413).json({ error: 'PDF exceeds 2 MB free-tier upload limit.' });
        }
        if (!isPdfMagicBytes(bytes)) {
          return res.status(400).json({ error: 'File signature check failed: only valid PDF files are accepted.' });
        }

        await ensureStorageDir();
        await fs.writeFile(CUSTOM_RESUME_PATH, bytes);
        const safeName = sanitizeFilename(typeof filename === 'string' ? filename : 'Shubham_Bansal_Resume', 'pdf');

        return res.status(201).json({
          success: true,
          resumeUrl: `/api/resume/current?v=${Date.now()}`,
          filename: safeName,
          sizeBytes: bytes.byteLength,
          uploadedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error('Resume upload failed:', err);
        return res.status(500).json({ error: 'Failed to store uploaded resume PDF.' });
      }
    }
  );

  app.post(
    '/api/admin/media/upload',
    express.json({ limit: '2mb' }),
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const rate = adminActionLimiter.check(getTrustedClientKey(req));
        if (!rate.allowed) {
          return res.status(429).json({ error: 'Too many admin media uploads.' });
        }
        const { filename, contentBase64 } = req.body ?? {};
        if (typeof contentBase64 !== 'string') {
          return res.status(400).json({ error: 'Missing image payload.' });
        }
        const bytes = decodeBase64Payload(contentBase64);
        if (!bytes || bytes.byteLength === 0) {
          return res.status(400).json({ error: 'Invalid base64 image payload.' });
        }
        if (bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
          return res.status(413).json({ error: 'Image exceeds 1 MB safe upload limit.' });
        }
        const ext = detectSafeImageExtension(bytes);
        if (!ext) {
          return res.status(400).json({ error: 'Only verified PNG, JPEG, or WebP images are permitted.' });
        }

        await ensureStorageDir();
        const safeName = `${Date.now()}_${sanitizeFilename(typeof filename === 'string' ? filename : 'asset', ext)}`;
        await fs.writeFile(path.join(STORAGE_DIR, safeName), bytes);

        return res.status(201).json({
          success: true,
          url: `/api/uploads/${encodeURIComponent(safeName)}`,
          filename: safeName,
          sizeBytes: bytes.byteLength,
        });
      } catch (err) {
        console.error('Image upload failed:', err);
        return res.status(500).json({ error: 'Failed to store uploaded image.' });
      }
    }
  );

  app.use(express.json({ limit: '64kb' }));

  // Serve uploaded resume or verified baseline fallback
  app.get('/api/resume/current', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="Shubham_Bansal_Resume.pdf"');
    if (existsSync(CUSTOM_RESUME_PATH)) {
      return res.sendFile(CUSTOM_RESUME_PATH);
    }
    return res.sendFile(DEFAULT_RESUME_PATH);
  });

  app.delete('/api/admin/resume/custom', requireAdmin, async (_req: AuthRequest, res: Response) => {
    try {
      if (existsSync(CUSTOM_RESUME_PATH)) {
        await fs.unlink(CUSTOM_RESUME_PATH);
      }
      return res.json({
        success: true,
        resumeUrl: '/Shubham_Bansal_Resume.pdf',
        message: 'Reverted active resume to default bundle PDF.',
      });
    } catch (err) {
      console.error('Failed to revert resume PDF:', err);
      return res.status(500).json({ error: 'Failed to remove custom uploaded resume.' });
    }
  });

  app.get('/api/uploads/:filename', (req: Request, res: Response) => {
    const raw = String(req.params.filename || '');
    if (!/^[0-9]+_[a-zA-Z0-9_-]+\.(png|jpg|webp)$/.test(raw)) {
      return res.status(404).json({ error: 'Upload not found.' });
    }
    const target = path.resolve(STORAGE_DIR, raw);
    if (!target.startsWith(STORAGE_DIR + path.sep) || !existsSync(target)) {
      return res.status(404).json({ error: 'Upload not found.' });
    }
    return res.sendFile(target);
  });

  // Optional Persistent Asset Commit to GitHub Repo (zero-cost CDN alternative when GITHUB_TOKEN is configured)
  app.post(
    '/api/admin/github/commit-asset',
    express.json({ limit: '3mb' }),
    requireAdmin,
    async (req: AuthRequest, res: Response) => {
      try {
        const rate = adminActionLimiter.check(getTrustedClientKey(req));
        if (!rate.allowed) {
          return res.status(429).json({ error: 'Too many asset upload requests.' });
        }

        const token = process.env.GITHUB_TOKEN?.trim();
        if (!token) {
          return res.status(501).json({
            error:
              'GITHUB_TOKEN is not configured on the server. Use an external persistent PDF/Image URL or add GITHUB_TOKEN in server environment variables.',
            configured: false,
          });
        }

        const { filename, contentBase64, folder, commitMessage } = req.body ?? {};
        if (typeof contentBase64 !== 'string') {
          return res.status(400).json({ error: 'Missing file contentBase64 payload.' });
        }

        const bytes = decodeBase64Payload(contentBase64);
        if (!bytes || bytes.byteLength === 0) {
          return res.status(400).json({ error: 'Invalid base64 payload.' });
        }

        let ext: string | null = null;
        if (isPdfMagicBytes(bytes)) {
          if (bytes.byteLength > MAX_RESUME_PDF_BYTES) {
            return res.status(413).json({ error: 'PDF exceeds 2 MB size limit.' });
          }
          ext = 'pdf';
        } else {
          const imgExt = detectSafeImageExtension(bytes);
          if (imgExt) {
            if (bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
              return res.status(413).json({ error: 'Image exceeds 1 MB size limit.' });
            }
            ext = imgExt;
          }
        }

        if (!ext) {
          return res.status(400).json({ error: 'Only verified PDF, PNG, JPEG, or WebP files are allowed.' });
        }

        const safeFolder = folder === 'resume' ? 'public/uploads/resume' : 'public/uploads/media';
        const safeName = `${Date.now()}_${sanitizeFilename(typeof filename === 'string' ? filename : 'asset', ext)}`;
        const repoPath = `${safeFolder}/${safeName}`;
        const repoFull = (process.env.GITHUB_ASSETS_REPO || 'SHUBHAMBANSAL58/Shubham-Bansal--Portfolio').trim();
        const branch = (process.env.GITHUB_ASSETS_BRANCH || 'main').trim();

        const apiUrl = `https://api.github.com/repos/${repoFull}/contents/${repoPath}`;
        const ghRes = await fetch(apiUrl, {
          method: 'PUT',
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'User-Agent': 'Shubham-Bansal-Portfolio-CMS',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message:
              typeof commitMessage === 'string' && commitMessage.trim()
                ? commitMessage.trim().slice(0, 140)
                : `chore(cms): upload ${safeName}`,
            content: Buffer.from(bytes).toString('base64'),
            branch,
          }),
          signal: AbortSignal.timeout(10000),
        });

        const ghData = (await ghRes.json().catch(() => ({}))) as {
          content?: { download_url?: string; html_url?: string; sha?: string };
          message?: string;
        };
        if (!ghRes.ok || !ghData.content?.download_url) {
          return res.status(502).json({
            error: `GitHub asset commit failed: ${ghData.message || ghRes.statusText}`,
          });
        }

        const rawUrl = ghData.content.download_url;
        let verifiedAccessible = false;
        try {
          const parsedRaw = new URL(rawUrl);
          if (
            parsedRaw.protocol === 'https:' &&
            (parsedRaw.hostname === 'raw.githubusercontent.com' || parsedRaw.hostname === 'github.com')
          ) {
            const verifyRes = await fetch(parsedRaw.toString(), {
              method: 'HEAD',
              signal: AbortSignal.timeout(8000),
            }).catch(() => null);
            verifiedAccessible = Boolean(verifyRes && verifyRes.ok);
          }
        } catch {
          verifiedAccessible = false;
        }

        return res.status(201).json({
          success: true,
          url: rawUrl,
          htmlUrl: ghData.content.html_url || rawUrl,
          filename: safeName,
          sizeBytes: bytes.byteLength,
          verifiedAccessible,
          uploadedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error('GitHub commit asset failed:', err);
        return res.status(500).json({ error: 'Failed to commit asset to GitHub repository.' });
      }
    }
  );

  // API Health Check (exposes only boolean readiness, never secrets)
  app.get('/api/health', (_req: Request, res: Response) => {
    const ghDiag = getGithubSyncDiagnostics();
    res.json({
      status: 'ok',
      service: 'Shubham Bansal Portfolio API',
      cloudSql: Boolean(process.env.SQL_HOST),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      githubTokenConfigured: ghDiag.usingToken,
      githubAssetUploadSupported: Boolean(process.env.GITHUB_TOKEN),
      githubLastSyncedAt: ghDiag.lastSyncedAt,
      githubRateRemaining: ghDiag.rateLimitRemaining,
      linkedinApiConfigured: Boolean(process.env.LINKEDIN_ACCESS_TOKEN),
      localDiskPersistent: false,
      rateLimiting: true,
      securityHeaders: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Cached Official GitHub Repositories Endpoint (Zero-Spam TTL + ETag Cache)
  app.get('/api/github/repos', async (_req: Request, res: Response) => {
    try {
      const result = await syncGithubRepositories({ force: false, triggeredBy: 'public-visitor-cache' });
      res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
      return res.json(result);
    } catch {
      return res.status(502).json({ error: 'Unable to load GitHub repositories right now.' });
    }
  });

  // Owner-Only Manual GitHub Synchronization Trigger (Full pagination + completeness metadata)
  app.post('/api/admin/github/sync', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many manual sync requests. Wait a moment before retrying.' });
    }
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : undefined;
    const fetchReadmes = Boolean(req.body?.fetchReadmes);
    const result = await syncGithubRepositories({
      force: true,
      username,
      fetchReadmes,
      triggeredBy: req.user?.email || 'owner-admin',
    });
    return res.json(result);
  });

  app.get('/api/admin/github/diagnostics', requireAdmin, (_req: AuthRequest, res: Response) => {
    return res.json(getGithubSyncDiagnostics());
  });

  app.get('/api/admin/integrations/env-defaults', requireAdmin, (_req: AuthRequest, res: Response) => {
    return res.json(getServerSyncEnvDefaults());
  });

  // Honest LinkedIn Integration Capability Status & OAuth 2.0 Popup Flow
  const LI_STATE_COOKIE_OPTS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    partitioned: true,
    path: '/auth/linkedin/callback',
  };
  const LI_SESSION_COOKIE_OPTS = {
    httpOnly: true,
    secure: true,
    sameSite: 'none' as const,
    partitioned: true,
    path: '/',
  };

  app.get('/api/admin/linkedin/status', requireAdmin, (req: AuthRequest, res: Response) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    return res.json(getLinkedinStatus(cookies[LINKEDIN_SESSION_COOKIE]));
  });

  app.get('/api/admin/linkedin/oauth/url', requireAdmin, (_req: AuthRequest, res: Response) => {
    const { state, nonce } = createLinkedinOAuthState();
    const authUrl = buildLinkedinAuthorizeUrl(state);
    if (!authUrl) {
      return res.status(501).json({
        error:
          'LINKEDIN_CLIENT_ID is not configured on the server. Add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in environment secrets, or use Official Export CSV/JSON Import (Alternative B).',
      });
    }
    res.cookie(LINKEDIN_STATE_COOKIE, nonce, {
      ...LI_STATE_COOKIE_OPTS,
      maxAge: 10 * 60 * 1000,
    });
    return res.json({ url: authUrl });
  });

  app.get(['/auth/linkedin/callback', '/auth/linkedin/callback/'], async (req: Request, res: Response) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const cookies = parseCookieHeader(req.headers.cookie);
    const stateNonce = cookies[LINKEDIN_STATE_COOKIE];

    res.clearCookie(LINKEDIN_STATE_COOKIE, LI_STATE_COOKIE_OPTS);

    if (error || !code || !consumeLinkedinOAuthState(state, stateNonce)) {
      return res
        .status(400)
        .type('html')
        .send(renderLinkedinCallbackHtml(false, error || 'Invalid or expired OAuth state'));
    }

    try {
      const exchanged = await exchangeLinkedinCode(code);
      const sessionId = saveLinkedinSession(
        {
          accessToken: exchanged.accessToken,
          scopes: exchanged.scopes,
          profile: exchanged.profile,
        },
        exchanged.expiresInSec
      );
      res.cookie(LINKEDIN_SESSION_COOKIE, sessionId, {
        ...LI_SESSION_COOKIE_OPTS,
        maxAge: Math.min(7 * 24 * 60 * 60, exchanged.expiresInSec) * 1000,
      });
      return res.type('html').send(renderLinkedinCallbackHtml(true));
    } catch (err) {
      console.error('LinkedIn OAuth callback error:', err instanceof Error ? err.message : 'Unknown error');
      return res
        .status(500)
        .type('html')
        .send(renderLinkedinCallbackHtml(false, 'LinkedIn token exchange failed'));
    }
  });

  app.post('/api/admin/linkedin/disconnect', requireAdmin, (req: AuthRequest, res: Response) => {
    if (!isAllowedOrigin(req.headers.origin)) {
      return res.status(403).json({ error: 'Forbidden origin' });
    }
    const cookies = parseCookieHeader(req.headers.cookie);
    deleteLinkedinSession(cookies[LINKEDIN_SESSION_COOKIE]);
    res.clearCookie(LINKEDIN_SESSION_COOKIE, LI_SESSION_COOKIE_OPTS);
    return res.json({ ok: true });
  });

  app.post('/api/admin/linkedin/sync', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many LinkedIn sync requests.' });
    }
    const cookies = parseCookieHeader(req.headers.cookie);
    const result = await runPermittedLinkedinSync(cookies[LINKEDIN_SESSION_COOKIE]);
    return res.json(result);
  });

  // Official LinkedIn Account Data Export (CSV / JSON) Server Validation & Preview
  app.post(
    '/api/admin/linkedin/import/preview',
    express.json({ limit: '2.5mb' }),
    requireAdmin,
    (req: AuthRequest, res: Response) => {
      const { filename, content, existingExperiences, existingCertifications } = req.body ?? {};
      if (typeof filename !== 'string' || typeof content !== 'string') {
        return res.status(400).json({ error: 'Both filename and file content are required.' });
      }
      const preview = previewLinkedinExportUpload({
        filename: filename.slice(0, 160),
        content,
        existingExperiences,
        existingCertifications,
      });
      return res.json(preview);
    }
  );

  // Owner-Only AI Copy Polish Helper (Server-side Gemini + Free-Tier Fallback)
  app.post('/api/admin/ai/polish', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many AI polish requests.' });
    }
    const { contentType, title, draftText, technologies } = req.body ?? {};
    const validTypes = ['project', 'linkedin', 'achievement', 'bio'];
    const safeType = validTypes.includes(contentType) ? contentType : 'project';
    if (typeof draftText !== 'string' && typeof title !== 'string') {
      return res.status(400).json({ error: 'Title or draft text is required.' });
    }
    const result = await executeAdminAiPolish({
      contentType: safeType,
      title: typeof title === 'string' ? title : '',
      draftText: typeof draftText === 'string' ? draftText : '',
      technologies: Array.isArray(technologies) ? technologies.map(String) : [],
    });
    return res.json(result);
  });

  // Owner-Only AI Portfolio Copilot (Read-Only Advisory Drafts)
  app.post('/api/admin/ai/copilot', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many AI copilot requests.' });
    }
    const { question, portfolioSummary, auditSummary } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'A copilot prompt or question is required.' });
    }
    const result = await executeAdminAiCopilot({
      question,
      portfolioSummary: typeof portfolioSummary === 'string' ? portfolioSummary : '',
      auditSummary: typeof auditSummary === 'string' ? auditSummary : '',
    });
    return res.json(result);
  });

  // Owner-Only AI Design Token Assistant (Natural Language -> Safe Theme Patch)
  app.post('/api/admin/ai/design-suggest', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many AI design requests.' });
    }
    const { prompt, currentDesign } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'A design prompt is required.' });
    }
    const result = await executeAdminAiDesignSuggest({
      prompt,
      currentDesign,
    });
    return res.json(result);
  });

  // Owner-Only AI Case Study & SEO Draft Generator for Projects
  app.post('/api/admin/ai/project-draft', requireAdmin, async (req: AuthRequest, res: Response) => {
    const rate = adminActionLimiter.check(getTrustedClientKey(req));
    if (!rate.allowed) {
      return res.status(429).json({ error: 'Too many AI project draft requests.' });
    }
    const { title, githubUrl, technologies, rawNotes } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Project title is required.' });
    }
    const result = await executeAdminAiProjectDraft({
      title,
      githubUrl: typeof githubUrl === 'string' ? githubUrl : undefined,
      technologies: Array.isArray(technologies) ? technologies.map(String) : [],
      rawNotes: typeof rawNotes === 'string' ? rawNotes : undefined,
    });
    return res.json(result);
  });

  // Multi-Turn Gemini AI Chatbot with Role Selection & Google Search Grounding
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const rateDecision = chatLimiter.check(getTrustedClientKey(req));
      if (!rateDecision.allowed) {
        res.setHeader('Retry-After', String(rateDecision.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many chat requests. Please wait a moment and try again.',
        });
      }

      const { messages, role, model, enableSearch, portfolioSummary } = req.body ?? {};

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array with at least one message is required.' });
      }

      const sanitizedMessages = messages
        .slice(-20)
        .filter(
          (m): m is { role: 'user' | 'assistant'; content: string } =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .map((m) => ({
          role: m.role,
          content: m.content.trim().slice(0, 4000),
        }));

      if (sanitizedMessages.length === 0) {
        return res.status(400).json({ error: 'At least one non-empty valid chat message is required.' });
      }

      const allowedRoles: ChatRole[] = [
        'portfolio_guide',
        'recruiter_assistant',
        'technical_architect',
        'project_specialist',
        'fast_qa',
      ];
      const safeRole: ChatRole = allowedRoles.includes(role as ChatRole)
        ? (role as ChatRole)
        : 'portfolio_guide';

      const allowedModels: GeminiModelId[] = [
        'gemini-helium',
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        'gemini-3.8-flash',
        'gemini-3.1-flash-lite',
      ];
      const safeModel: GeminiModelId = allowedModels.includes(model as GeminiModelId)
        ? (model as GeminiModelId)
        : 'gemini-3.5-flash-lite';

      const result = await executeGeminiChat({
        messages: sanitizedMessages,
        role: safeRole,
        model: safeModel,
        enableSearch: enableSearch !== false,
        additionalPortfolioContext: typeof portfolioSummary === 'string' ? portfolioSummary : undefined,
      });

      return res.json(result);
    } catch (err: unknown) {
      console.error('Error handling /api/chat request:', err instanceof Error ? err.message : 'Unknown error');
      return res.status(500).json({
        error: 'Failed to process chat query right now. Please try again shortly.',
      });
    }
  });

  // Contact Message Submission Endpoint (Backed by Cloud SQL PostgreSQL when configured)
  app.post('/api/contact', optionalAuth, async (req: AuthRequest, res: Response) => {
    try {
      const rateDecision = contactLimiter.check(getTrustedClientKey(req));
      if (!rateDecision.allowed) {
        res.setHeader('Retry-After', String(rateDecision.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many contact submissions. Please wait a minute and try again.',
        });
      }

      const { name, email, subject, message, website, startedAt, turnstileToken } = req.body ?? {};

      // Hidden honeypot trap — respond 200 silently so bots don't iterate
      if (typeof website === 'string' && website.trim().length > 0) {
        return res.status(200).json({
          success: true,
          persistedToCloudSql: false,
          message: 'Submission accepted.',
        });
      }

      // Minimum human interaction time check (ignore if omitted by legacy callers)
      if (typeof startedAt === 'number' && Number.isFinite(startedAt)) {
        const elapsedMs = Date.now() - startedAt;
        if (elapsedMs >= 0 && elapsedMs < 1500) {
          return res.status(400).json({ error: 'Please wait a moment before submitting the form.' });
        }
      }

      const trimmedName = typeof name === 'string' ? name.trim() : '';
      const trimmedEmail = typeof email === 'string' ? email.trim() : '';
      const trimmedSubject = typeof subject === 'string' ? subject.trim() : '';
      const trimmedMessage = typeof message === 'string' ? message.trim() : '';

      if (trimmedName.length < 2) {
        return res.status(400).json({ error: 'Name must be at least 2 characters.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return res.status(400).json({ error: 'A valid email address is required.' });
      }
      if (trimmedSubject.length < 3) {
        return res.status(400).json({ error: 'Subject must be at least 3 characters.' });
      }
      if (trimmedMessage.length < 10) {
        return res.status(400).json({ error: 'Message must be at least 10 characters.' });
      }

      // Optional server-verified Cloudflare Turnstile check when TURNSTILE_SECRET_KEY is configured
      const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
      if (turnstileSecret) {
        if (typeof turnstileToken !== 'string' || !turnstileToken.trim()) {
          return res.status(400).json({ error: 'Human verification challenge is required.' });
        }
        try {
          const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              secret: turnstileSecret,
              response: turnstileToken.trim(),
              remoteip: getTrustedClientKey(req),
            }),
          });
          const verifyJson = (await verifyRes.json()) as { success?: boolean };
          if (!verifyJson.success) {
            return res.status(400).json({ error: 'Verification failed. Please try again.' });
          }
        } catch (turnstileErr) {
          console.warn('[contact] Turnstile verification request failed:', turnstileErr);
          return res.status(502).json({ error: 'Unable to verify anti-spam challenge right now.' });
        }
      }

      if (!process.env.SQL_HOST) {
        return res.status(200).json({
          success: true,
          persistedToCloudSql: false,
          message: 'Cloud SQL not provisioned; client Firestore persistence handles storage.',
        });
      }

      let dbUserId: number | null = null;

      if (req.user?.uid && req.user?.email) {
        try {
          const userResult = await db.insert(users)
            .values({
              uid: req.user.uid,
              email: req.user.email,
              displayName: req.user.name || null,
              photoUrl: req.user.picture || null,
            })
            .onConflictDoUpdate({
              target: users.uid,
              set: { email: req.user.email, displayName: req.user.name || null },
            })
            .returning();
          dbUserId = userResult[0]?.id || null;
        } catch (authErr) {
          console.warn('Failed to link user profile in Cloud SQL:', authErr);
        }
      }

      const inserted = await db.insert(contactMessages)
        .values({
          name: trimmedName.slice(0, 100),
          email: trimmedEmail.slice(0, 255),
          subject: trimmedSubject.slice(0, 200),
          message: trimmedMessage.slice(0, 3000),
          userId: dbUserId,
        })
        .returning();

      return res.status(201).json({
        success: true,
        persistedToCloudSql: true,
        message: 'Inquiry received and securely stored in Cloud SQL.',
        id: inserted[0]?.id,
      });
    } catch (err: unknown) {
      console.error('Failed to store contact message in Cloud SQL:', err);
      return res.status(500).json({
        success: false,
        persistedToCloudSql: false,
        error: 'Failed to store inquiry in Cloud SQL.',
      });
    }
  });

  function resolveBaseUrl(req: Request): string {
    const safeProto = req.protocol === 'https' ? 'https' : 'http';
    const rawHost = (req.get('host') || 'localhost:3000').replace(/[^a-zA-Z0-9.:-]/g, '');
    return (
      (process.env.APP_URL && process.env.APP_URL.trim().replace(/\/$/, '')) ||
      `${safeProto}://${rawHost || 'localhost:3000'}`
    );
  }

  function escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function escapeAttr(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function injectRouteSeo(html: string, req: Request): string {
    const baseUrl = resolveBaseUrl(req);
    const reqPath = req.path === '/' ? '/' : req.path.replace(/\/$/, '');
    let canonical = `${baseUrl}${reqPath}`;
    let title = 'Shubham Bansal | Full Stack Developer Portfolio';
    let description =
      'Portfolio of Shubham Bansal, a Computer Science Engineering student and Full Stack Developer building React, TypeScript, Node.js, and AI web applications.';
    let ogImage = `${baseUrl}/og-image.png`;
    let extraJsonLd = '';

    const workMatch = reqPath.match(/^\/work\/([a-z0-9-]+)$/i);
    const projectParam = typeof req.query.project === 'string' ? req.query.project.trim() : '';
    const matchedProject = workMatch
      ? PROJECTS.find((p) => p.id.toLowerCase() === workMatch[1].toLowerCase())
      : projectParam
        ? PROJECTS.find((p) => p.id.toLowerCase() === projectParam.toLowerCase())
        : undefined;

    if (matchedProject) {
      canonical = `${baseUrl}/work/${matchedProject.id}`;
      title = `${matchedProject.title} — Case Study | ${PERSONAL_INFO.name}`;
      description = `${matchedProject.tagline}. ${matchedProject.description}`.slice(0, 160);
      ogImage = matchedProject.image.startsWith('http')
        ? matchedProject.image
        : `${baseUrl}${matchedProject.image}`;
      const schemaObj = {
        '@context': 'https://schema.org',
        '@type': 'SoftwareSourceCode',
        name: matchedProject.title,
        description: matchedProject.description,
        url: canonical,
        codeRepository: matchedProject.githubUrl,
        programmingLanguage: matchedProject.primaryTechnologies || matchedProject.technologies.slice(0, 3),
        author: { '@type': 'Person', name: PERSONAL_INFO.name },
      };
      extraJsonLd = `<script type="application/ld+json">${JSON.stringify(schemaObj).replace(/</g, '\\u003c')}</script>`;
    } else if (reqPath === '/privacy-policy') {
      title = `Privacy Policy | ${PERSONAL_INFO.name}`;
      description = `Privacy policy covering data handling, contact inquiries, browser storage, and owner-only integrations on ${PERSONAL_INFO.name}'s portfolio.`;
    }

    return html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`)
      .replace('<!-- CANONICAL_PLACEHOLDER -->', `<link rel="canonical" href="${escapeAttr(canonical)}" />`)
      .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeAttr(description)}" />`)
      .replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeAttr(canonical)}" />`)
      .replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeAttr(title)}" />`)
      .replace(/<meta property="og:description" content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeAttr(description)}" />`)
      .replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeAttr(ogImage)}" />`)
      .replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeAttr(title)}" />`)
      .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escapeAttr(description)}" />`)
      .replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escapeAttr(ogImage)}" />`)
      .replace('</head>', extraJsonLd ? `${extraJsonLd}\n  </head>` : '</head>');
  }

  // Dynamic robots.txt with absolute APP_URL sitemap
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolveBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Dynamic canonical XML Sitemap (no hash fragments, excludes private /admin route)
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = escapeXml(resolveBaseUrl(req));
    const today = new Date().toISOString().slice(0, 10);
    const coreUrls = [
      `  <url>\n    <loc>${baseUrl}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      `  <url>\n    <loc>${baseUrl}/privacy-policy</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>`,
    ];
    const workUrls = PROJECTS.map(
      (proj) =>
        `  <url>\n    <loc>${baseUrl}/work/${escapeXml(proj.id)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`
    );
    const urls = [...coreUrls, ...workUrls].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // Explicit JSON 404 for unknown API routes before SPA fallback
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe JSON error handler
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload exceeds body size limit.' });
    }
    if (req.path.startsWith('/api/')) {
      console.error('Unhandled API middleware error:', err instanceof Error ? err.message : 'Unknown error');
      return res.status(500).json({ error: 'Internal server error.' });
    }
    next(err);
  });

  // Vite middleware in dev or static files in production
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(path.resolve(__dirname, 'dist'), {
        index: false,
        etag: true,
        setHeaders: (res, filePath) => {
          if (/[\\/]assets[\\/].*-[a-zA-Z0-9_-]{8}\.(js|css|woff2?|png|webp|jpg|svg)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(webp|jpg|jpeg|png|svg|ico|pdf|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('/assets/*', (_req: Request, res: Response) => {
      res.status(404).end();
    });
    app.get('*', async (req: Request, res: Response) => {
      try {
        const template = await fs.readFile(path.resolve(__dirname, 'dist', 'index.html'), 'utf8');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(injectRouteSeo(template, req));
      } catch {
        res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
      }
    });
  }

  const server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT} (${isProduction ? 'production' : 'development'})`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.info(`[shutdown] Received ${signal}, closing HTTP server cleanly.`);
    server.close(async () => {
      try {
        if (process.env.SQL_HOST && global._postgresPool) {
          await createPool().end();
        }
      } catch {
        // Ignore pool close errors during shutdown
      }
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => { void gracefulShutdown('SIGTERM'); });
  process.on('SIGINT', () => { void gracefulShutdown('SIGINT'); });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
