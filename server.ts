import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { optionalAuth, AuthRequest } from './src/middleware/auth.ts';
import { db, createPool } from './src/db/index.ts';
import { contactMessages, users } from './src/db/schema.ts';
import { executeGeminiChat, ChatRole, GeminiModelId } from './src/lib/gemini.ts';
import { SlidingWindowRateLimiter } from './src/utils/rateLimiter.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

const chatLimiter = new SlidingWindowRateLimiter(30, 60_000);
const contactLimiter = new SlidingWindowRateLimiter(15, 60_000);

function validateRuntimeConfig() {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
    console.info('[startup] GEMINI_API_KEY not set — /api/chat will serve grounded portfolio fallback responses.');
  }
  if (process.env.SQL_HOST && (!process.env.SQL_USER || !process.env.SQL_DB_NAME)) {
    console.warn('[startup] SQL_HOST is set without SQL_USER or SQL_DB_NAME; Cloud SQL persistence may fail.');
  }
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  validateRuntimeConfig();
  const app = express();
  app.disable('x-powered-by');

  app.use((req: Request, res: Response, next: NextFunction) => {
    const reqId = randomUUID();
    res.setHeader('X-Request-Id', reqId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  // API Health Check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'Shubham Bansal Portfolio API',
      cloudSql: Boolean(process.env.SQL_HOST),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      rateLimiting: true,
      securityHeaders: true,
      timestamp: new Date().toISOString()
    });
  });

  // Multi-Turn Gemini AI Chatbot with Role Selection & Google Search Grounding
  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const rateDecision = chatLimiter.check(getClientKey(req));
      if (!rateDecision.allowed) {
        res.setHeader('Retry-After', String(rateDecision.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many chat requests. Please wait a moment and try again.',
        });
      }

      const { messages, role, model, enableSearch } = req.body ?? {};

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

      const allowedRoles: ChatRole[] = ['portfolio_guide', 'technical_architect', 'fast_qa'];
      const safeRole: ChatRole = allowedRoles.includes(role as ChatRole)
        ? (role as ChatRole)
        : 'portfolio_guide';

      const allowedModels: GeminiModelId[] = ['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-4-argon'];
      const safeModel: GeminiModelId = allowedModels.includes(model as GeminiModelId)
        ? (model as GeminiModelId)
        : 'gemini-3.8-flash';

      const result = await executeGeminiChat({
        messages: sanitizedMessages,
        role: safeRole,
        model: safeModel,
        enableSearch: enableSearch !== false,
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
      const rateDecision = contactLimiter.check(getClientKey(req));
      if (!rateDecision.allowed) {
        res.setHeader('Retry-After', String(rateDecision.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many contact submissions. Please wait a minute and try again.',
        });
      }

      const { name, email, subject, message } = req.body ?? {};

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

      if (!process.env.SQL_HOST) {
        return res.status(200).json({
          success: true,
          persistedToCloudSql: false,
          message: 'Cloud SQL not provisioned; client Firestore persistence handles storage.',
        });
      }

      let dbUserId: number | null = null;

      // If sender is authenticated via Firebase Auth, link to PostgreSQL users table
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

      // Insert sanitized contact message into PostgreSQL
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

  // Explicit JSON 404 for unknown API routes before SPA fallback
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Safe JSON error handler (catches malformed JSON payloads or oversized bodies cleanly)
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload exceeds 64KB limit.' });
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
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('/assets/*', (_req: Request, res: Response) => {
      res.status(404).end();
    });
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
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
