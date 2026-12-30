# Engineering, Learning & Handoff Guide

This guide consolidates verified requirements, architecture maps, ownership exercises, interview preparation, GitHub presentation tips, and release checks for **Shubham Bansal — Full Stack Developer Portfolio & Owner CMS**. Every claim below is grounded strictly in files and checks verified in this workspace.

---

## 1. Requirements Traceability Register & Previous-Prompt Completion Audit

| ID | Requirement & Outcome | Source | Priority | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| R-01 | Sync portfolio profile, 5 roles, 8 projects, skills, education, certifications, and exact CV PDF (`Shubham_Bansal_Resume.pdf`, SHA-256 `16b85748...`) | Latest CV upgrade prompt | Critical | **Verified** | `src/data/portfolioData.ts`, `public/Shubham_Bansal_Resume.pdf`, `GET /api/resume/current` (`200`, `120547` bytes) |
| R-02 | Dynamic project filter options from active projects + accurate `Familiar with` labels on MongoDB & SQLite | Clarifying answers pass 1 | High | **Verified** | `src/data/portfolioData.ts:834-837`, `src/components/Projects.tsx` |
| R-03 | One-click purge helper in Admin CMS for stale legacy Firestore records (`exp-codealpha`, `exp-thiranex`, etc.) | Clarifying answers pass 1 | High | **Implemented (live DB delete requires owner action)** | `src/services/baselinePortfolio.ts:208` + Admin CMS |
| R-04 | Performance polish: cached `getDocs` views, in-flight CMS dedup, card-scoped scroll skew, lite WebGL shader, normal grain blend mode, debounced `ResizeObserver`, lazy-loaded chunks | Performance prompt & pass 2 | High | **Verified** | `src/utils/projectViewCounter.ts`, `src/services/portfolioCms.ts`, `src/components/ThreeCanvas.tsx`, `src/index.css` |
| R-05 | Fix dynamic import failure (`Failed to fetch dynamically imported module: .../portfolioCms.ts`) | Fix-it trigger | High | **Verified** | Retry + fallback in `src/context/CmsContext.tsx` |
| R-06 | Dedicated case study pages + generated WebP/JPG preview art for `quantum-core-x`, `inkwave-nexus`, `developer-portfolio` (all 8 CV projects) | Clarifying answers pass 2 | High | **Verified** | `src/utils/caseStudies.ts`, `/case-study/quantum-core-x` rendered with `main img` loaded & 0 console errors |
| R-07 | Compact 2-column project grid with Show More toggle (4 initially, auto-expands on search/filter) | Clarifying answers pass 2 | Medium | **Verified** | Desktop `/` renders 4 initial project cards with `overflow: false` |
| R-08 | Remove unused 749 KB hero JPG while retaining fallback JPGs | Clarifying answers pass 2 | Low | **Verified** | Unused file removed from `public/assets/images/` |
| R-09 | Sync `/sitemap.xml` to include all 8 CV case study slugs | Security & engineering audit | High | **Verified** | `server.ts` uses `FEATURED_CASE_STUDY_IDS`; `GET /sitemap.xml` returns 8 `/case-study/*` URLs |
| R-10 | Security hardening: `Origin` check on LinkedIn sync, GitHub asset repo/branch validation, contact field bounds & Turnstile timeout, AI `portfolioSummary` prompt-injection isolation + output token caps | Security master prompt | Critical | **Verified** | `server.ts`, `src/lib/gemini.ts`, `walkthrough.md` PoC checks |
| R-11 | Harden `firestore.rules` (`projectViews` exact `+1` increment, `chatSessions` owner-only reads) | Security master prompt | Critical | **Implemented & linted (NOT deployed live)** | `eslint firestore.rules` passes; awaiting owner approval for deployment |
| R-12 | Align stale `VERIFY.md`, `README.md`, and offline Gemini fallback keywords (`codec`, `internnova`, `ambassador`) | Consolidated master prompt | Medium | **Verified** | `VERIFY.md`, `README.md`, `src/lib/gemini.ts` |
| R-13 | Dependency audit (`bun audit`) remediation | Security master prompt | Medium | **Blocked / Needs owner decision** | 20 transitive advisories documented; no blind major-version upgrades forced |
| R-14 | Live LinkedIn OAuth callback & live Cloud SQL write end-to-end | Existing optional integrations | Low | **Not run / Externally gated** | `linkedinApiConfigured: false` in `/api/health`; requires owner OAuth app credentials |
| R-15 | Git commit history secret scan | Security master prompt | Medium | **Blocked (no `.git`)** | Container has no `.git` directory; run locally on your clone/GitHub |

