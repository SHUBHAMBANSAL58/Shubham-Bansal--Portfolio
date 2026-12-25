# DESIGN.md — Engineering Console

## Concept
A high-contrast, build-log inspired portfolio where every section is indexed like an engineering console (`01 — WORK`, `02 — EXPERIENCE & SKILLS`, `03 — PROOF`, `04 — CONTACT`). Hairline borders, zero card drop shadows, crisp `0–2px` corners, wide **Syne** display headlines paired with **Inter** body copy and **JetBrains Mono** metadata keep focus on real shipped work. All six legacy theme presets (`omega-dark`, `neural-light`, `midnight`, `aurora`, `cosmic-blue`, `monochrome`), the Owner CMS (`/admin`), and interactive tooling remain intact.

## Color & Typography Tokens (`signal` default dark & `paper` light)

| Role | `signal` (Default Dark) | `paper` (Light Counterpart) | Usage |
|---|---|---|---|
| Canvas (`--bg-canvas`) | `#07080B` | `#F5F2EA` | Primary page background |
| Card (`--bg-card`) | `#0E1116` | `#FFFDF8` | Hairline-bordered containers |
| Primary Ink (`--text-primary`) | `#F3F1EA` | `#0B0C0F` | Display headlines & key copy |
| Accent (`--text-accent`) | `#FF5B2E` | `#B93814` (AA ≥ 4.5:1 text) | Eyebrows, active links, primary focus ring |
| Primary Button (`--btn-primary-*`) | `#FF5B2E` bg / `#07080B` ink | `#FF5B2E` bg / `#0B0C0F` ink | Primary CTAs (`View selected work`, `Ask AI`) |
| Live Status Mint (`--text-cyan-accent`) | `#7CF4D2` | `#0E6B56` | Strictly reserved for live/availability indicators |
| Radius | `2px` (`0–2px` layout, pills only for status chips) | `2px` | Cards, buttons, dialogs |

- **Display**: `@fontsource/syne` (700, 800) — self-hosted (`28 KB` latin WOFF2).
- **Body**: `@fontsource/inter` (400, 500, 600) — self-hosted (`72 KB` latin WOFF2).
- **Mono / Index**: `@fontsource/jetbrains-mono` (400, 500) — self-hosted (`43 KB` latin WOFF2).

## Motion System

| Interaction | Behavior | Reduced Motion / Low-Power |
|---|---|---|
| Hero Intro | `<= 1.8s` GSAP staggered reveal + `820ms` eyebrow scramble; click or key skips immediately | Auto-skipped, immediate opacity `1` |
| Scroll Reveal | `useScrollReveal` with `amount: 'some'`, `once: true`, bounding-rect latch + `650ms` safety timer | Immediate visible state |
| Tech Marquee | Continuous horizontal ticker driven by CMS `skillCategories`; pauses on hover/focus | Static wrap |
| Featured Work Rail | Horizontal scroll-snap on desktop with `←`/`→` keyboard nav; vertical stack on mobile | Native scrolling |
| Case Study Route | `document.startViewTransition` morph between project cover and `/work/:slug` hero | Instant swap |
| Reticle Cursor | `56px` `#FF5B2E` pointer reticle (`VIEW` / `OPEN` / `COPY` labels) | Disabled on touch & low-power |
| Experience Rail | Scroll-scrubbed `2px` `#FF5B2E` timeline rail | Static hairline |

## Signature Moments & Rationale
1. **Console Hairline Hero with Duotone Portrait**: Frames the portrait in subtle orange/charcoal duotone that reveals natural color on hover, paired with a skippable monospace scramble and live computed stat strip (`8 / 10 / 4 / 5`) fitting above `1440×900`.
2. **Indexed Horizontal Work Scroller**: Numbered case-study cards (`01`–`08`) with keyboard navigation, top-4 tech chips, and morphing View Transitions into `/work/:slug`.
3. **Live `RightNowPanel` + `build` Terminal Easter Egg**: Shows latest real GitHub repo push from `/api/github/repos` (mint dot, hides cleanly if offline) and lets visitors type `build` anywhere outside inputs to launch the interactive Developer Terminal.

## Reversible Owner Decisions
- `src/utils/theme.ts` and `src/utils/designTokens.ts` isolate `signal`/`paper` so owners can revert the default variant or customize accent colors via Owner CMS without touching component layouts.
- Legacy 6 themes, `OmegaCoreCanvas`, `TechnologyConstellation`, and full `Projects` filter/compare/galaxy catalog remain selectable and untouched.
- Screenshot comparisons live under `docs/design/` (`before-*.png` and `after-*.png`).
