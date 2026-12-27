# Full-stack workspace update

- Added MongoDB models, validation and protected REST routes for workers, schedules and expenses.
- Connected the remaining workspace pages and report export to authenticated source records.
- Replaced demo account/profile/settings with server-backed identity, preferences, theme, and password update.
- Added live on-screen alerts, project/worker reference selectors, owner isolation and linked-record delete handling.
- Preserved existing project records and visual styling. Legacy browser-only data is not automatically imported.

## Security review update

- Remediated known dependency audit findings in both frontend and backend, including upgraded MongoDB driver and Mongoose 9.
- Migrated authentication to revocable, HttpOnly JWT cookies and origin-verified JSON requests.
- Added login/registration/sensitive-operation limits, sanitized error responses, no-store API cache policy and restrictive production CSP.
- Added configuration validation, root secret exclusions, same-origin deployment support, CSV hardening, and automated security regression checks.

## Frontend refresh

- Introduced an original evergreen/concrete visual identity, responsive public landing page, updated registration and sign-in design, and locally bundled construction photography-style artwork.
- Restyled dashboard navigation, metrics, data tables, filters, forms, details, settings, profile and reports. Light and dark themes remain tied to account preferences.
- Added a project health chart and mobile-friendly project summaries based solely on authenticated records. Budget KPI amounts use Indian compact units (Cr/L); exact amounts remain available.
- Existing authentication, backend endpoints, MongoDB schema, user data, CRUD operations, account settings, and dependency locks are unchanged. New accounts still start empty.

## Password minimum adjustment

- Registration and password change now accept passwords of at least eight Unicode code points, with the existing 72 UTF-8-byte limit. Existing passwords and sessions are unaffected; hashing, rate limits, cookie security and other protections are unchanged. An eight-character minimum is a user-requested trade-off, not current NIST password-only guidance.

## Progressive Web App (PWA)

- Added a web app manifest, desktop/mobile icons derived from the existing logo,
  and Apple home-screen metadata for installation from compatible browsers.
- Registered a network-only service worker for built frontend bundles on
  secure origins, with a generic offline navigation notice and no private
  API/record caching or background sync.
- Added automated PWA checks and optional browser verification; preserved all
  original page components, styling, application content, backend code,
  MongoDB schemas and dependency locks.

## V2 frontend and production upgrade
- Approved slate/mint dark theme, red risk, blue completion, interactive charts/cards/rows, new brand and PWA icons. Existing content and workflows retained.
- Numeric INR budgets with units, validated canonical amounts, historical invalid-budget warnings and consistent totals.
- Stronger schedule assignment and slot validation, worker reassignment checks.
- Secure reset and verification flows, optional Resend integration, production-specific proxy/IP controls.
- Lazy routes, persistent workspace data, local fonts, cache controls, lighter workspace endpoint.
- Encrypted backup/verify/isolated restore tools and deployment/runbook guidance.

## Project-wise budget update
- Budget project selector, mandatory expense project assignment, legacy unassigned scope and assignment/reassignment.
- Paid/pending/committed/remaining and utilization calculated for selected project or portfolio; tiny nonzero percentages shown as <0.01%.
- Owner-validated references and deletion guard for linked financial records.
- Project financials in Reports and CSV, project budget quick links, individual project over-budget alerts.
- Existing V2 design, data, authentication and PWA retained; no destructive migration.