**Conflicts & Precedence Applied:**
- Earlier prompt attachments referenced `Shubham_Bansal_Resume_1Page.pdf` and older internships (`CodeAlpha`, `Thiranex`); the newer `Shubham_Bansal_Resume_1Page (1).pdf` supersedes them. Legacy IDs remain **only** in `src/services/baselinePortfolio.ts` (for Admin CMS cleanup) and synthetic test fixtures in `src/utils/syncEngine.test.ts`.
- Production data/deployment safety rules supersede any desire to auto-deploy `firestore.rules` or run force-upgrades on `bun.lock`.

---

## 2. Architecture & Key File Map

```text
src/
├── components/              Public UI sections, modals, 3D canvases, CaseStudyPage, PrivacyPolicyPage
│   └── admin/               Lazy-loaded 11-module Owner CMS gated by Google Sign-In
├── context/
│   ├── CmsContext.tsx       Public Firestore content loader, baseline fallback, dynamic import retry
│   └── ThemeContext.tsx     Dark/light + variant theme manager synced with pre-paint bootstrap in index.html
├── data/
│   ├── portfolioData.ts     Canonical fallback data synced to Shubham_Bansal_Resume_1Page (1).pdf
│   └── projectArchitectures.ts  4-tier architecture breakdowns per project
├── lib/
│   ├── adminConfig.ts       Owner admin email allowlist (bansalshubham182@gmail.com)
│   ├── firebase.ts          Client Firebase SDK init & structured Firestore error helper
│   ├── firebase-admin.ts    Server Firebase Admin Auth verifier
│   ├── gemini.ts            Server-only @google/genai wrapper + grounded offline fallbacks + prompt boundaries
│   ├── githubSync.ts        ETag-cached GitHub REST API sync + normalization + diff engine
│   ├── linkedinSync.ts      Official LinkedIn OAuth 2.0 popup flow + CSV/JSON export preview
│   └── uploadValidation.ts  PDF/image magic-byte validation & filename sanitization
├── middleware/auth.ts       requireAuth, requireAdmin, optionalAuth Express middleware
├── services/
│   ├── baselinePortfolio.ts Seed/reconciliation baseline & legacy record purge list
│   └── portfolioCms.ts      Firestore CRUD & in-flight read deduplication for CMS
├── db/                      Optional Drizzle ORM PostgreSQL schema & pool
└── utils/                   Pure tested helpers (caseStudies, routeSeo, urlSanitizer, wcag-contrast, rateLimiter, syncEngine, etc.)
server.ts                    Express server (API routes, security headers, rate limiters, SEO/sitemap, Vite dev/static serving)
firestore.rules              Firestore security rules (linted locally; live deploy pending approval)
```

### Core Data Flows
1. **Public Portfolio (`/`):** `index.html` pre-paint theme script → `CmsContext` loads published Firestore docs (or falls back cleanly to `portfolioData.ts` if offline) → renders Hero, About, Skills, Projects (4 initial cards, compact 2-col grid), Experience, Education, Certifications, Achievements, Activity, Contact, Footer.
2. **Case Study Pages (`/case-study/:slug`, `/work/:slug`):** `server.ts` injects per-project SEO metadata + JSON-LD (`src/utils/routeSeo.ts`) → client renders `CaseStudyPage.tsx` with eager hero WebP loading (`decoding="sync"`, `fetchPriority="high"`).
3. **Contact Form:** Client submits to `POST /api/contact` (honeypot, elapsed-time check, IP rate limiter, field length bounds, optional Turnstile verification with 8s timeout, optional Cloud SQL insert) and persists to Firestore `contactMessages` validated by `firestore.rules`.
4. **AI Portfolio Assistant:** Client calls `POST /api/chat` → server isolates optional `portfolioSummary` as untrusted data inside the prompt transcript → calls `@google/genai` with server-side `GEMINI_API_KEY`, timeouts, `store: false`, `max_output_tokens`, and URL sanitization (or falls back to grounded portfolio replies when key/API is unavailable).
5. **Owner Admin CMS (`/admin`):** Google Sign-In popup → Firebase ID token sent as `Authorization: Bearer <token>` → `requireAdmin` verifies token & `email_verified === true` & exact owner email match → Firestore rules enforce `isAdmin()` identically on the database layer.

