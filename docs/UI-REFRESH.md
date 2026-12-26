# BuildFlow UI refresh

The public `/` route now introduces the product and links to the existing account flow. Signed-in users visiting `/` are still redirected to the dashboard. Protected routes keep their existing auth requirements. The frontend uses the same REST API and MongoDB data as the security-reviewed release.

## Design
- Deep evergreen navigation and controls, soft concrete surfaces, muted copper warnings, readable data typography, coherent light and dark themes.
- Original AI-generated construction-site illustration in photographic style (not a real customer project); compressed local WebP asset. No additional image host or external asset dependency.
- Responsive sign-in / registration layout, project health chart from actual status counts, concise INR KPI values, project summaries on small screens, and consistent module surfaces.
- The health chart is a descriptive status distribution and average progress, not an AI prediction or recommendation. No new mock records are shipped.

## Upgrade
If the existing BuildFlow backend is working, copy the refreshed `frontend` source files into your working repository. Do not overwrite your private `backend/.env`. The full ZIP is also ready to open in VS Code as a separate single BuildFlow folder; copy your existing private environment configuration before starting its backend. See the root README for commands.

No changes to backend application code or package lockfiles. Existing accounts, projects, workers, schedules, expenses and settings are preserved when the same database is used.
