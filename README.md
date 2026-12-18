# Shubham Bansal — Full Stack Developer Portfolio

<p align="center">
  <a href="https://shubham-bansal-full-stack-developer-portfolio.ai.studio/"><strong>🌐 OPEN LIVE PORTFOLIO</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/SHUBHAMBANSAL58"><strong>GITHUB PROFILE</strong></a>
  &nbsp; · &nbsp;
  <a href="https://www.linkedin.com/in/shubham-bansal-600099424"><strong>LINKEDIN</strong></a>
</p>


An interactive, full-stack developer portfolio built for **Shubham Bansal** (B.Tech CSE, IMS Engineering College, AKTU), featuring a Three.js hero constellation, dual WCAG 2.2 AA Dark/Light design system, server-side Gemini AI portfolio assistant, 4-tier architecture explorer, simulated responsive project previews, and dual-layer Firestore + Cloud SQL persistence.

---

## Problem Statement

Static developer portfolios rarely demonstrate real engineering depth—recruiters and technical reviewers often only see bullet points and screenshots without seeing architecture decisions, live API handling, responsive UI behavior, or verified testing discipline. This project serves both as a showcase of Shubham's work and as an interactive full-stack engineering demonstration.

---

## Core Features

- **Cinematic Ambient & 3D Hero System**: A theme-aware CSS atmosphere with animated gradient orbs, technical grid, orbital rings, and light sweeps, paired with a Three.js particle constellation, wireframe orbital geometry, pointer-responsive motion, reduced-motion support, viewport-aware rendering, WebGL recovery, and resource cleanup.
- **Signature Hero Micro-Interactions**: Animated role transitions, floating identity chips, layered visual-frame accents, and shared card/button interaction polish without adding runtime dependencies.
- **Adaptive Dual-Theme System (Dark & Light Mode)**: CSS custom property token architecture (`src/index.css`) with pre-paint `localStorage` bootstrap (`index.html`), dynamic Three.js material switching (`ThreeCanvas.tsx`), and automated WCAG 2.2 AA contrast verification (`src/utils/wcag-contrast.test.ts`).
- **Command Center (`⌘K` / `Ctrl+K`)**: Keyboard-accessible quick launcher for navigating sections, opening projects, downloading the resume, launching the 4-tier Architecture Explorer, or generating project READMEs.
- **Featured Projects Showcase**:
  - Multi-filter filtering by category (`All`, `Web`, `AI/ML`, `Tools`) and technical stack tags (`src/components/Projects.tsx`).
  - Automatic word-count & estimated reading time badges (`src/utils/readingTime.ts`).
  - Simulated **Responsive Live Preview Modal** (`Desktop 1280×800`, `Tablet 768×1024`, `Mobile 390×844`) with interactive sandboxes for all featured projects (`src/components/LivePreviewModal.tsx`).
  - Detailed **Case Study Modal** and **4-Tier Architecture Explorer** (`Frontend`, `API`, `Backend`, `Database` + step-by-step data flow trace).
  - Live **Project View Counter** backed by Cloud Firestore with `localStorage` fallback.
- **Grounded Multi-Turn AI Portfolio Assistant**: Powered by `@google/genai` on the Express server (`POST /api/chat`), supporting persona modes (`Portfolio Guide`, `Technical Architect`, `Fast Q&A`), Google Search Grounding toggle, verified portfolio context grounding, and graceful offline fallback (`src/lib/gemini.ts`).
- **Dual-Persistence Contact Pipeline**: Client validation + Firebase Firestore persistence + server-side `POST /api/contact` persistence to PostgreSQL (Cloud SQL via Drizzle ORM when configured) with a direct `mailto:` fallback.
- **In-Browser README.md Generator & Recruiter Quick View**: Instant Markdown documentation export (`src/utils/readmeGenerator.ts`) and a 30-second candidate summary dossier (`src/components/RecruiterModal.tsx`).

---

## System Architecture

```text
Browser (React 19 + TypeScript + Tailwind CSS v4 + Three.js)
  ├── ThemeContext + ErrorBoundary + Lazy-Loaded Modals
  ├── Firebase Web SDK (Firestore projectViews/contactMessages/chatSessions + Analytics)
  └── Fetch JSON API Requests
        │
        ▼
Express Server (server.ts, Port 3000)
  ├── Security Headers + JSON Body Cap (64kb) + Sliding-Window Rate Limiter
  ├── GET  /api/health   -> Service & integration readiness check
  ├── POST /api/chat     -> @google/genai SDK (GEMINI_API_KEY) + grounded fallback
  └── POST /api/contact  -> Firebase Admin optionalAuth -> Drizzle ORM (PostgreSQL)
```

---

## Project Structure

