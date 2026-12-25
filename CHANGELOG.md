# Changelog

All notable changes for Shubham Bansal's Portfolio upgrades are recorded here by phase.
*(Note: `.git` is not initialized in this container environment, so phase history is tracked directly in this file.)*

## Phase 0 — Baseline & Verification Scripts
- Recorded build, chunk, asset, rules, and unit test baselines in `PERF_BASELINE.md`.
- Added `typecheck`, `test`, and `lint:rules` npm scripts in `package.json`.
- Renamed package metadata from `react-example@0.0.0` to `shubham-bansal-portfolio@1.0.0`.

## Phase 1 — Trust & Correctness
- Removed 12 unverifiable `stackMetrics` claims from the first 4 projects in `src/data/portfolioData.ts`; made `apiSurface`, `bundleOrFootprint`, and `latencyBenchmark` optional in `src/types/portfolio.ts` and `src/components/ProjectStackMetrics.tsx`.
- Softened SkillSync AI role phrasing to `"Full Stack Developer & System Designer"` (original saved in `VERIFY.md`).
- Added `getDerivedPortfolioStats()` in `src/data/portfolioData.ts` and wired it into `getBaselineSiteConfig()` in `src/services/portfolioCms.ts`.
- Added deterministic single-page ATS-friendly PDF generator (`scripts/generate-resume-pdf.ts`) with exact xref byte-offset self-validation and regenerated `public/Shubham_Bansal_Resume.pdf` (9,295 bytes, `y_bottom=102.6pt`).

## Phase 2 — Sharing & SEO
- Generated 1200×630 8-bit `public/og-image.png` (65 KB).
- Added `<link rel="canonical">`, `og:url`, `og:image`, `og:image:width/height/alt`, `twitter:image`, and `twitter:image:alt` in `index.html`.
- Fixed Schema.org `alumniOf` -> `affiliation` on IMS Engineering College and added `image` to `Person`.
- Replaced `#anchor` sitemap entries with canonical `/`, `/privacy-policy`, and `/work/:slug` URLs in `server.ts`; removed stale `public/sitemap.xml`.
- Added dynamic `GET /robots.txt` using `APP_URL` and server-side HTML SEO/JSON-LD (`SoftwareSourceCode`) injection for production `/work/:slug` and `?project=...` routes.

## Phase 3 — Performance & Assets
- Replaced 636 KB `public/favicon.ico` with 5.4 KB ICO, crisp `favicon.svg`, `favicon.png` (1.3 KB), `apple-touch-icon.png` (7.6 KB), `icon-192.png` (8.1 KB), `icon-512.png` (16 KB), and `icon-512-maskable.png` (12 KB); updated `public/manifest.webmanifest`.
- Removed 2.9 MB unreferenced duplicate images in `src/assets/images/` (left `public/assets/aistudio/Screenshot__*.png` untouched pending owner decision in `VERIFY.md`).
- Generated `640`, `960`, and `1280` px WebP variants for all 8 project preview images; added `src/utils/responsiveImage.ts` and `<picture>`/`srcSet`/`loading="lazy"`/`width`/`height` in `ProjectPreviewCarousel.tsx` (removing eager full-JPG preloading).
- Added `width={460} height={460} fetchPriority="high"` on `Hero.tsx` portrait.
- Trimmed Google Fonts in `index.html` from 6 families to 2 (`Plus Jakarta Sans` & `JetBrains Mono`).
- Removed unused `motion` dependency via `bun remove motion`.

## Phase 4 — Security Hardening
- Added `Content-Security-Policy-Report-Only` header with explicit allowlists in `server.ts` (safe for iframe preview).
- Hardened `Contact.tsx` and `POST /api/contact` with a hidden honeypot (`website`), minimum submit-time check (`startedAt`), and optional server-side Cloudflare Turnstile verification (`TURNSTILE_SECRET_KEY`).
- Documented owner Firebase key restrictions, headers, anti-spam, and AI caps in `SECURITY.md`.

## Phase 5 — Case Studies & Experience
- Added lazy-loaded, deep-linkable `/work/:slug` `CaseStudyPage.tsx` with `SoftwareSourceCode` JSON-LD, WebP hero preview, architecture breakdown, technical decisions, Ask AI trigger, and Next/Prev navigation.
- Added crawlable `/work/:slug` permalink anchors in `Projects.tsx`.

