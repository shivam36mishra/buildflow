# Verification

## UI refresh verification

- Final React/TypeScript/Vite production build: passed.
- Lint: passed with the existing four Fast Refresh warnings.
- All 19 backend and security tests: passed again.
- Extended Chromium smoke test: public landing, registration entry point, sign-in, project/worker/schedule/expense creation, CSV export, settings/profile persistence, 390px layouts, mobile navigation, theme switching, sign-out and account isolation: passed.
- Backend files compared byte-for-byte with the original security-reviewed archive: all 27 unchanged. No new dependencies.
- Local mocked database used for browser and automated tests; the actual Atlas cluster must be verified on the user’s machine.

## Prior security review verification

- Frontend production build (TypeScript and Vite): passed.
- Frontend lint: no errors; 4 fast-refresh context export warnings.
- Backend JavaScript syntax: passed.
- 19 automated test results passed, including real Express HTTP, authentication and security regression tests, with mocked database persistence.
- npm audit: 0 known vulnerabilities in backend and frontend after remediation.
- Chromium desktop smoke test of all workspace pages, mobile at 390 px, CSV export, logout and account isolation: passed.
- Chromium local HTTPS production cookie / cross-tab revocation test: passed.
- Private Atlas connectivity and actual deployment TLS/proxy configuration must be re-tested on the user's machine. Tests used an in-memory mocked model fixture, not Atlas.
- No private .env, node_modules, test certificates or compiled dist are included.

## Run standard checks

```powershell
cd backend
npm ci
npm test
npm audit
```

```powershell
cd frontend
npm ci
npm run build
npm run lint
npm audit
```

## Optional browser regression tests (local test fixture only)

Install Python Playwright and its Chromium browser (`pip install playwright`, `python -m playwright install chromium`). Stop real dev servers first. Build the frontend for the static-bundle check; then in one terminal run `cd backend; node tests/browser-fixture.js`, and in another run `cd frontend; npm run dev`. From the BuildFlow root, run `python checks/browser-smoke.py`. The fixture is explicitly in-memory and has synthetic accounts; it never connects to MongoDB. Stop it before restarting the real backend. The optional HTTPS fixture needs a local temporary certificate/key supplied via TEST_TLS_CERT and TEST_TLS_KEY; run checks/https-smoke.py after starting backend/tests/https-fixture.js. Certificate errors are ignored only in that test. Never deploy either fixture.

See SECURITY-REVIEW.md for the complete review and residual risks.

## Eight-character password update

- All 19 automated tests passed again, including acceptance of exactly eight characters and rejection of seven at registration and password change.
- Production build passed; lint retains the four existing Fast Refresh warnings.
- Chromium verified eight-character registration, password change, sign-out after change, and sign-in with the new password using the built frontend and isolated backend fixture.

## Progressive Web App update

- Production frontend build and TypeScript: passed. Lint: passed with the same
  four existing Fast Refresh warnings.
- All 19 existing backend/API/security tests: passed.
- Two new PWA tests: passed (manifest, exact icon sizes, production asset
  inclusion, navigation-only worker and no cache interception of API requests).
- Chromium smoke test on localhost and local HTTPS production fixture: passed
  (zero browser installability errors, worker activation, sign-in, project
  navigation and refresh, offline notice, empty Cache Storage and reconnect,
  Pixel 7 and iPhone 13 viewport/touch emulation).
- Existing complete Chromium workspace and HTTPS session regression tests:
  passed again. Tests used synthetic data and a local test TLS certificate.
- All original UI page components, styles, assets, backend files (27), and
  package lock files compared byte-for-byte against the password-update ZIP
  and were unchanged. No new dependencies.
- Actual Windows installation, physical Android/iPhone installation (including
  Safari), live Atlas data, and deployed TLS remain manual verification steps.

See docs/PWA.md for local testing and install instructions.

## V2 frontend and production upgrade — final local verification

Node.js 24.24.0, synthetic in-memory DB fixture (no real MongoDB credentials), real Express routes and Chromium browser:

| Check | Result |
|---|---|
| Backend, API, validation, security and backup codec | 23/23 passed |
| Frontend TypeScript and production build | Passed |
| Frontend lint | Passed (four pre-existing Fast Refresh warnings) |
| Frontend and backend npm audit | 0 reported vulnerabilities at test time |
| PWA static checks | 2/2 passed |
| Browser smoke | Passed: login, sessions, all modules, linked records, CSV, settings, profile, isolation, light/dark, mobile width, no uncaught browser errors |
| V2 design smoke | Passed: red At Risk, hover lift, unit conversion preview, report row navigation, dark mobile pages, unconfigured mail feedback |
| Local HTTPS fixture | Passed: secure cookie, logout, cross-tab invalidation |
| Local HTTPS PWA smoke | Passed: desktop installability, Android/iOS device emulation, offline privacy/reconnect |

Initial JavaScript bundle: 343.70 kB (108.83 kB gzip), compared to the previous 468.00 kB (128.07 kB gzip). Routes load separately; actual user-perceived speed depends on connection, device and Render cold starts. Tests use mock persistence/email, not a live database or email provider. Production IP isolation, live email delivery, and a real encrypted Atlas dump/restore must be completed via docs/PRODUCTION-UPDATE.md and docs/BACKUP.md. Browser mobile emulation does not replace real-device acceptance.

Optional design test (fresh synthetic fixture): build frontend, start `cd backend; node tests/browser-fixture.js`, then run `python checks/design-v2-smoke.py` from the BuildFlow root. BF_SCREENSHOTS_DIR is optional.

## Project-wise budget upgrade — regression results

- Backend/API/security test suite: **25/25 passed** (includes all previous tests plus project-scope/paise/legacy allocation and ownership/deletion tests).
- Frontend production build and TypeScript: passed. Lint: passed with four existing Fast Refresh warnings.
- Both npm dependency audits reported 0 vulnerabilities at test time.
- Full app Chromium regression: passed across public/auth pages, all workspace modules, reports, mobile layout, theme switching, sign-out, account isolation and production bundle.
- New project-budget Chromium test: passed all-project and selected-project totals, pending/paid and tiny utilization, exceeded budget, historical record assignment, reassignment, refresh persistence, Reports/CSV, project detail links and mobile modal.
- PWA static checks: 2/2 passed. Local HTTPS smoke and PWA test passed, including desktop installability, Android/iOS device emulation, online/offline privacy and secure sessions.

All database and email tests used synthetic in-memory persistence; no live MongoDB/Render data or credentials were accessed. Real-device and live Atlas acceptance remain owner checks. Existing production mail, rate-limiter and backup configuration requirements are unchanged.

To repeat the dedicated browser test, build frontend first, start a fresh local backend fixture with BF_SEED_LEGACY_EXPENSE=1 (PowerShell: set `$env:BF_SEED_LEGACY_EXPENSE="1"` then `node tests/browser-fixture.js` from backend), and run `python checks/project-budget-smoke.py` from the BuildFlow root. Stop the mock fixture before starting the real app.
