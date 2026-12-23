# Security Policy

## Supported Versions

Security updates and patches are actively maintained for the current major release of the **Shubham Bansal Developer Portfolio & CMS** (`2.x`).

| Version | Supported          | Notes                                                     |
| ------- | ------------------ | --------------------------------------------------------- |
| 2.x     | :white_check_mark: | Active portfolio, server-cached integrations, & Owner CMS |
| < 2.0   | :x:                | Earlier static-data versions (superseded)                 |

## Reporting a Vulnerability

If you discover a vulnerability, privilege escalation, rule bypass, or misconfiguration, please report it privately rather than filing a public issue:

- **Direct Security Contact**: [bansalshubham182@gmail.com](mailto:bansalshubham182@gmail.com)
- **Initial Acknowledgment**: Within 48 hours of receipt.

## Defense-in-Depth Security Controls

1. **Multi-Layer Owner Admin Authentication (`/admin` & `/api/admin/*`)**:
   - **Frontend Gate**: `/admin` uses Firebase Google Sign-In (`signInWithPopup`) and explicitly rejects any account whose verified email does not equal `bansalshubham182@gmail.com`.
   - **Server Middleware (`src/middleware/auth.ts`)**: `requireAdmin` verifies the `Authorization: Bearer <idToken>` header via `firebase-admin` and enforces `email_verified === true` plus exact owner email match (`401`/`403` otherwise).
   - **Cloud Firestore (`firestore.rules`)**: Enforces `isAdmin()` (`request.auth.token.email == 'bansalshubham182@gmail.com' && request.auth.token.email_verified == true`) across all 22 CMS collections (including Design Settings, Navigation, Custom Pages, Sections, Recycle Bin, Audit Logs, Backup Snapshots, Sync Logs, and Contact Inbox reads/updates/deletes). Verified via `@firebase/eslint-plugin-security-rules`.

2. **Safe Custom Block & JSON Import Hardening**:
   - Custom pages (`/p/:slug`) and dynamic sections (`DynamicSectionRenderer.tsx`) support only the allowlisted structured `SAFE_SECTION_BLOCK_TYPES` schema—never executing raw HTML or custom JavaScript.
   - Schema-validated JSON imports (`src/utils/cmsImportExport.ts`) validate field types, strip unknown keys, sanitize hex colors, and filter URLs strictly via `sanitizeHttpUrl` or safe relative paths before committing.

3. **Server-Side Secret & Token Isolation**:
   - `GEMINI_API_KEY`, optional `GITHUB_TOKEN`, and optional PostgreSQL credentials stay strictly inside Node `process.env` on the Express server and are never bundled into Vite client assets.
   - Optional `POST /api/admin/github/commit-asset` requires `requireAdmin`, enforces allowlisted folders and safe filenames, validates PDF/image binary headers, and never exposes `GITHUB_TOKEN` to clients.

4. **Upload & Link Hardening**:
   - Resume (`POST /api/admin/resume/upload`, max 2 MB) and image (`POST /api/admin/media/upload`, max 1 MB) endpoints enforce `requireAdmin`, verify binary file signatures (magic bytes: `%PDF-`, PNG, JPEG, WEBP), sanitize filenames against path traversal (`../`), serve uploads from disk with `nosniff` + `Content-Security-Policy: sandbox`, and store **no base64 blobs** inside Firestore.
   - Public external links and LinkedIn post embeds pass strict `http:` / `https:` and LinkedIn URN allowlist checks (`src/utils/urlSanitizer.ts`)—blocking `javascript:` / `data:` URIs and untrusted iframe origins.

5. **SEO & Crawler Isolation**:
   - `/admin` returns `X-Robots-Tag: noindex, nofollow` from Express alongside dynamic client `<meta name="robots" content="noindex, nofollow">` tags and is disallowed in `/public/robots.txt` and excluded from `/sitemap.xml`. Unpublished custom `/p/:slug` routes also emit `noindex, nofollow`.

6. **Rate Limiting, Auditability & Recovery**:
   - API requests are limited to 100 per minute per Express-resolved client IP, with narrower in-process limits of 30 per minute for `/api/chat`, 15 per minute for `/api/contact`, and 30 per minute for owner actions. The limiter bounds its in-memory client map and does not trust a raw `X-Forwarded-For` value. These limits are per process, reset on restart, and are not a distributed quota across multiple instances. The chat and contact handlers also validate payload shape and apply input-length limits.
   - Owner mutations log persistent audit trail entries (`cmsAuditLogs`) and support soft-delete recovery (`cmsRecycleBin`).
