# Owner Verification Checklist (`VERIFY.md`)

Every item below requires owner confirmation, proof attachment, or an explicit product decision. No facts, metrics, stars, or credentials were invented.

## 1. Removed Unverifiable Project Metrics (Original Values Saved for Reference)
These numbers could not be independently verified from public repositories or automated benchmarks, so they were replaced with verified workflow labels in `src/data/portfolioData.ts`:

| Project | Removed Field | Original Unverified Value | Current Honest Value |
|---|---|---|---|
| SkillSync AI | `apiSurface` | `14 REST Endpoints` | `Career Roadmap & Skill Gap Flows` |
| SkillSync AI | `bundleOrFootprint` | `< 82 KB Client Gzip` | `TypeScript · GitHub (1 Star)` |
| SkillSync AI | `latencyBenchmark` | `P95 < 85ms Evaluation` | *(omitted)* |
| Project Management Tool | `apiSurface` | `18 RESTful Routes` | `Kanban, Sprint & Task CRUD Flows` |
| Project Management Tool | `bundleOrFootprint` | `< 94 KB Client Gzip` | *(omitted)* |
| Project Management Tool | `latencyBenchmark` | `P95 < 40ms Pipeline` | *(omitted)* |
| Simple E-commerce Store | `apiSurface` | `11 Express Endpoints` | `Catalog, Cart & Order Flows` |
| Simple E-commerce Store | `bundleOrFootprint` | `< 28 KB Zero-Framework UI` | *(omitted)* |
| Simple E-commerce Store | `latencyBenchmark` | `P95 < 15ms SQLite I/O` | *(omitted)* |
| Human Resource Management System | `apiSurface` | `24 Protected Endpoints` | `Directory, Attendance & Role Flows` |
| Human Resource Management System | `bundleOrFootprint` | `< 115 KB Modular App` | *(omitted)* |
| Human Resource Management System | `latencyBenchmark` | `P95 < 55ms Attendance Sync` | *(omitted)* |

*Note*: The visual `stackDistribution` bars are explicitly labeled **Approximate Layer Focus (Qualitative Breakdown)** so they are not mistaken for measured telemetry. If you want exact numbers restored, measure them (e.g., actual route counts and `vite build` gzip output) and link the benchmark source.

## 2. Softened Role Title
- **SkillSync AI `caseStudy.role`**: Changed from `"Lead Architect & Full Stack Developer"` to `"Full Stack Developer & System Designer"` for accurate solo/student portfolio framing. Confirm or revert if you prefer the original phrasing.

## 3. Missing Proof Links (Internships & Roles)
Add verifiable certificate or offer-letter links for these entries in `EXPERIENCES` (via `/admin` or `src/data/portfolioData.ts`):
- **CodSoft** — Web Development Intern (`Verified Internship Certificate`, no URL)
- **CodeAlpha** — Full Stack Development Intern (`Verified Internship Certificate`, no URL)
- **Thiranex** — Full Stack Web Development Intern (`Verified Internship Certificate`, no URL)
- **MyGov India** — Campus Ambassador (`Official Campus Ambassador`, no direct proof URL)
- **Certifications without URL**: `be10x — AI Tools and Claude Workshop`, `Unstop — Cloud Computing with AI`, `Unstop — Cybersecurity Mastery`.

## 4. Hero Positioning Headline & Portrait (Owner Confirmed)
- **Hero headline kept**: *"Full-stack builder. AI-curious. Shipping real products."* (with sub-label *"Aspiring Full Stack Developer & AI Enthusiast"*).
- **Hero portrait treatment kept**: Duotone hover-for-color portrait (`public/assets/aistudio/293931133_96f63d69.jpg`).

## 5. Unreferenced User Assets (Cleaned Up)
- Removed ~5.4 MB of unreferenced `public/assets/aistudio/Screenshot__*.png` attachments per owner approval.
- Retained `public/assets/aistudio/293931133_96f63d69.jpg` (`23 KB`), the active Hero portrait.

## 6. Optional External Setup Decisions
- **Custom Domain**: Set `APP_URL=https://yourdomain.com` in server env so canonical tags, OpenGraph URLs, `robots.txt`, and `sitemap.xml` emit your custom domain.
- **Cloudflare Turnstile**: Optional server-side anti-spam verification activates automatically when `TURNSTILE_SECRET_KEY` is added to server secrets.
- **GitHub Repository**: `.git` is not initialized in this container; push to GitHub to run `.github/workflows/ci.yml` automatically on PRs and pushes to `main`.
- **Enforcing CSP**: Promote `Content-Security-Policy-Report-Only` to `Content-Security-Policy` once deployed outside an embedded iframe preview.
