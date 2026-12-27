# BuildFlow

Construction management application — React, TypeScript, Tailwind CSS, Express, MongoDB Atlas and JWT authentication.

**Latest update:** [Project-wise budget and expense upgrade](docs/PROJECT-BUDGET-UPDATE.md).

**V2 production update:** [V2 design, production fixes, email setup and deployment instructions](docs/PRODUCTION-UPDATE.md) · [Encrypted backups](docs/BACKUP.md).

## Open in VS Code

Extract this ZIP and open the single **BuildFlow** folder with File → Open Folder.

### 1. Keep your existing database configuration

**Do not delete the currently working BuildFlow folder yet.** Copy its private `backend/.env` to the new BuildFlow's `backend/.env`. Preserve the same MongoDB URI (including database name) to keep all existing data. Keep your previous strong JWT secret, or generate a new one if it is missing or shorter than 32 bytes. The new security update intentionally invalidates all old browser JWTs; you must sign in again using your existing account. New accounts and password changes require at least 8 characters; existing passwords still sign in normally.

If you no longer have that file, copy `backend/.env.example` to `backend/.env`, replace the Atlas database username/password with yours (URL encode special characters), and configure a long random JWT secret (generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Check Atlas Network Access allows your current IP. Keep the file private.

Use Node.js 24 LTS. Keep both package-lock.json files and use npm ci to install the audited dependency versions.

### 2. Start the backend

Open a terminal in the new BuildFlow folder:
```powershell
cd backend
npm ci
npm run dev
```
Expect MongoDB connected and BuildFlow API running on port 5000. Health endpoint: http://localhost:5000/api/health.

### 3. Start the frontend

Open a second terminal in the new BuildFlow folder:
```powershell
cd frontend
npm ci
npm run dev
```
Open **http://localhost:5173** to see the redesigned public landing page. Choose Sign in and use your existing BuildFlow account. A signed-in user goes directly to the dashboard. The Vite server proxies /api to port 5000. In development use NODE_ENV=development, PORT=5000, and CLIENT_URL=http://localhost:5173. The development port is intentionally fixed; stop any earlier BuildFlow server if the port is occupied.

## Backend integration

| Page | Database integration |
|---|---|
| Login / Register | User records, bcrypt password hashes, revocable JWT sessions in HttpOnly cookies |
| Projects | MongoDB project CRUD, search and detail |
| Workers | MongoDB worker CRUD, owner-scoped project IDs, filters, detail |
| Schedule | MongoDB task CRUD, real project and worker IDs |
| Budget | MongoDB project-linked expenses CRUD, project selector, paid/pending status, categories and budget utilization |
| Reports | Authenticated report endpoint reading current MongoDB records, filters and CSV exports |
| Settings | User name, email, display designation, notification preferences, theme, password change |
| Profile | The authenticated user's saved profile |
| Dashboard & topbar | Live database metrics, tasks, expense records, project search, on-screen alerts |

Create a project before creating a worker. Create a worker and a project before scheduling a task. A project or worker with dependent records cannot be deleted until dependencies are deleted/reassigned (including project-linked expenses). This prevents accidental broken assignments in normal single-user CRUD workflows.

### MongoDB collections

- `users` — user accounts, preferences, theme and password version
- `sessions` — active session IDs (hashed), owner and expiry; automatically expire
- `projects` — projects owned by an account
- `workers` — workers assigned to a project
- `schedules` — tasks linked to a project and worker
- `expenses` — expenses owned by an account, linked to a project (historical records may be unassigned)

Collections are created by MongoDB/Mongoose when needed. Reports are generated from these records, not stored as duplicate reports. Settings live inside the user document, not a separate collection.

### Verify on your laptop

1. Sign in with your existing account. Check your old MongoDB projects still appear.
2. Create a project if necessary; add a worker assigned to that project. Open worker details, edit and save; refresh.
3. Add a schedule with that project and worker. Edit it and change task status. Refresh.
4. Choose a project in Budget; add an expense, edit amount/category or project, change Pending to Paid. Refresh. Review any historical Unassigned expenses.
5. Check the Dashboard and Reports, export the CSV. The totals should reflect your saved records.
6. Change your name, notification preferences and theme. Refresh and check Profile and topbar. Changing email requires your current password; password changes invalidate existing sessions and require a new sign-in.
7. In Atlas Data Explorer, refresh the buildflow database and inspect the `workers`, `schedules`, `expenses`, and `users` collections. Do not share screenshots showing private records, hashes or credentials.
8. Register a separate test account and confirm it cannot see the first account's records. Delete test data when done (schedule before worker/project, expenses before project).
9. Sign out, confirm the sign-out prompt, and verify refreshing a protected page redirects to login. Try Remember me in a fresh browser session. Do not share the .env file.

## Notes and limits

- Existing MongoDB users and projects are preserved when you connect to the same database. Older browser-only data/sample records are not silently imported (to avoid mixing users' data); they remain in browser storage if still present. Recreate any needed records manually.
- Budget supports all projects, a specific project, and unassigned historical expenses. Portfolio total budget is the sum of readable project budgets; each project uses its own budget. Historical expenses stay unassigned until edited. Enter a numeric amount and choose Rupees, Lakh or Crore. Existing bare numbers retain the previous crore convention; invalid historical values are flagged and incomplete totals are identified.
- Reports are derived from an authenticated data snapshot. Date filters apply to expenses and tasks; project/worker summaries are current-state views. Reports are CSV, not a scheduled email.
- Notification preferences control the in-app alert panel. Email-report preferences are saved, but actual email delivery has not been configured. Site intelligence is based on data summaries, not an external AI model.
- JWT sessions are now server-revocable, stored in HttpOnly cookies, and expire in 12 hours (session cookie) or seven days (Remember me). The former Bearer token flow is intentionally disabled. Login again after updating.
- Password reset and email verification are implemented; configure the private email settings as described in docs/PRODUCTION-UPDATE.md. MFA and distributed rate limiting remain future work. The rate limiter is in-process; multi-instance production deployments require a shared limiter store. Concurrent linked-record deletion/reassignment is not transactionally guaranteed.

See CHECKS.md for verification and docs/API.md for endpoints.

## Recommended deployment setup

The security update defaults to a same-origin deployment (one HTTPS public URL serving both React and /api). Build the frontend first, then start Express; Express serves frontend/dist when present.

```powershell
cd frontend
npm ci
npm run build
cd ../backend
npm ci
npm start
```

For deployment, set NODE_ENV=production, CLIENT_URL to the exact HTTPS public origin (no trailing slash), a private JWT_SECRET, and your existing MONGODB_URI. Serve through a TLS-enabled host or trusted reverse proxy. Only configure TRUST_PROXY_HOPS for a known proxy topology; do not trust arbitrary forwarding headers. Use the relative /api frontend default, not separate unrelated-domain frontend/backend URLs. For local production-bundle verification use NODE_ENV=development and include http://localhost:5000 in CLIENT_URL; do not use insecure production settings. If using Vite preview on 4173, explicitly allow http://localhost:4173 in CLIENT_URL.

See SECURITY-REVIEW.md for findings, fixes and remaining verification.

## Install BuildFlow on a laptop or phone

BuildFlow is an installable Progressive Web App (PWA). It retains the existing
website and account data, with an installable app icon and standalone window on
compatible browsers. Build the frontend and open the same-origin site at
http://localhost:5000 for local testing, or the deployed HTTPS public URL for
mobile installation. The service worker does not cache private data; internet
access is required to work with the workspace. See [docs/PWA.md](docs/PWA.md)
for installation, testing, and deployment steps.
