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
Expense fields: date (YYYY-MM-DD), description, category (Materials/Labour/Equipment/Transportation/Other), amount (positive rupees, max 2 decimals), status (Paid/Pending).
Settings fields: fullName, email, role (display-only designation), theme (light/dark), projectUpdates, budgetAlerts, scheduleAlerts, emailReports (booleans). Email change requires currentPassword. Password changes revoke all prior tokens. New passwords require at least 15 Unicode characters and at most 72 UTF-8 bytes (bcrypt limit); legacy passwords are still accepted for login.

HTTP responses: 200 successful read/update/delete, 201 successful creation, 400 invalid data or ID, 401 invalid authentication, 403 origin/request verification failure, 404 missing/other-account record, 409 duplicate or linked-record conflict, 413 oversized request, 415 unsupported content, 429 rate limit. Error responses have a message.
