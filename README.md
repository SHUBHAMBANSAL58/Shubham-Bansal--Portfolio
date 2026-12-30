# Shubham Bansal — Autonomous Developer Portfolio & Owner CMS

[![CI](https://github.com/SHUBHAMBANSAL58/Shubham-Bansal--Portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/SHUBHAMBANSAL58/Shubham-Bansal--Portfolio/actions/workflows/ci.yml)

An interactive, CMS-backed developer portfolio platform built for **Shubham Bansal** (B.Tech CSE, IMS Engineering College, AKTU). It combines a Three.js constellation hero, WCAG 2.2 AA Dark/Light design tokens, simulated responsive project sandboxes, a 4-tier architecture explorer, a live Unified Engineering Activity feed, an Honors & Achievements showcase, server-cached official GitHub repository syncing, and an owner-only `/admin` CMS gated by Firebase Google Authentication and deployed Firestore security rules—designed to operate within provider free tiers for a low-traffic default setup; optional services and usage beyond provider allowances may incur charges.

---

## Core Architecture & Features

### Public Portfolio (`/`) & Custom Pages (`/p/:slug`)
- **Live CMS Design Token Engine & Visitor Appearance Controls**: Dynamically applies owner-configured colors, font families (`Plus Jakarta Sans`, `Inter`, `Poppins`, `DM Sans`, `Space Grotesk`), curated presets, card styles, spacing density, and 4-tier motion intensity (`full` / `balanced` / `minimal` / `off`), layered cleanly with per-visitor Appearance & Motion preferences (`Navbar.tsx`) and automated WCAG 2.2 AA contrast verification (`src/utils/wcag-contrast.test.ts`).
- **3D Orbital Hero & Interactive Technology Constellation (`ThreeCanvas.tsx`, `TechnologyConstellation.tsx`)**: Hardware-adaptive WebGL orbital sculpture plus an interactive 3D graph linking skill categories, technologies, and projects via `THREE.Raycaster`, paired with a live telemetry GitHub Repository bar (`GitHubActivity.tsx`).
- **Dynamic Header, Footer & Social Controls (`Navbar.tsx`, `Footer.tsx`)**: Renders owner-ordered navigation links (anchor, internal `/p/:slug` routes, external URLs), announcement banner, hero CTAs, and social links.
- **Custom Pages & Visual Section Builder (`/p/:slug` & `DynamicSectionRenderer.tsx`)**: Renders published custom routes and dynamically ordered homepage sections across 19 safe structured block types without raw HTML/JS execution.
- **Command Center (`⌘K` / `Ctrl+K`)**: Keyboard-first launcher over live CMS projects, skills, certifications, and tools (`CommandCenter.tsx`).
- **CMS-Driven Projects Showcase (`Projects.tsx`) & Case Study Pages (`CaseStudyPage.tsx`)**:
  - Compact 2-column grid with a Show More toggle (showing 4 initially, auto-expanding on search or filter), plus dynamic filters generated directly from active projects and tech tags.
  - Dedicated SEO-injected case study routes (`/case-study/:slug` and `/work/:slug`) for all 8 CV projects (`skillsync-ai`, `nexora-v3`, `aethergrid`, `tracenest`, `quantum-core-x`, `quizverse-nexus`, `inkwave-nexus`, `developer-portfolio`).
  - Reading time estimates, **Responsive Live Preview Modal** (`Desktop 1280×800`, `Tablet 768×1024`, `Mobile 390×844`), **4-Tier Architecture Explorer**, **README.md Generator**, project logos/galleries, and Firestore view tracking.
  - Hybrid ownership model (`manual`, `github_synced`, `hybrid`) protects manual descriptions, thumbnails, and architecture metadata during GitHub refreshes.
- **Honors & Achievements (`AchievementsSection.tsx`)**: Filterable cards for hackathons, awards, technical milestones, and certifications with proof link verification.
- **LinkedIn Highlights & Unified Activity Timeline (`ActivityTimelineSection.tsx`)**:
  - Featured LinkedIn engineering highlights managed via `/admin` with safe official post embed iframe support (`extractLinkedInEmbedUrl`) for recognized `urn:li:activity` / `ugcPost` / `share` post links—without scraping or browser automation.
  - Unified chronological feed (`src/utils/activityFeed.ts`) merging GitHub repository updates, LinkedIn posts, project launches, achievements, certifications, and experience milestones.
- **Server-Cached GitHub Activity (`GitHubActivity.tsx`)**: Reads from `GET /api/github/repos` (15-minute TTL + `ETag` conditional requests) with computed language & star telemetry and verified fallback data if rate-limited or offline.
- **Grounded AI Portfolio Assistant (`AIAssistantModal.tsx`)**: Server-side `@google/genai` Interactions API integration (`gemini-4-hydrogen`, `gemini-3.5-flash-lite`) grounded with live CMS state and optional Google Search grounding.

### Private Owner-Only Admin CMS (`/admin`)
- **Strictly Gated Access**: Only Google Sign-In with verified `bansalshubham182@gmail.com` is permitted at UI, server middleware (`requireAdmin`), and Firestore rules (`isAdmin()`). Unauthorized accounts are signed out and rejected.
- **11-Module Owner Control Center (`src/components/admin/*`)**:
  - **Overview KPIs, Quick Command Palette (`Alt+K`) & AI Copilot / Technical Auditor (`AdminAiCopilotPanel.tsx`)**: Run deterministic portfolio readiness audits with one-click tab navigation, consult an advisory Gemini copilot on live CMS snapshots, monitor KPIs, and create backup snapshots.
  - **Pages & Visual Section Builder (`AdminPagesBuilderPanel.tsx`)**: Create `/p/:slug` custom pages and drag-and-drop (`draggable`) or arrow-reorder homepage & custom page sections across 19 safe block types, with wireframe preview and batch ordering.
  - **Design & Theme Tokens (`AdminDesignPanel.tsx`)**: One-click curated theme presets, natural-language AI design token suggestions (`/api/admin/ai/design-suggest`), 4-level animation intensity controls, live color/font pickers, and one-click Default Theme restore.
  - **Navigation, Homepage Hero, Footer & Social Controls (`AdminNavigationPanel.tsx`, `AdminSiteControlsPanel.tsx`)**: Drag-and-drop link ordering, announcement banner, Hero CTA CRUD, About narrative & highlights, Contact copy, and dynamic social links.
  - **Search, Filter, Bulk Actions & Extended Content Panels (`AdminContentPanels.tsx`)**: Manage Projects (with drag-and-drop ordering, logos, galleries, and "Draft Case Study & SEO with AI"), Skills, Experience, Certifications, Education, Achievements, LinkedIn Highlights, Activity Feed, and GitHub Sync.
  - **Multi-Version Resume Manager**: Switch active resume versions, link permanent external PDF URLs, optionally commit PDFs directly to GitHub (`POST /api/admin/github/commit-asset`), or upload to local runtime disk with honest Cloud Run ephemeral storage notices.
  - **Governance: Recycle Bin, Audit History & JSON/CSV Export-Import (`AdminGovernancePanel.tsx`)**: Soft-delete recovery (`cmsRecycleBin`), persistent owner action trail (`cmsAuditLogs`), full JSON & CSV export, and schema-validated Dry-Run JSON import preview.

---

## System Architecture

```text
Browser (React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Three.js)
  ├── CmsContext (live public Firestore reads + design tokens + baseline fallback)
  ├── Public Portfolio (/) & Custom Pages (/p/:slug) ──▶ DynamicSectionRenderer + Safe Custom Blocks
  ├── Owner CMS (/admin)    ──▶ Firebase Google Auth (bansalshubham182@gmail.com)
  └── Express API Server (server.ts, Port 3000)
        ├── GET  /api/health                    -> Runtime capability report (Cloud SQL, GitHub asset commit, Gemini)
        ├── GET  /api/github/repos              -> Cached GitHub REST API (ETag, 15m TTL)
        ├── POST /api/admin/github/sync         -> Owner-only sync trigger & diff diagnostics
        ├── POST /api/admin/github/commit-asset -> Owner-only GitHub Contents API PDF/media commit
        ├── GET  /api/admin/github/diagnostics  -> Owner-only GitHub sync diagnostics
        ├── GET  /api/admin/integrations/env-defaults -> Owner-only sync policy env defaults
        ├── GET  /api/admin/linkedin/status     -> Honest LinkedIn capability report
        ├── GET  /api/admin/linkedin/oauth/url  -> Official LinkedIn OAuth popup URL (when env keys set)
        ├── POST /api/admin/linkedin/import/preview -> Official CSV/JSON export validation & preview
        ├── POST /api/admin/resume/upload       -> Magic-byte verified PDF upload (disk)
        ├── POST /api/admin/media/upload        -> Magic-byte verified image upload (disk)
        ├── POST /api/admin/ai/polish           -> Owner-only Gemini text improvement
        ├── POST /api/admin/ai/copilot          -> Owner-only advisory copilot over CMS & audit
        ├── POST /api/admin/ai/design-suggest   -> Owner-only AI design token suggestion
        ├── POST /api/admin/ai/project-draft    -> Owner-only AI case study & SEO draft generator
        ├── GET  /api/resume/current            -> Active CV PDF stream (custom disk override or bundled PDF)
        ├── POST /api/chat                      -> Grounded AI Portfolio Assistant (visitor CMS context isolated as data)
        ├── POST /api/contact                   -> Dual contact logging (+ optional Turnstile & Cloud SQL)
        ├── GET  /sitemap.xml                   -> Dynamic XML sitemap (all 8 /case-study & /work routes, excludes /admin)
        └── GET  /robots.txt                    -> Crawler allowlist (/admin & /api disallowed)
```

---

## Environment Variables

Configure via `.env.example` (never commit real `.env` files or secrets):

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables live server-side Gemini AI chat & CMS AI Polish |
| `GITHUB_TOKEN` | Optional | Increases GitHub REST API quota from 60 req/hr to 5,000 req/hr and enables GitHub asset commits |
| `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` | Optional | Both are required to start the official LinkedIn OAuth 2.0 popup flow |
| `LINKEDIN_SCOPES` | Optional | OAuth scopes requested; LinkedIn grants only permissions approved for the app |
| `LINKEDIN_ACCESS_TOKEN` | Optional | Server-side token mode for an explicitly configured integration; never expose it to the browser |
| `GITHUB_ASSETS_REPO` / `GITHUB_ASSETS_BRANCH` | Optional | Target repository (`owner/repo`) and branch for `POST /api/admin/github/commit-asset` |
| `TURNSTILE_SECRET_KEY` | Optional | Enables server-verified Cloudflare Turnstile anti-spam on `POST /api/contact` |
| `APP_URL` | Optional | Canonical public base URL used in `sitemap.xml` and OAuth redirect URIs |
| `SQL_HOST/USER/...` | Optional | Enables secondary PostgreSQL persistence via Drizzle ORM |

Owner access is enforced via verified Google Sign-In email (`bansalshubham182@gmail.com`) in `src/lib/adminConfig.ts` and `firestore.rules`. Public legal information is served at `/privacy-policy` without login.

---

## Getting Started & Verification

```bash
# Install the exact dependency versions recorded in bun.lock
bun install --frozen-lockfile

# Run the full-stack development server (http://localhost:3000)
bun run dev

# Run the complete unit-test suite
bun run test

# Typecheck the client and server TypeScript
bun run typecheck

# Lint Firestore security rules
bun run lint:rules

# Create the production client bundle
bun run build
```

---

## Known Limitations & Handoff Documentation

- **Local disk uploads are ephemeral** on scale-to-zero hosting (`storage/custom-resume.pdf`); use the bundled PDF (`public/Shubham_Bansal_Resume.pdf`), an external PDF URL, or `POST /api/admin/github/commit-asset` for durable updates.
- **CSP is currently report-only** (`Content-Security-Policy-Report-Only`) to stay compatible with embedded preview frames.
- **Firestore rules updates** in `firestore.rules` (tightening `projectViews` to exact `+1` increments and restricting `chatSessions` reads to owner admin) are linted locally and require explicit approval before deploying live.
- **Dependency audit (`bun audit`)**: Transitive advisories exist across upstream dependency trees (`cross-spawn`, `websocket-driver`, `@grpc/grpc-js`, `ws`, `esbuild`, `fast-xml-parser`, `glob`, `minimatch`); review upgrades selectively before major bumps.
- **No `.git` directory** is present in the runtime container, so git history scanning must be run in your local clone or GitHub repository.
- **Engineering, Learning & Interview Guide**: See [`docs/ENGINEERING_AND_HANDOFF_GUIDE.md`](docs/ENGINEERING_AND_HANDOFF_GUIDE.md) for the requirements register, architecture map, developer learning exercises, interview prep, and release checklist.

---

## Author

- **Shubham Bansal** — B.Tech CSE, IMS Engineering College, Ghaziabad
- **Email**: [bansalshubham182@gmail.com](mailto:bansalshubham182@gmail.com)
- **GitHub**: [github.com/SHUBHAMBANSAL58](https://github.com/SHUBHAMBANSAL58)
- **LinkedIn**: [linkedin.com/in/shubham-bansal-600099424](https://www.linkedin.com/in/shubham-bansal-600099424)
