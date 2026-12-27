# BuildFlow — project-wise budget and expenses

This release extends the V2 production update without redesigning the application. The existing approved Project budget remains the source of truth. Expenses now reference a specific project by its MongoDB ObjectId, not by its name.

## Upgrade safely
1. Back up the existing project and private backend/.env. Keep your existing MongoDB URI, database name and JWT secret. Never upload .env.
2. Extract the ZIP, open the single BuildFlow folder and copy your private .env into backend. In separate terminals: `cd backend; npm ci; npm run dev` and `cd frontend; npm ci; npm run dev`.
3. Sign in to the same account. No existing database records are deleted, moved, or automatically assigned. There is no destructive migration or reset.
4. Review Budget and select **Unassigned expenses**. These are historical expenses without a valid project assignment. Edit each expense, choose its correct project and save. This preserves its ID, date, amount, category, description and payment status. Even with only one project, the system does not assume the historical expense belongs to it.
5. Select each project and confirm its budget and expenses. Add a test expense, edit it, change Paid/Pending, reassign it and delete the test expense.
6. Check Reports and its CSV exports; use View project budget on a project detail page. Copy the changed source files into your existing GitHub clone only after checking locally. Preserve .git and .env. The original email and Render setup instructions remain in PRODUCTION-UPDATE.md. No change to the Render build/start commands is needed.

## Calculation rules
- All Projects: combined valid approved project budgets and all account expenses, including historical unassigned expenses.
- Individual project: that project's approved budget and only its assigned expenses. New expenses require a project. Selecting a project prefills that project in the expense form; editing allows reassignment.
- Unassigned expenses: spending and category breakdown remain visible, but approved budget, utilization and remaining are N/A until assigned. The old records remain included in portfolio totals.
- Total Spent = sum of Paid expenses. Pending = sum of Pending expenses. Committed = Paid + Pending. Remaining = approved budget minus committed. Utilization = committed / approved budget × 100. The category breakdown continues to show **paid** expenses. Monetary sums use integer paise before conversion to display values, and nonzero utilization below 0.01% displays as <0.01%.
- Invalid historical project budgets are flagged; remaining/utilization are N/A when the selected budget total is incomplete. An over-budget project gets its own alert even if the combined portfolio is still within budget.
- Reports project-performance rows and project CSV include lifetime assigned paid/pending/remaining/utilization, independent of the report date filter. Expense ledger and expense CSV still respect the period filter and identify the project (unassigned if not linked). Portfolio committed spend and operational pulse retain their previous period-filter behavior. No unassigned record is included in an individual project's totals.
- Project deletion is blocked if there are linked expenses, workers or schedules, preventing accidental lost financial references. Reassign the dependent expenses in Budget or explicitly delete them first. Linked-record checks are application-level, not distributed transactions. Concurrent write/delete operations are not fully serialized.

## MongoDB compatibility
The existing expenses collection gains an optional projectId ObjectId reference and a compound owner/projectId index. Legacy documents lacking this field read as projectId:null; API create requires a valid owned project ID. Editing a legacy or dangling expense requires choosing a valid owned project. The API still returns owner-scoped records for expense list/detail and reports. It rejects other-account project IDs and cannot edit another user's expenses. No new collection or environment variable is needed for this feature. Take a real backup before replacing the deployed application.
