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
