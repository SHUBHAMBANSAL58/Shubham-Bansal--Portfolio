# Owner Verification Checklist (`VERIFY.md`)

Every item below requires owner confirmation, proof attachment, or an explicit product decision. No facts, metrics, stars, or credentials were invented.

## 1. Removed Unverifiable Project Metrics (Original Values Saved for Reference)
These numbers could not be independently verified from public repositories or automated benchmarks, so they were replaced with verified workflow labels in `src/data/portfolioData.ts`:

| Project | Removed Field | Original Unverified Value | Current Honest Value |
|---|---|---|---|
| SkillSync AI | `apiSurface` | `14 REST Endpoints` | `Career Roadmap & Skill Gap Flows` |
| SkillSync AI | `bundleOrFootprint` | `< 82 KB Client Gzip` | `TypeScript · GitHub (1 Star)` |
| SkillSync AI | `latencyBenchmark` | `P95 < 85ms Evaluation` | *(omitted)* |

*Note*: The visual `stackDistribution` bars are explicitly labeled **Approximate Layer Focus (Qualitative Breakdown)** so they are not mistaken for measured telemetry. If you want exact numbers restored, measure them (e.g., actual route counts and `vite build` gzip output) and link the benchmark source.

## 2. Softened Role Title
- **SkillSync AI `caseStudy.role`**: Changed from `"Lead Architect & Full Stack Developer"` to `"Full Stack Developer & System Designer"` for accurate solo/student portfolio framing. Confirm or revert if you prefer the original phrasing.

## 3. Missing Proof Links (Internships & Roles — Synced to Latest CV)
Add verifiable certificate or offer-letter links for these active CV entries in `EXPERIENCES` (via `/admin` or `src/data/portfolioData.ts`):
- **Codec Technologies India** — Winter Intern (Web Developer), Dec 2026 – Present (`Hybrid · 6-month internship: 22 Dec 2026 – 22 Jun 2027`)
- **CodSoft** — Web Development Intern, Nov 2026 – Dec 2026 (`Certificate of Completion`, no direct proof URL)
- **InternNova** — Web Development Intern, Nov 2026 – Dec 2026 (`Certificate of Completion`, no direct proof URL)
- **Google Student Ambassador 2026** — India, Dec 2026 – Present (no direct proof URL)
- **MyGov India** — Campus Ambassador, Oct 2026 – Present (no direct proof URL)
- **Certifications without URL**: `Google Prompting Essentials Specialization`, `Building an App with Code Agents & MongoDB`, `AI Tools & Claude Workshop`, `CCNA - Networking`, `Cloud Computing with AI; Cybersecurity Mastery`, `OOP Using Python; Programming Fundamentals Using Python`.

*Historical note*: Superseded earlier internship records (`CodeAlpha`, `Thiranex`) were removed from active CV data (`src/data/portfolioData.ts`). Their legacy IDs remain listed only in `src/services/baselinePortfolio.ts` so the Admin CMS one-click Purge tool can delete stale Firestore records if still present.

## 4. Hero Positioning Headline & Portrait (Restored Original Design)
- **Hero headline**: *"Hi, I'm Shubham Bansal."* with rotating subtitle starting at *"Aspiring Full Stack Developer & AI Enthusiast"* and eyebrow *"BUILD. INNOVATE. ENGINEER THE FUTURE."*
- **Hero portrait treatment**: Natural full-color rounded portrait (`public/assets/aistudio/293931133_96f63d69.jpg`) with optional `3D Core` / `Photo` toggle (`OmegaCoreCanvas`) when low-power mode is off.

## 5. Unreferenced User Assets (Cleaned Up)
- Removed ~5.4 MB of unreferenced `public/assets/aistudio/Screenshot__*.png` attachments per owner approval.
- Retained `public/assets/aistudio/293931133_96f63d69.jpg` (`23 KB`), the active Hero portrait.

## 6. Optional External Setup Decisions
- **Custom Domain**: Set `APP_URL=https://yourdomain.com` in server env so canonical tags, OpenGraph URLs, `robots.txt`, and `sitemap.xml` emit your custom domain.
- **Cloudflare Turnstile**: Optional server-side anti-spam verification activates automatically when `TURNSTILE_SECRET_KEY` is added to server secrets.
- **GitHub Repository**: `.git` is not initialized in this container; push to GitHub to run `.github/workflows/ci.yml` automatically on PRs and pushes to `main`.
- **Enforcing CSP**: Promote `Content-Security-Policy-Report-Only` to `Content-Security-Policy` once deployed outside an embedded iframe preview.
