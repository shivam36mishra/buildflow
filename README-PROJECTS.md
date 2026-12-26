# Project module

Projects use MongoDB with authenticated owner-scoped CRUD and string ObjectIds in the frontend. Workers and schedule records now reference real project IDs. A project with linked workers or schedule tasks cannot be deleted until these records are removed or reassigned.

Use explicit budget units, e.g. ₹2.5 Cr, ₹25 lakh or ₹250000. Bare numbers retain the old crore convention. The dashboard, budget and reports derive totals from project budgets.

See README.md for run instructions and end-to-end verification.
