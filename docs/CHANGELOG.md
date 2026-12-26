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
