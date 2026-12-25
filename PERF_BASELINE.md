# Performance Report — Before vs After (Phases 0–7)

*Note: Lighthouse CLI is not installed in this container; all measurements come directly from `vite build`, filesystem stats, unit tests, and headless Chromium QA.*

## Verification Summary
- `bun install --frozen-lockfile`: Exit 0 (528 installs across 629 packages, no changes)
- `bun run typecheck` (`tsc --noEmit`): Exit 0
- `bun run test`: **153/153 passed** (17 suites, 0 failed, `14.20s`, includes all 6 WCAG 2.2 AA theme contrast tests)
- `bun run lint:rules` (`eslint firestore.rules`): Exit 0
- `bun run build` (`vite 8.3.7`): Exit 0 (`2.30s`, zero warnings)
- Headless Chromium QA (`1280×800`, `768×1024`, `390×844`, `360×844`): **0 errors, 0 warnings, 0 horizontal overflow** across `/`, `/work/aethergrid`, `/privacy-policy`, and signed-out `/admin` gate.

## Before vs After Comparison
| Metric | Phase 0 Baseline | Final After Upgrades | Change |
|---|---:|---:|---:|
| `public/favicon.ico` | 636 KB | **5.4 KB** | **−99.1%** |
| `public/og-image.png` (1200×630) | *(missing)* | **65 KB** | Added |
| `public/Shubham_Bansal_Resume.pdf` | 1.6 KB (broken xref) | **9.3 KB** (valid single-page ATS PDF) | Fixed & verified |
| `src/assets/images/` duplicates | 2.9 MB (unused) | **0 B** (removed) | **−2.9 MB** |
| Project card image (`aethergrid` example) | 715 KB JPG (eager preloaded) | **26 KB / 49 KB / 76 KB WebP** (lazy `<picture>` srcset) | **−89% to −96%** |
| Google Fonts families loaded | 6 families | **2 families** (`Plus Jakarta Sans`, `JetBrains Mono`) | **−4 families** |
| Unused `motion` dependency | Installed (`^12.23.24`) | **Removed** | Cleaner lockfile |
| `Projects-*.js` chunk | 124.10 kB (24.23 kB gzip) | **111.34 kB (22.02 kB gzip)** | **−10.3%** |
| `CaseStudyPage-*.js` (`/work/:slug`) | *(none)* | **18.66 kB (3.63 kB gzip)** | Lazy-loaded |
| `index-*.js` entry chunk | 306.19 kB (81.01 kB gzip) | **307.57 kB (81.22 kB gzip)** | +0.21 kB gzip |
| `index-*.css` | 213.87 kB (30.57 kB gzip) | **214.09 kB (30.61 kB gzip)** | +0.04 kB gzip |
| Canonical `/sitemap.xml` | `#anchor` fragments | **10 canonical URLs** (`/`, `/privacy-policy`, 8 `/work/:slug`) | Fixed |

## Engineering Console Redesign — After Measurements
*Note: Lighthouse CLI is not installed in this container; measurements come directly from `vite build`, filesystem stats, `bun run test`, and headless Chromium (`1440×900`, `390×844`).*

- `bun run typecheck` (`tsc --noEmit`): Exit 0
- `bun run lint:rules` (`eslint firestore.rules`): Exit 0
- `bun run test`: **156/156 passed** (17 suites, 0 failed, `9.20s`, including `signal` & `paper` WCAG 2.2 AA contrast tests + `lowPower` unit tests)
- `bun run build` (`vite 8.3.7`): Exit 0 (`2.00s`, zero warnings)
- Headless Chromium QA (`1440×900`, `390×844`): **0 errors, 0 warnings, 0 horizontal overflow** across `/`, `signal` ↔ `paper` toggle, `build` terminal easter egg, mobile full-screen menu, Command Center, and `/work/skillsync-ai`.

| Metric | Prior Phase 7 After | Engineering Console Final | Change |
|---|---:|---:|---:|
| `index-*.js` entry chunk | 307.57 kB (81.22 kB gzip) | **273.79 kB (74.98 kB gzip)** | **−11.0% (−6.24 kB gzip)** |
| `index-*.css` | 214.09 kB (30.61 kB gzip) | **253.50 kB (47.96 kB gzip)** | +17.35 kB gzip (includes `@fontsource` declarations) |
| `Projects-*.js` chunk | 111.34 kB (22.02 kB gzip) | **121.34 kB (24.20 kB gzip)** | +2.18 kB gzip (adds `FeaturedWorkScroller`) |
| `CaseStudyPage-*.js` | 18.66 kB (3.63 kB gzip) | **18.74 kB (3.69 kB gzip)** | +0.06 kB gzip |
| External Google Fonts requests | 2 families (external) | **0 external requests** (self-hosted WOFF2) | Eliminated font-load stalls |
| Self-hosted Latin WOFF2 total | — | **143 KB** (`Syne` 28 KB, `Inter` 72 KB, `JetBrains Mono` 43 KB) | Local immutable cache |
| Hero stat strip above `1440×900` fold | *(below fold)* | **`bottom: 811px` / `900px`** | Fits completely above fold |
| Unit tests passing | 153/153 | **156/156** | +3 tests (`signal`, `paper`, `lowPower`) |

## Console Polish, Latin Font Subsetting & Asset Cleanup — Final Measurements
- `bun run typecheck` (`tsc --noEmit`): Exit 0
- `bun run lint:rules` (`eslint firestore.rules`): Exit 0
- `bun run test`: **156/156 passed** (17 suites, 0 failed, `9.09s`)
- `bun run build` (`vite 8.3.7`): Exit 0 (`1.88s`)
- Headless Chromium QA (`1440×900`): **0 overflow, clean `paper` light mode & `signal` dark mode rendering** across `/` hero (`docs/design/after-1440-paper-hero.png`), `ResumeModal`, `/work/skillsync-ai` (`docs/design/after-1440-casestudy.png`), and `/privacy-policy`. *(Note: `/work/skillsync-ai` logs an expected offline Firestore channel 404 only after ~60s idle in the unprovisioned preview environment.)*

| Metric | Prior Redesign | After Cleanup & Subsetting | Change |
|---|---:|---:|---:|
| `index-*.js` entry chunk | 273.79 kB (74.98 kB gzip) | **273.18 kB (74.78 kB gzip)** | **−0.61 kB (−0.20 kB gzip)** |
| `index-*.css` | 253.50 kB (47.96 kB gzip) | **198.64 kB (31.51 kB gzip)** | **−54.86 kB (−16.45 kB / −34.3% gzip)** |
| Emitted `@fontsource` files | 72 files (all subsets) | **14 files** (7 `.woff2` + 7 `.woff`, latin only) | **−58 files (−80.6%)** |
| `public/assets/aistudio/` | ~5.5 MB (incl. unused PNGs) | **23 KB** (`293931133_96f63d69.jpg` only) | **−5.4 MB** |
| `CaseStudyPage-*.js` | 18.74 kB (3.69 kB gzip) | **19.42 kB (3.79 kB gzip)** | Console styling parity |
| `ResumeModal-*.js` | *(baseline)* | **20.36 kB (4.37 kB gzip)** | Aligned toolbar header |
| Unit tests passing | 156/156 | **156/156** | All green |

- Note: `.git` is not initialized in this container; history is logged in `CHANGELOG.md`.