---

## 3. Developer Ownership & Learning Guide

### How to Run, Test & Debug Safely
```bash
bun install --frozen-lockfile   # Install exact versions from bun.lock
bun run dev                     # Start Express + Vite dev server on http://localhost:3000
bun run typecheck               # Type-check client and server
bun run test                    # Run all 188 unit tests (Node test runner via tsx)
bun run lint:rules              # Lint firestore.rules
bun run build                   # Build production client bundle to dist/
```

### 6 Progressive Practice Exercises (Hands-On Ownership)
1. **Small UI change:** In `src/components/Projects.tsx`, change the initial visible project count (currently `4`) to `6`, run `bun run dev`, and verify desktop/mobile layout plus the Show More toggle.
2. **Add a validation rule:** Add a check in `server.ts` (`/api/contact`) that rejects messages containing only whitespace or fewer than 2 words, then add a matching unit test or verify with `curl`.
3. **Modify an existing feature:** Add a new prompt-suggestion chip in `src/components/AIAssistantModal.tsx` for the `project_specialist` role that asks about `QUANTUM CORE X` vs `NEXORA V3`.
4. **Add a small feature end-to-end:** Add a `lastUpdatedLabel` field to `src/utils/caseStudies.ts`, display it on `CaseStudyPage.tsx`, and assert it in `src/utils/caseStudies.test.ts`.
5. **Debug a controlled error:** Temporarily pass an invalid slug to `/case-study/does-not-exist` and trace how `server.ts`, `routeSeo.ts`, and `CaseStudyPage.tsx` handle the fallback.
6. **Write or update a test:** Add a test case to `src/utils/routeSeo.test.ts` verifying that `injectRouteSeoHtml` escapes quotes/angle brackets in a project description and includes all 8 case study slugs.

*Transparency Note on AI-Assisted Work:* Portions of this codebase (including performance tuning, case study wiring, security hardening, and this handoff guide) were built and refactored with AI coding assistance and automated verification. When discussing the project in interviews, clearly distinguish what you designed/configured/reviewed personally from what was AI-assisted, and make sure you can explain every line of the core flows you demo.

---

## 4. Interview & Demonstration Preparation

### 60-Second Introduction
> "This is my full-stack developer portfolio and owner CMS built with React 19, TypeScript, Express, Firebase/Firestore, Three.js, and the Google Gemini API. Instead of hardcoding a static page, it pairs a public showcase of my 8 featured projects—each with dedicated case study routes, dynamic SEO metadata, and responsive previews—with a private `/admin` CMS gated by Google Auth, server-side token verification, and Firestore security rules. I also built an ETag-cached GitHub sync endpoint, a grounded AI portfolio assistant that keeps API keys strictly on the server, and a 188-test verification suite."

### Key Engineering Trade-Offs (Grounded in Actual Code)
- **Dual baseline + Firestore CMS:** Public visitors get fast, resilient loads from `portfolioData.ts` even if Firestore is slow or offline, while `/admin` updates live records without redeploying.
- **Report-only CSP in preview:** `Content-Security-Policy-Report-Only` avoids breaking embedded iframe previews while documenting allowed origins. Trade-off: must be tightened and switched to enforcing `Content-Security-Policy` once hosted on a standalone domain.
- **Server-side in-memory rate limiting:** Simple and zero-cost for single-instance hosting; trade-off: counters reset on restart and do not share state across multiple instances.
- **Exact `+1` view counter rules vs server endpoint:** Validating `incoming().views == existing().views + 1` in `firestore.rules` stops arbitrary inflation without adding a paid backend write proxy, though anonymous spam clicks are still possible.
- **Ephemeral disk uploads:** Local uploads to `storage/custom-resume.pdf` work in dev but are non-persistent on scale-to-zero Cloud Run; durable assets belong in the repo (`public/Shubham_Bansal_Resume.pdf`), an external URL, or committed via `POST /api/admin/github/commit-asset`.

### Real Bugs Encountered & Fixed
1. **Dynamic import failure (`portfolioCms.ts`):** Added retry + fallback in `src/context/CmsContext.tsx` after transient module fetch errors surfaced in preview.
2. **Stale sitemap:** `/sitemap.xml` in `server.ts` hardcoded only 5 case study slugs after expanding to 8 CV projects; fixed by importing `FEATURED_CASE_STUDY_IDS` as the single source of truth.
3. **Visitor context prompt-injection boundary:** `POST /api/chat` previously appended client-supplied `portfolioSummary` into `system_instruction`; moved it into a clearly delimited read-only data block inside the prompt transcript and capped output tokens on admin AI helpers.
4. **View counter inflation risk:** `firestore.rules` previously allowed any anonymous update with `views >= existing().views`; tightened to require `views == 1` on create and `views == existing().views + 1` on update.

