# BuildFlow — V2 frontend and production upgrade

This update starts from the PWA release. It keeps the existing React/Express/MongoDB architecture, pages, account ownership, project/worker/task/expense CRUD, report export, preferences and light mode. The approved V2 dark palette is applied throughout the workspace; At Risk is red, completion blue, actions mint, with keyboard-focus styling, responsive layouts, hover transitions and reduced-motion support. Reports link to project details. The new custom BuildFlow brand is shared by the sidebar, landing/login, browser tab and PWA.

## 1. Before replacing your existing folder

- Make a private backup of your current BuildFlow folder and **backend/.env**. Never delete the working folder until the new version has been verified. The ZIP deliberately excludes .env, secrets, dependencies, build output and database records.
- Extract the ZIP, open its single BuildFlow folder in VS Code, and copy your existing private backend/.env into the new backend. Use the same MongoDB database and JWT secret. No database migration/reset is required.
- Use Node.js 24 LTS. In two terminals, run `cd backend; npm ci; npm run dev` and `cd frontend; npm ci; npm run dev`. Visit http://localhost:5173.
- Test your existing account and data, light/dark settings, all CRUD, reports, mobile navigation, and PWA. Run `npm test` in backend, `npm run build` and `npm run lint` in frontend.
- When ready, copy updated files into your existing BuildFlow-GitHub clone (preserve its .git directory and private .env). Review git status and staged files before commit/push. Confirm GitHub Actions passes. This archive has not been deployed.

## 2. Budget and schedule

Project budgets now have a numeric amount and Rupees / Lakh / Crore unit. Server and client validate valid positive currency, at most two decimal places in **rupees**, and at most ₹1,00,000 crore. Values are saved as strings containing an explicit rupee amount, matching the existing schema. Old values like 2.5cr, ₹2.5 Cr, ₹25 lakh, and ₹25,00,000 remain readable; existing bare numeric strings retain the old convention of crores. Invalid historical free text remains unchanged and is flagged; edit it to correct it. Totals/ratios identify incomplete portfolio budgets rather than treating unreadable records as valid zero. The subsequent [project budget update](PROJECT-BUDGET-UPDATE.md) adds project allocation, while retaining unassigned historical expenses in portfolio totals. 

Schedules now require a worker assigned to the chosen project and validate date/time, IDs and status on create/update. A non-completed task cannot reuse the same worker/date/time. Worker reassignment is blocked until active tasks are completed or reassigned. Existing completed history remains readable. These are application-level checks rather than transactionally enforced constraints: simultaneous requests could race, and the existing schedule model has no task duration, so the check prevents same-start conflicts, not overlapping ranges.

## 3. Render configuration (production)

Keep the same existing service, database, and secrets. Build/start commands at repository root (Root Directory blank):

```sh
cd frontend && npm ci --include=dev && npm run build && cd ../backend && npm ci --omit=dev
```
```sh
cd backend && CLIENT_URL="$RENDER_EXTERNAL_URL" npm start
```

NODE_VERSION=24.x; NODE_ENV=production. Keep MONGODB_URI and JWT_SECRET private in Render's Environment panel. The existing start command sets CLIENT_URL to the public HTTPS service origin. Don't create or upload a production .env in GitHub. Preserve Atlas network rules; use only your Render outbound IP ranges where available.

### Rate limiter
For BuildFlow's public Render web service, enable `TRUST_RENDER_EDGE=1` only when all public traffic travels through Render's managed ingress and no untrusted private-network caller can directly reach the app. Render's public Cloudflare edge supplies CF-Connecting-IP and rejects caller-supplied values at public ingress; privately routed requests do not get this guarantee. See https://render.com/docs and https://expressjs.com/en/guide/behind-proxies.html. Do not combine this mode with TRUST_PROXY_HOPS or enable blanket trust proxy. For another host, determine its actual trusted proxy topology instead. Default is direct socket IP.

The test suite checks distinct simulated client identities, spoofed and malformed header fallback, IPv6 grouping, and HTTP 429 responses. Actual production ingress cannot be certified by local tests. After deployment, confirm on the public URL using two controlled clients on different internet connections and dedicated test accounts: normal login should succeed; after 10 failed login attempts from A (15-minute limit), A should receive 429 with rate-limit headers while B can still sign in. Do not test against real users' accounts or overload the free service. Use only controlled test traffic and wait for the limit to expire. Rate limiter is in-memory per instance and resets on restart; use shared rate-limit storage before scaling horizontally. Do not expose the app to untrusted private callers if TRUST_RENDER_EDGE is enabled.

## 4. Real password recovery and email verification

Recovery/verification now have a backend, screens and secure token lifecycle. They need an email provider to actually deliver messages. Existing users continue signing in; unverified status is shown in Settings without locking existing accounts out.

1. Create a Resend account and verify a sender domain you control. Generate a sending-access API key. Follow https://resend.com/docs/dashboard/domains/introduction and https://resend.com/docs/dashboard/api-keys/introduction. A verified sender, provider account and DNS access are prerequisites; pricing/limits depend on provider plan.
2. Add **all three** variables to Render Environment:
   - `RESEND_API_KEY` = your private sending-access key
   - `MAIL_FROM` = BuildFlow <accounts@your-verified-domain.example> (replace with verified sender)
   - `APP_PUBLIC_URL` = https://buildflow-hlmb.onrender.com (your actual exact HTTPS origin; no trailing slash)
3. Save and redeploy. To test locally instead, use a private backend/.env with APP_PUBLIC_URL=http://localhost:5173 and a valid sender/key. Never put mail keys into frontend variables, README or GitHub.
4. Register a test account you control, open the verify link, confirm Settings shows verified. Try Resend verification. Sign out and use Forgot password, open the email, set a new password, and verify the old password and old sessions fail. Verify the link cannot be reused. Remove test records when finished.

Recovery returns the same response for known and unknown valid email addresses. Tokens are random, hashed at rest, short-lived (30 minutes reset, 24 hours verification) and single-use. New reset requests replace previous links; successful resets revoke existing sessions. Token links use fragments, with no token in normal HTTP access logs, and the page removes the fragment from the address bar. Rate limiting applies to mail requests and token attempts. Mail is dispatched best-effort asynchronously, not a durable queue; delivery failures can be retried and need operator monitoring. Without these credentials the recovery/resend routes give a clear configuration message; no real email was sent during testing. The existing email-report preference remains unchanged (scheduled email reports are not part of this update).

## 5. Database backups

See [BACKUP.md](BACKUP.md) for encrypted archive creation, verification, retention and an isolated restore test. Scripts are included but no live data was accessed or copied. Configure and perform a real backup before the next production release. A successful encrypted file alone is not proof of restorability.

## 6. Performance and PWA

Route-level code splitting, persistent workspace providers, a lighter workspace snapshot, local fonts, and cache headers for hashed assets reduce repeated loads. Use the Refresh workspace button to reload after external changes; refresh is not a live multi-user sync service. The PWA manifest uses the same identity, retains installability, updates its brand assets, and never caches authenticated responses. Existing installed apps may take time to refresh their icon; close/reopen (or reinstall if necessary) after the new deployment. PWA remains online-first, with a generic offline screen, no offline writes.

See CHECKS.md for actual local verification results. Perform the Render ingress, delivery and restore checks above before calling this upgrade fully verified in production.
