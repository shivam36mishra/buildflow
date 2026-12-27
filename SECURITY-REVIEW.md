# BuildFlow — security review and final testing

## Scope and result

Reviewed the exact prior full-stack archive, including frontend routes and services, Express middleware and routes, Mongoose schemas, configuration and both lockfiles. All changes preserve account/project/workforce/schedule/expense records in the existing database. This is a source review and regression test, not a claim of certification or complete protection.

### Dependency audit

npm reported the following counts against the original and updated lockfiles:

| Package | Before | After |
|---|---:|---:|
| Backend | 4 (2 critical, 2 moderate) | 0 |
| Frontend | 7 (1 critical, 5 high, 1 moderate) | 0 |
| Combined findings | 11 | 0 |

The audit required an explicit tested Mongoose major-version update rather than a general --force update. Final notable resolved versions: mongoose 9.13.6, mongodb 7.9.1, nodemon 3.1.11, axios 1.23.0, vite 8.4.6 and react-router-dom 7.18.8. Install with npm ci to retain the reviewed versions; keep both lockfiles. The zero count is the npm advisory result at the time of this review, not proof of absence of unknown vulnerabilities.

## Application changes

| Finding in prior code | Remediation |
|---|---|
| JWTs readable via JavaScript local/session storage | HttpOnly, SameSite=Lax, host-only cookies; Secure and __Host- prefix in production. Legacy stored JWTs removed; old Bearer tokens rejected. |
| Logout deleted only browser storage | Server records hashed random JWT IDs; signed tokens require active unexpired database sessions, issuer, audience and current password version. Logout revokes current session; login rotates it. Password change invalidates all earlier versions. |
| No dedicated credential throttling | IP and account login failure limits, registration IP limit, password-sensitive account limit, global API limit; generic invalid login response and bcrypt dummy comparison for missing users. |
| Cookie-auth writes require anti-CSRF defense | Exact configured Origin and custom non-simple request header on every unsafe API request; credentialed CORS allowlist. Logout requires explicit user action. |
| Short / oversized passwords | Minimum 8 Unicode code points (user-requested policy; weaker than NIST single-factor guidance) for new accounts/password changes; existing valid passwords can still sign in. Maximum 72 UTF-8 bytes with bcrypt (no silent truncation). |
| Error handler logged entire exceptions and exposed validation details | Generic client errors, sanitized logging, bounded 32 KB JSON with no compressed request bodies, clean 400/413/415 responses. |
| Weak/missing startup configuration and accidental secret commits | Validates URI, JWT secret length/placeholder, port, exact origins, HTTPS production origin and proxy setting. Root .gitignore excludes private env files and generated dependencies. Dev server restricted to localhost. |
| Cache and browser security headers | No-store API responses, disabled framework identity, Helmet CSP and production HTTPS/HSTS behavior. Cross-tab session changes refresh old private views; expired API sessions return to login. |
| CSV spreadsheet formulas | Safe quoting and neutralization of formula and leading-control prefixes. |
| Owner isolation and mass assignment | Existing owner queries and explicit field allowlists retained and tested on all record families. Role setting remains an informational designation, not a permission grant. Email changes require current password. |
| Security regression checks not automated in repository | Added GitHub Actions workflow with tests, builds, lint and high/critical dependency audit thresholds. |

## Local verification

- 19 automated tests pass (including one parent scenario and its subtests); real HTTP requests against actual Express routes and real Mongoose model validation with mocked persistence, bcrypt hashing and JWT signing.
- Tests cover authentication, origin and anti-CSRF checks, JWT rejection, revocation, production cookie attributes, rate limits, oversize/malformed input, owner isolation, linked-record deletion conflict, CRUD, report summary, profile settings, password change, configuration validation and CSV escape handling.
- Frontend TypeScript/production Vite build passes; lint has no errors and four existing fast-refresh warnings for context exports.
- Real Chromium browser smoke test: dev proxy sign-in, reload/session persistence, HttpOnly cookie, project/worker/task/expense creation, report export, settings/profile, mobile checks at 390 px across eight pages, logout, second-account isolation, built frontend served from Express, no uncaught page errors.
- Separate Chromium HTTPS test using a temporary self-signed local test certificate: Secure/HttpOnly host-only production cookie, Remember me, same-origin bundle, logout and cross-tab invalidation. No certificate or private key is in the package.
- All browser and HTTP tests use test fixture data, not a live MongoDB Atlas cluster. No private .env or user data accessed.

## Before public deployment

1. Restore your private .env, use the same buildflow database, and sign in again. Verify creation/edit/delete, refresh, password change and sign-out on your Atlas-backed instance using a separate test account. The Mongoose 9/driver upgrade and new sessions TTL index have not been exercised against your private database here.
2. Use a single HTTPS origin serving the frontend and /api, or a properly configured same-site reverse proxy. Set NODE_ENV=production and exact CLIENT_URL. Never disable production cookie security to accommodate unrelated domains. Validate proxy trust and TLS at the actual host.
3. Limit Atlas network access to the trusted application host and your development IP; use a database user limited to the buildflow database, not a broad admin role. Keep secrets out of GitHub; review deployment logs and backup strategy.
4. Use a shared rate-limit store if running multiple backend processes/instances. The current in-process counters reset on restart; the app is intended for a single backend instance at this stage.
5. The user-requested eight-character minimum is a security trade-off for password-only login. Before public deployment, restore a 15-character minimum or implement MFA and compromised-password blocking. Future additions: breached-password blocklist, email verification, MFA, password recovery, optional pagination/quotas for very large accounts, transactional handling of concurrent linked-record mutations, operational monitoring and independent production penetration testing. Existing foreign-reference checks are not a distributed transaction. Automated email delivery is still not configured.

Reference guidance: OWASP Session Management, CSRF Prevention, Authentication and Node.js Security Cheat Sheets (https://cheatsheetseries.owasp.org/). Tested dependency counts are from npm audit rather than inferred from documentation.

## Production upgrade follow-up
The seven requested follow-up items are addressed in source: budget validation, configurable Render ingress IP rate-limiting, schedule assignment validation, secure recovery and verification with hashed single-use expiring tokens, lazy-route/asset and query optimization, encrypted backup tooling. Earlier notes describing those features as absent are superseded. See docs/PRODUCTION-UPDATE.md and docs/BACKUP.md for activation/verification and remaining risks. Actual public ingress behavior, outbound email delivery and Atlas backup/restore have not been verified by local fixture tests. Verification is non-blocking; mail queue is best-effort; rate limits remain per-instance; schedule and linked operations are not transactionally serialized. No credentials or live records are included.

## Project-linked expenses
Expense create and edit now validate the effective project reference within the authenticated owner's records. Existing unassigned expenses are returned as null, never automatically mapped; no private data migration is needed. Deleting projects with linked expenses is blocked, like worker/schedule dependency checks. API tests cover cross-account assignment rejection, mutation isolation, legacy allocation and dependency conflict. These application-level checks are not distributed transactions; simultaneous requests can still race.
