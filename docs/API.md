# BuildFlow API

Base URL during development: http://localhost:5000/api.

Except health, register, login and idempotent logout, every endpoint requires a valid signed JWT session cookie with an active hashed session record. Login/register return public user information, not an accessible token. All writes require an exact configured Origin and X-BuildFlow-Request: 1; POST/PATCH use application/json. Development frontend requests use the Vite /api proxy. No legacy Bearer tokens are accepted. Project records return MongoDB _id (normalized by frontend); workers, schedules, expenses, and report snapshot use string id. Every record operation scopes to the authenticated owner. Assignment IDs must belong to that same owner.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Server health |
| POST | /auth/register | name, email, password, optional rememberMe |
| POST | /auth/login | email, password, optional rememberMe |
| POST | /auth/logout | Revoke current session and clear cookie |
| GET | /auth/me | Current identity |
| GET / POST | /projects | List / create |
| GET / PATCH / DELETE | /projects/:id | Detail / edit / delete |
| GET / POST | /workers | List / create |
| GET / PATCH / DELETE | /workers/:id | Detail / edit / delete |
| GET / POST | /schedules | List / create |
| GET / PATCH / DELETE | /schedules/:id | Detail / edit / delete |
| GET / POST | /expenses | List / create |
| GET / PATCH / DELETE | /expenses/:id | Detail / edit / delete |
| GET | /reports | Owner-scoped projects, workers, schedules, expenses and summary |
| GET / PATCH | /settings | View / update account and preferences |
| POST | /settings/password | currentPassword, newPassword |

Worker fields: name, role, phone, projectId, location, status (Active/On Leave/Inactive), attendance (0–100).
Schedule fields: projectId, workerId, task, date (YYYY-MM-DD), time (HH:mm), status (Completed/In Progress/Delayed).
Expense fields: projectId (owned project ObjectId; required on create), date (YYYY-MM-DD), description, category (Materials/Labour/Equipment/Transportation/Other), amount (positive rupees, max 2 decimals), status (Paid/Pending).
Settings fields: fullName, email, role (display-only designation), theme (light/dark), projectUpdates, budgetAlerts, scheduleAlerts, emailReports (booleans). Email change requires currentPassword. Password changes revoke all prior tokens. New passwords require at least 8 Unicode characters and at most 72 UTF-8 bytes (bcrypt limit); legacy passwords are still accepted for login.

HTTP responses: 200 successful read/update/delete, 201 successful creation, 400 invalid data or ID, 401 invalid authentication, 403 origin/request verification failure, 404 missing/other-account record, 409 duplicate or linked-record conflict, 413 oversized request, 415 unsupported content, 429 rate limit. Error responses have a message.

## Production upgrade API additions
All writes retain exact Origin, X-BuildFlow-Request: 1 and JSON requirements (same-origin cookies for authenticated routes).
- POST /api/auth/forgot-password {email}: 202 generic response for known or unknown valid email; 503 when mail not configured.
- POST /api/auth/reset-password {token,password}: 200 on valid single-use token, 400 for invalid/expired/consumed token or invalid password; revokes previous sessions.
- POST /api/auth/verification/resend {}: authenticated, 202 if queued, 200 if already verified, 503 if mail not configured.
- POST /api/auth/verify-email {token}: 200 on valid single-use token or 400. Login, register, me user responses and settings expose emailVerified boolean. Verification is non-blocking for existing accounts.
- Project budgets: valid positive string amounts with explicit rupee/unit convention (see PRODUCTION-UPDATE.md), validated on create/update. Canonical new storage is explicit rupees; invalid historical records returned unchanged for correction.
- Schedule writes validate linked worker/project pairing and same-worker non-completed date/time conflicts. Worker moves reject outstanding active schedule conflicts.
- GET /api/reports?scope=workspace: authenticated lightweight workspace response {projects: [], workers, schedules, expenses}; avoids repeated project reads. The original full GET /api/reports contract remains unchanged.
- Rate limits return 429. Render IP mode must be explicitly configured per production runbook.

## Project-wise expense update
Expense list/detail and both reports endpoints return projectId as a string, or null for historical unassigned expenses. New POST requires an owned projectId. PATCH validates the effective existing/new assignment; legacy or dangling records must be assigned to a valid owned project on edit. Project deletion with linked expenses returns 409. Report summary remains portfolio-wide and includes unassigned expenses; frontend scopes by project ID.