### Question Bank (with Concise Model Answers)
- **Beginner — Why separate `server.ts` from the React frontend?** To keep secrets (`GEMINI_API_KEY`, `GITHUB_TOKEN`, `LINKEDIN_CLIENT_SECRET`), token verification (`firebase-admin`), rate limiting, upload validation, and SEO/sitemap injection strictly off the browser.
- **Intermediate — How do you prevent unauthorized users from editing `/admin`?** Three layers: UI sign-in check, Express `requireAdmin` middleware verifying the Firebase ID token (`email_verified === true` and exact owner email match), and Firestore security rules checking `isAdmin()` on every write and private read.
- **Intermediate — How does GitHub sync avoid hitting rate limits?** `src/lib/githubSync.ts` caches responses for 15 minutes in memory, coalesces concurrent sync calls onto one promise lock, sends `If-None-Match` ETag headers to turn unchanged polls into `304 Not Modified`, and preserves cached data on rate-limit errors.
- **Advanced — Why isn't client-side validation enough on `/api/contact` or file uploads?** Anyone can bypass the browser with `curl`. `server.ts` re-validates string lengths, email format, honeypot/timing checks, optional Turnstile token, base64 integrity, magic bytes (`%PDF-`, PNG, JPEG, WEBP), and safe filenames.
- **Advanced — What would you improve next for high-traffic production?** Deploy the updated `firestore.rules`, replace in-memory rate limits with Redis/Upstash or edge rate limiting, promote CSP to enforcing mode on a custom domain, move custom uploads to persistent object storage, and add automated Playwright E2E + Firestore emulator tests in CI.

### Practical Demo Checklist
1. Open `/` on desktop and mobile (`390×844`) — confirm zero horizontal overflow and smooth scrolling.
2. Filter projects, toggle **Show More**, and open `/case-study/quantum-core-x` — confirm hero image and case study sections render.
3. Open the AI Assistant modal — ask about degree/projects and confirm grounded response with clear AI disclosure.
4. Click Resume preview/download — confirm `Shubham_Bansal_Resume.pdf` loads cleanly.
5. Visit `/admin` signed out — confirm only the Google Sign-In gate is shown.
6. Visit `/privacy-policy` and `/sitemap.xml` — confirm policy content and all 8 case study URLs.

---

## 5. GitHub Presentation & Repository Hygiene

- **Recommended Repo Description:** `Full-stack developer portfolio & owner CMS built with React 19, TypeScript, Express, Firebase/Firestore, Three.js, and server-side Gemini API.`
- **Suggested Topics:** `portfolio`, `react`, `typescript`, `tailwindcss`, `vite`, `express`, `firebase`, `firestore`, `threejs`, `gemini-api`
- **Hygiene Checklist:**
  - `.gitignore` excludes `.env*` (keeping `.env.example`), `dist/`, `storage/`, and DB files.
  - Lockfile is `bun.lock` (`bun install --frozen-lockfile` used in CI).
  - Never commit secrets, personal tokens, or real user inquiry exports.
  - Add a `LICENSE` file only after choosing your preferred license (e.g., MIT for code, reserving personal CV/photos).

---

## 6. Deployment & Recovery Checklist

1. Set runtime environment variables (`APP_URL`, `GEMINI_API_KEY`, optional `GITHUB_TOKEN`, `TURNSTILE_SECRET_KEY`, `GITHUB_ASSETS_REPO`, `GITHUB_ASSETS_BRANCH`, LinkedIn/SQL vars if used).
2. Review and explicitly approve deploying updated `firestore.rules` (not auto-deployed in this pass).
3. Run `bun run typecheck && bun run test && bun run lint:rules && bun run build`.
4. Run `bun audit` locally and schedule selective upgrades for transitive advisories.
5. After deploying, verify `/api/health`, `/robots.txt`, `/sitemap.xml`, `/api/resume/current`, `/case-study/quantum-core-x`, `/privacy-policy`, and `/admin` auth gating.
6. Keep a tagged Git release or snapshot before any future schema or rules migration so rollback is immediate.
