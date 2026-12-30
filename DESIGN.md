# DESIGN.md — Restored Original Portfolio Design System

## Concept
The active visual identity is the restored pre-Engineering Console portfolio aesthetic: rounded glass cards, indigo-to-cyan brand accents, soft atmospheric depth, crisp **Space Grotesk** display headings, **Plus Jakarta Sans** body typography, and **JetBrains Mono** technical labels. Visitors control Light/Dark mode through independent **Sun (`neural-light`)** and **Moon (`omega-dark`)** buttons in the header and privacy page, while legacy/alternative theme presets (`signal`, `paper`, `midnight`, `aurora`, `cosmic-blue`, `monochrome`) remain available via the Command Center (`⌘K`) and Owner CMS (`/admin`).

## Active Theme Priority
1. Saved manual selection in `localStorage` (`sb_portfolio_theme_variant` or legacy `sb_portfolio_theme`).
2. Operating system `prefers-color-scheme: light` (`neural-light`).
3. Default dark fallback (`omega-dark`).

## Primary Color & Typography Tokens (`omega-dark` & `neural-light`)

| Role | `omega-dark` (Default Dark) | `neural-light` (Light Mode) | Usage |
|---|---|---|---|
| Canvas (`--bg-canvas`) | `#030712` | `#f8fafc` | Primary page background |
| Primary Accent | `#6366f1` / `#4f46e5` | `#4f46e5` | Active states, primary CTAs, focus highlights |
| Secondary Accent | `#22d3ee` | `#0e7490` | Eyebrows, highlights, Recruiter Quick View CTA |
| Brand Mark Gradient (`.theme-brand-mark`) | `#4f46e5 → #22d3ee` | `#4f46e5 → #0e7490` | `SB` header badge |
| Hero Name Gradient (`.theme-brand-gradient-text`) | `#22d3ee → #818cf8 → #c4b5fd` | `#4f46e5 → #0e7490` | `Shubham Bansal.` hero display accent |
| Card Corners | `rounded-2xl` / `rounded-xl` | `rounded-2xl` / `rounded-xl` | Project cards, stat strip, modals |

- **Display**: `@fontsource/space-grotesk` (500, 600, 700) — self-hosted latin WOFF2/WOFF.
- **Body**: `@fontsource/plus-jakarta-sans` (400, 500, 600, 700) — self-hosted latin WOFF2/WOFF.
- **Mono**: `@fontsource/jetbrains-mono` (400, 500) — self-hosted latin WOFF2/WOFF.

## Performance & Accessibility Guardrails
- `data-low-power="true"` automatically pauses background decorative aurora/prism/caustic animations, disables magnetic pointer tilt overhead, and hides the 3D Core canvas toggle on software/low-power devices.
- Scroll progress updates use compositor-only `transform: scaleX(...)` via refs rather than per-frame React state updates.
- All modals expose `role="dialog"`, `aria-modal="true"`, accessible labels, and `Escape` dismissal; the navbar includes a keyboard skip link (`Skip to content` → `#main-content`) and `aria-pressed` states on both Sun and Moon controls.

## Historical References
- Pre-redesign visual baselines live in `docs/design/before-desktop-home.png`, `docs/design/before-desktop-work.png`, and `docs/design/before-mobile-work.png`.
