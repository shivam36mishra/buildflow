# BuildFlow as an installable app (PWA)

BuildFlow is still the same authenticated website, with the same React layouts, pages,
text, backend, MongoDB database and user accounts. The web app manifest and app
icons enable installation from compatible desktop and mobile browsers. No new
dependencies, native installers, separate application server, or store account
are required. The existing logo is used for the new app icons.

## Test on your Windows laptop before deployment

Keep the real `backend/.env` file from your current working project. The ZIP does
not include private credentials. For this local check, retain the existing
MONGODB_URI, JWT_SECRET, NODE_ENV=development and PORT=5000, and set:

```dotenv
CLIENT_URL=http://localhost:5173,http://localhost:5000
```

Stop any existing BuildFlow dev servers. Open this BuildFlow folder in VS Code and run:

```powershell
cd frontend
npm ci
npm run build
cd ../backend
npm ci
npm run dev
```

Open **http://localhost:5000** in Chrome or Edge. Wait for the landing page to
load, then use the browser's Install app/Install BuildFlow menu (or address-bar
install icon, when offered). No app-specific install button has been added to
the existing UI. Launch BuildFlow from your Start menu or desktop shortcut and
sign in normally. The same MongoDB records appear in the browser and installed
app when signed in to the same account.

The Vite development server on port 5173 is still for development. The service
worker deliberately registers only in the production frontend build (which can
be served by the development backend during local testing). Rebuild after
changing frontend files.

## Deploy and install on devices

Deploy the existing same-origin Express application behind a trusted HTTPS
endpoint. Build the frontend first, and set CLIENT_URL to the real HTTPS
public origin in production. See the deployment guidance in the README. No
separate PWA deployment is required.

Open the deployed HTTPS website on each device:

| Device | Install |
| --- | --- |
| Windows laptop (Chrome/Edge) | Use the address-bar install icon or browser menu to install BuildFlow. |
| Android (Chrome) | Browser menu → Install app or Add to Home screen. |
| iPhone/iPad (Safari) | Share → Add to Home Screen. Enable Open as Web App if offered. |

Browser wording and installation availability vary by browser and OS version.
Use the deployed public HTTPS URL on phones, not the laptop's localhost URL
(which refers to the phone itself). Launch the installed icon like any other
app. If a browser does not offer installation, the ordinary website remains
usable. Installation itself does not publish an APK, Windows executable, or an
app store listing.

## Security, connectivity and updates

- The service worker is intentionally network-only and does not use Cache
  Storage. API, authentication, assets and non-navigation requests bypass it.
  Existing API no-store headers and cookie-based authentication are unchanged.
- If a navigation fails because the device is offline or the server is
  unreachable, a generic retry notice is shown instead of a private page
  snapshot. Login, fresh records, CRUD and sync require an internet connection.
  An already-open page may still display information it already loaded.
- The worker can be updated at the next online visit; no cached application
  shell is retained. Changes to frontend assets still require a production
  rebuild and deployment.
- Browser installation is origin-specific. Install the deployed HTTPS origin
  even if you installed the localhost test version.

## Automated verification

After building the frontend, run `node --test checks/check-pwa.mjs` from the
BuildFlow root. The existing GitHub Actions workflow also runs these tests.

Optional: start the synthetic in-memory backend fixture after building:
`cd backend; node tests/browser-fixture.js`, then from the root run
`python checks/pwa-smoke.py` using Playwright with Chromium installed.
The smoke test checks manifest installability, service-worker activation,
online login and refreshing, offline recovery, empty Cache Storage, desktop
and phone-sized layouts. For the HTTPS test fixture see CHECKS.md and set
PWA_TEST_BASE_URL=https://localhost:5443 and PWA_TEST_IGNORE_HTTPS_ERRORS=1
(test-only). Do not use either fixture for production.