```text
├── server.ts                          # Express API server & Vite SSR/SPA host
├── index.html                         # SEO metadata, Schema.org JSON-LD, pre-paint theme script
├── firestore.rules                    # Hardened Firestore security rules
├── firebase-blueprint.json            # Firestore collection schema definitions
├── firebase-applet-config.json        # Firebase project client configuration
├── SECURITY.md                        # Vulnerability reporting & security architecture
├── public/
│   └── Shubham_Bansal_Resume.pdf      # Downloadable resume PDF
└── src/
    ├── App.tsx                        # Root application shell & lazy-loaded modals
    ├── index.css                      # Tailwind v4 + Dark/Light CSS tokens & utility classes
    ├── components/                    # Navbar, Hero, Projects, LivePreviewModal, AIAssistantModal, etc.
    ├── context/                       # ThemeContext
    ├── data/                          # portfolioData.ts & projectArchitectures.ts
    ├── db/                            # Drizzle ORM connection & PostgreSQL schema
    ├── lib/                           # gemini.ts, firebase.ts, firebase-admin.ts
    ├── middleware/                    # Firebase Admin Bearer token verification
    ├── types/                         # TypeScript domain interfaces
    └── utils/                         # Validation, rate limiter, reading time, README generator & tests
```

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Three.js, Lucide Icons
- **Backend**: Node.js, Express, `tsx`, Drizzle ORM (`pg`), Firebase Admin SDK
- **AI & Cloud**: Google Gemini API (`@google/genai`), Cloud Firestore, Firebase Analytics, optional Cloud SQL (PostgreSQL)
- **Testing & Tooling**: Node.js built-in test runner (`node:test`), TypeScript compiler (`tsc --noEmit`)

---

## Environment Variables

Configure variables locally using `.env.example` (never commit secrets or real `.env` files):

| Variable       | Required | Used By                         | Purpose                                                     |
| -------------- | -------- | ------------------------------- | ----------------------------------------------------------- |
| `GEMINI_API_KEY` | Optional (for live AI) | `server.ts` / `src/lib/gemini.ts` | Server-side `@google/genai` chat responses (falls back to grounded local replies if unset) |
| `APP_URL`      | Optional | Deployment / Hosting            | Public base URL for the hosted Cloud Run / app instance     |
| `SQL_HOST`     | Optional | `src/db/index.ts`               | Cloud SQL PostgreSQL host for server-side contact persistence |
| `SQL_USER`     | Optional | `src/db/index.ts`               | PostgreSQL username                                         |
| `SQL_PASSWORD` | Optional | `src/db/index.ts`               | PostgreSQL password                                         |
| `SQL_DB_NAME`  | Optional | `src/db/index.ts`               | PostgreSQL database name                                    |

---

## Getting Started

### Prerequisites

- Node.js `v20+` (or `v18+`)
- `npm` or `bun`

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template (optional for live Gemini/SQL)
cp .env.example .env

# 3. Start full-stack dev server on http://localhost:3000
npm run dev
```

### Verification Commands

```bash
# Run all unit tests (validation, reading time, WCAG contrast, rate limiter, ErrorBoundary, etc.)
npx tsx --test src/utils/*.test.ts src/components/*.test.ts

# TypeScript static typecheck
npm run lint

# Build production client bundle
npm run build

# Start production Express server serving dist/
NODE_ENV=production npm start
```

---

## Security & Privacy

- API keys (`GEMINI_API_KEY`) and database credentials remain strictly server-side (`process.env`).
- `POST /api/chat` and `POST /api/contact` apply payload validation, truncation caps, and sliding-window rate limiting.
- Firestore writes and reads are governed by `firestore.rules`. See [`SECURITY.md`](./SECURITY.md) for responsible disclosure instructions.

---

## Known Limitations & Future Improvements

- **External API Dependencies**: Live GitHub repository cards (`GitHubActivity.tsx`) depend on the unauthenticated GitHub REST API rate limit and automatically fall back to curated repository metadata when rate-limited or offline.
- **Simulated Live Previews**: The interactive project sandboxes inside `LivePreviewModal.tsx` are client-side interactive simulations rather than externally hosted live backend deployments for each sub-project.
- **Future Improvements**:
  - Server-side caching proxy for GitHub repository stats to avoid client IP rate limits.
  - Dedicated recruiter inbox / admin dashboard gated behind Firebase Authentication custom claims.
  - Automated end-to-end Playwright CI workflow alongside CodeQL static analysis.

---

## Contact & Author

- **Name**: Shubham Bansal
- **Email**: [bansalshubham182@gmail.com](mailto:bansalshubham182@gmail.com)
- **GitHub**: [github.com/SHUBHAMBANSAL58](https://github.com/SHUBHAMBANSAL58)
- **LinkedIn**: [linkedin.com/in/shubham-bansal-600099424](https://www.linkedin.com/in/shubham-bansal-600099424)
