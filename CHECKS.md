# Verification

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