## Phase 6 — Engineering Quality & Documentation
- Added `.github/workflows/ci.yml` (`bun install --frozen-lockfile`, `typecheck`, `test`, `lint:rules`, `build`, bundle check, non-blocking `bun audit`) while keeping existing `codeql.yml`.
- Updated `README.md` with `/work/:slug`, new scripts, `TURNSTILE_SECRET_KEY`, and **"How to Add a Project"**.

## Engineering Console Redesign (`signal` & `paper`)
- Introduced default dark **`signal`** (`#07080B`, `#0E1116`, `#F3F1EA`, `#FF5B2E`, `#7CF4D2` mint) and light counterpart **`paper`** (`#F5F2EA`, `#FFFDF8`, `#0B0C0F`, `#FF5B2E` fill, `#B93814` AA text) while keeping all 6 legacy themes, Owner CMS (`/admin`), and interactive features intact.
- Replaced external Google Fonts with self-hosted `@fontsource/syne`, `@fontsource/inter`, and `@fontsource/jetbrains-mono` WOFF2 bundles.
- Added `src/utils/lowPower.ts`, `src/utils/viewTransition.ts`, `src/components/TechMarquee.tsx`, `src/components/FeaturedWorkScroller.tsx`, and `src/components/RightNowPanel.tsx` (live GitHub latest repo/push).
- Redesigned `Navbar` (4 indexed links + theme toggle + `⌘K Menu` + scroll progress + full-screen mobile menu), `Hero` (hairline grid, skippable intro, duotone-to-color portrait, 3 CTAs, computed count-up stats), `Projects` (horizontal snap rail with View Transitions), `Experience`, `Skills`, `Certifications`, `AchievementsSection`, `Contact`, `Footer`, `CustomCursor` (56px reticle), and `BackgroundGlow`.
- Fixed `useScrollReveal` blank-section bug by unwrapping `Hero` and adding `amount: 'some'` + bounding-rect/timer safety latches.
- Wired `build` keyboard easter egg to open `DeveloperTerminalModal`.
- Added `signal` & `paper` palettes to `OmegaCoreCanvas`, `TechnologyConstellation`, and `nexusCompanionEngine`; updated `designTokens.ts` preset guard so legacy indigo CMS defaults no longer override `signal`/`paper` tokens, fonts, or `2px` radii.
- Fixed duplicate `IST IST` hero clock suffix, tuned wide Syne display heading clamps so the entire hero + 4-stat strip fits above `1440×900`, removed unused `ScrollProgressBarWrapper` in `App.tsx`, and restyled floating `Ask AI Assistant` and `Projects` header controls to `2px` console corners.
- Added `DESIGN.md`, updated `PERF_BASELINE.md`, and saved before/after screenshots under `docs/design/`.

## Console Styling Parity, Asset Cleanup & Font Subsetting
- Completed Engineering Console styling (`0–2px` borders, hairline dividers, theme CSS tokens, zero legacy indigo) across all remaining modals and subpages: `ProjectModal`, `ReadmeGeneratorModal`, `ProjectComparisonModal`, `ReadingTimeBadge`, `ProjectStackMetrics`, `ArchitectureExplorerModal`, `PresentationModeModal`, `GuidedTourOverlay`, `LivePreviewModal`, `PortfolioMapModal`, `ProjectPreviewCarousel`, `DynamicSectionRenderer`, `GitHubActivity`, and `PrivacyPolicyPage`.
- Improved `ResumeModal` header alignment so the close button stays pinned top-right and the role-lens switcher balances cleanly with `Copy Text CV`, `PDF`, and `Print`.
- Deleted ~5.4 MB of unreferenced `public/assets/aistudio/Screenshot__*.png` files, leaving only the active hero portrait (`293931133_96f63d69.jpg`, 23 KB).
- Trimmed `@fontsource/*` imports in `src/main.tsx` to latin-only weights (7 `.woff2` + 7 `.woff`, down from 72 emitted font files), cutting `index-*.css` from `47.96 kB` gzip to `31.51 kB` gzip (−34.3%).
- Verified `paper` light mode hero, `ResumeModal`, `/work/skillsync-ai` case study, and `/privacy-policy` in headless Chromium (`1440×900`, zero horizontal overflow); refreshed `docs/design/after-1440-paper-hero.png` and `docs/design/after-1440-casestudy.png`.

