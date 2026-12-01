# Security Policy

## Supported Versions

Security updates and patches are actively maintained for the current major release of the **Shubham Bansal Developer Portfolio** (`1.x`).

| Version | Supported          | Notes                                              |
| ------- | ------------------ | -------------------------------------------------- |
| 1.x     | :white_check_mark: | Active portfolio web application & API proxy layer |
| < 1.0   | :x:                | Legacy prototypes (no longer maintained)           |

## Reporting a Vulnerability

If you discover a potential security issue, misconfiguration, or vulnerability in this repository or its deployed preview endpoints, please report it responsibly rather than opening a public issue.

- **Direct Security Contact**: [bansalshubham182@gmail.com](mailto:bansalshubham182@gmail.com)
- **GitHub Private Reporting**: Use the repository's **Security -> Advisories -> Report a vulnerability** workflow if enabled.

Please include:
1. A clear description of the vulnerability and affected file, route, or Firestore rule.
2. Minimal reproduction steps or request/response observations (avoid destructive testing against production databases or external APIs).
3. Potential impact assessment and, if known, a suggested remediation.

### Response Timeline

- **Initial Acknowledgment**: Within 48 hours of receipt.
- **Triage & Assessment**: Within 5 business days with severity classification.
- **Remediation & Disclosure**: Confirmed issues are patched promptly on `main`, and reporters are notified once a fix is verified.

## Security Architecture & Scope

This application applies defense-in-depth across its frontend, backend proxy, and database layers:

- **Server-Side Secret Isolation**: `GEMINI_API_KEY` and optional PostgreSQL credentials (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) are consumed strictly on the Express server (`server.ts`, `src/lib/gemini.ts`, `src/db/index.ts`) and are never bundled into client assets.
- **Input Validation & Rate Limiting**: `POST /api/chat` and `POST /api/contact` enforce payload size caps, strict field validation/sanitization, model/role allowlists, and sliding-window rate limiting.
- **Database Access Controls**:
  - **Cloud Firestore (`firestore.rules`)**: Enforces schema validation, field length bounds, monotonic counter updates on `projectViews`, and authenticated ownership/admin guards on private user and inquiry records.
  - **Cloud SQL PostgreSQL (`src/db/schema.ts`)**: Uses Drizzle ORM parameterized queries to prevent SQL injection.
- **Authentication Verification (`src/middleware/auth.ts`)**: Verifies Firebase ID tokens via `firebase-admin` on the server when Bearer credentials are provided.
- **XSS & Header Hardening**: React JSX auto-escaping is used throughout (no raw HTML injection), `X-Powered-By` is disabled, and `X-Content-Type-Options: nosniff` + `Referrer-Policy` headers are served by Express.

## Out of Scope

- Third-party OAuth/external provider availability (GitHub public REST API, Google Fonts, Firebase infrastructure).
- Browser extensions or local client-side modifications made by the visitor.
