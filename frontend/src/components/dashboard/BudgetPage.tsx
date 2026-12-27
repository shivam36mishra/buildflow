
import { useMemo, useState, type FormEvent } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  LuArrowDownRight,
  LuArrowUpRight,
  LuCircleAlert,
  LuCircleCheck,
  LuPlus,
  LuWallet,
  LuPencil,
  LuTrash2,
  LuX,
} from "react-icons/lu";

import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { requestErrorMessage } from "../../services/workspaceService";
import type { Expense, ExpenseStatus, ExpenseCategory } from "../../types/workspace";
import { ALL_PROJECTS, UNASSIGNED_PROJECT, budgetScope, currency as formatCurrency, expenseProjectName, sumAmounts, utilizationLabel } from "../../utils/expenses";

const categories = [
  "Materials",
  "Labour",
  "Equipment",
  "Transportation",
  "Other",
];

const categoryColors: Record<string, string> = {
  Materials: "bg-bf-steel",
  Labour: "bg-bf-amber",
  Equipment: "bg-emerald-500",
  Transportation: "bg-violet-500",
  Other: "bg-slate-400",
};

function getLocalDate() {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
}

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <div className="bf-metric-card rounded-xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-data text-[10px] uppercase tracking-[0.14em] text-bf-muted">
            {title}
          </p>
          <p className="mt-2 break-words font-display text-2xl font-bold text-bf-text">
            {value}
          </p>
          <p className="mt-1 text-xs text-bf-muted">{subtitle}</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bf-steel/10 text-bf-steel">
          {icon}
        </div>
      </div>
    </div>
  );
}

export default function BudgetPage() {
  const { expenses: allExpenses, loading, error, createExpense, updateExpense, deleteExpense } = useWorkspace();
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const [search, setSearch] = useSearchParams();
  const requested = search.get("project") || ALL_PROJECTS;
  const scoped = useMemo(() => budgetScope(projects, allExpenses, requested), [projects, allExpenses, requested]);
  const { scope, names, expenses, unassigned, total: TOTAL_BUDGET, invalid: invalidBudgets, complete: hasValidBudget, paid: totalSpent, pending: pendingInvoices, remaining, utilization } = scoped;
  const unassignedView = scope === UNASSIGNED_PROJECT;
  const selectScope = (id: string) => setSearch(id === ALL_PROJECTS ? {} : { project: id });
  const label = scope === ALL_PROJECTS ? "All Projects" : unassignedView ? "Unassigned expenses" : names.get(scope) || "Project";
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    projectId: "",
    date: getLocalDate(),
    description: "",
    category: "Materials" as ExpenseCategory,
    amount: "",
    status: "Paid" as ExpenseStatus,
  });

  const categoryBreakdown = categories.map((category) => {
    const spent = sumAmounts(expenses.filter(expense => expense.category === category && expense.status === "Paid"));

    return {
      name: category,
      spent,
      percentage: totalSpent > 0 ? (spent / totalSpent) * 100 : 0,
      color: categoryColors[category],
    };
  });

  const openAddModal = () => {
    setMutationError("");
    setEditingId(null);
    setFormData({
      projectId: names.has(scope) ? scope : "",
      date: getLocalDate(),
      description: "",
      category: "Materials" as ExpenseCategory,
      amount: "",
      status: "Paid",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (expense: Expense) => {
    setMutationError("");
    setEditingId(expense.id);
    setFormData({
      projectId: expense.projectId && names.has(expense.projectId) ? expense.projectId : "",
      date: expense.date,
      description: expense.description,
      category: expense.category,
      amount: String(expense.amount),
      status: expense.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (!names.has(formData.projectId)) { setMutationError("Please select the project this expense belongs to."); return; }
    const amount = Number(formData.amount);
    if (!formData.description.trim() || amount <= 0 || !Number.isFinite(amount)) {
      setMutationError("Please enter a valid description and amount.");
      return;
    }
    setBusy(true); setMutationError("");
    try {
      const input = { ...formData, amount };
      if (editingId !== null) await updateExpense(editingId, input);
      else await createExpense(input);
      setIsModalOpen(false);
      // Show the saved expense if it moved out of the previously selected project.
      if (scope !== ALL_PROJECTS && scope !== input.projectId) selectScope(input.projectId);
    } catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };
  const handleDelete = async (id: string) => {
    if (busy || !window.confirm("Are you sure you want to delete this expense?")) return;
    setBusy(true); setMutationError("");
    try { await deleteExpense(id); }
    catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };

  if (projectsLoading || projectsError) return <ProjectDataStatus />;
  if (loading || error) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content mx-auto max-w-7xl space-y-6">
      {!isModalOpen && mutationError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
      {invalidBudgets > 0 && <p role="alert" className="rounded-lg border border-bf-danger/30 bg-bf-danger/10 p-3 text-sm text-bf-danger">{invalidBudgets} project budget(s) need correction. Totals include valid budgets only; utilization and remaining balance are unavailable until corrected in Projects.</p>}
      {!unassignedView && !TOTAL_BUDGET && <p className="rounded-lg border border-bf-line p-3 text-sm text-bf-muted">No valid project budget is set. Add a project budget to calculate utilization.</p>}
      {/* Page Header */}
      <div className="bf-module-header flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.16em] text-bf-steel">
            Financial Control
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-bf-text sm:text-3xl">
            Project Budget
          </h1>
          <p className="mt-1 text-sm text-bf-muted">
            Monitor project spending, expenses, and budget utilization.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal} disabled={busy || !projects.length}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-bf-steel-light"
        >
          <LuPlus className="h-4 w-4" />
          Add Expense
        </button>
      </div>

      {/* Project scope: the same cards, chart and ledger use this selection. */}
      <section className="flex flex-col gap-3 rounded-xl border border-bf-line bg-bf-concrete-2 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <label htmlFor="budget-project-filter" className="mb-1 block text-xs font-medium text-bf-muted">Project</label>
          <select id="budget-project-filter" value={scope} onChange={e => {setMutationError(""); selectScope(e.target.value);}} className="w-full max-w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel sm:min-w-64">
            <option value={ALL_PROJECTS}>All Projects</option>
            {projects.map(project => <option key={project.id} value={project.id}>{project.name} · {project.location}</option>)}
            <option value={UNASSIGNED_PROJECT}>Unassigned expenses ({unassigned.length})</option>
          </select>
        </div>
        {names.has(scope) ? <Link to={`/projects/${scope}`} className="inline-flex items-center gap-1 text-xs font-semibold text-bf-steel">Project details <LuArrowUpRight size={14}/></Link> : <p className="max-w-lg text-xs leading-5 text-bf-muted">{unassignedView ? "These expenses have no available project assignment. Edit them to choose their project." : "Combined budgets and all expenses across your workspace."}</p>}
      </section>
      {!projects.length && <p className="rounded-lg border border-bf-line p-3 text-sm text-bf-muted">Create a <Link to="/projects" className="font-semibold text-bf-steel underline">project</Link> before adding an expense.</p>}
      {unassigned.length > 0 && !unassignedView && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-bf-amber/30 bg-bf-amber/10 p-3 text-xs text-bf-muted"><p>{unassigned.length} historical expense(s) need a project assignment. Included in All Projects, not in individual project totals.</p><button type="button" onClick={() => selectScope(UNASSIGNED_PROJECT)} className="font-semibold text-bf-steel hover:underline">Review unassigned expenses</button></div>}
      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Budget"
          value={unassignedView ? "N/A" : formatCurrency(TOTAL_BUDGET)}
          subtitle={unassignedView ? "No project assignment" : invalidBudgets ? "Known project budgets" : "Approved project budget"}
          icon={<LuWallet className="h-5 w-5" />}
        />

        <SummaryCard
          title="Total Spent"
          value={formatCurrency(totalSpent)}
          subtitle="Paid expenses"
          icon={<LuArrowUpRight className="h-5 w-5" />}
        />

        <SummaryCard
          title="Remaining"
          value={remaining === null ? "N/A" : formatCurrency(remaining)}
          subtitle="After paid + pending expenses"
          icon={<LuArrowDownRight className="h-5 w-5" />}
        />

        <SummaryCard
          title="Utilization"
          value={utilizationLabel(utilization)}
          subtitle="Paid + pending against budget"
          icon={<LuCircleCheck className="h-5 w-5" />}
        />
      </div>

      {/* Budget Progress and Alert */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-panel lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-bf-text">
                {scope === ALL_PROJECTS ? "Overall Budget" : unassignedView ? "Unassigned Expenses" : `${label} Budget`}
              </h2>
              <p className="mt-1 text-xs text-bf-muted">
                Current spending against approved budget
              </p>
            </div>
            <span className="font-data text-sm font-medium text-bf-steel">
              {utilizationLabel(utilization)}
            </span>
          </div>

          <div className="mt-6">
            <div className="h-3 overflow-hidden rounded-full bg-bf-line">
              <div
                className={`h-full rounded-full transition-all ${remaining !== null && remaining < 0 ? "bg-bf-danger" : "bg-bf-steel"}`}
                style={{ width: `${Math.min(utilization ?? 0, 100)}%` }}
              />
            </div>

            <div className="mt-3 flex justify-between gap-3 text-xs">
              <span className="text-bf-muted">
                Spent:{" "}
                <strong className="text-bf-text">
                  {formatCurrency(totalSpent)}
                </strong>
              </span>
              <span className="text-right text-bf-muted">
                Remaining:{" "}
                <strong className="text-bf-text">
                  {remaining === null ? "N/A" : formatCurrency(remaining)}
                </strong>
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 border-t border-bf-line pt-6">
            <div>
              <p className="font-data text-[10px] uppercase tracking-wide text-bf-muted">
                Planned
              </p>
              <p className="mt-1 text-sm font-semibold text-bf-text">
                {unassignedView ? "N/A" : formatCurrency(TOTAL_BUDGET)}
              </p>
            </div>
            <div>
              <p className="font-data text-[10px] uppercase tracking-wide text-bf-muted">
                Spent
              </p>
              <p className="mt-1 text-sm font-semibold text-bf-text">
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <div>
              <p className="font-data text-[10px] uppercase tracking-wide text-bf-muted">Pending</p>
              <p className="mt-1 text-sm font-semibold text-bf-amber">{formatCurrency(pendingInvoices)}</p>
            </div>
            <div>
              <p className="font-data text-[10px] uppercase tracking-wide text-bf-muted">
                Remaining
              </p>
              <p className={`mt-1 text-sm font-semibold ${remaining !== null && remaining < 0 ? "text-bf-danger" : "text-bf-steel"}`}>
                {remaining === null ? "N/A" : formatCurrency(remaining)}
              </p>
            </div>
          </div>
        </section>

        <section className={`rounded-xl border p-6 ${(remaining ?? 0) < 0 ? "border-bf-danger/30 bg-bf-danger/10" : "border-bf-amber/30 bg-bf-amber/10"}`}>
          <div className="flex items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${(remaining ?? 0) < 0 ? "bg-bf-danger/20 text-bf-danger" : "bg-bf-amber/20 text-bf-amber"}`}>
              <LuCircleAlert className="h-5 w-5" />
            </div>
            <div>
              <p className={`font-data text-[10px] uppercase tracking-[0.14em] ${(remaining ?? 0) < 0 ? "text-bf-danger" : "text-bf-amber"}`}>
                Budget Alert
              </p>
              <h2 className="mt-2 font-display text-lg font-semibold text-bf-text">
                {!hasValidBudget ? "Budget needs review" : (remaining ?? 0) < 0
                  ? "Budget limit exceeded"
                  : (utilization ?? 0) >= 80
                    ? "Budget utilization is high"
                    : "Budget is within limit"}
              </h2>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-bf-muted">
            {!hasValidBudget ? unassignedView ? "Allocate these expenses to their projects to calculate individual balances." : "Enter valid project budgets to calculate your remaining balance." : (remaining ?? 0) < 0
              ? "Recorded expenses have exceeded the approved project budget. Review upcoming purchases and spending."
              : (utilization ?? 0) >= 80
                ? "A large portion of the approved budget has been used. Review upcoming expenses carefully."
                : "Your recorded expenses are currently within the approved budget. Continue monitoring spending as new expenses are added."}
          </p>
        </section>
      </div>

      {/* Expense Breakdown */}
      <section className="rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-panel">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              Expense Breakdown
            </h2>
            <p className="mt-1 text-xs text-bf-muted">
              Spending by expense category
            </p>
          </div>
          <span className="font-data text-xs uppercase tracking-wide text-bf-muted">
            {formatCurrency(totalSpent)} spent
          </span>
        </div>

        <div className="mt-6 space-y-5">
          {categoryBreakdown.map((category) => (
            <div key={category.name}>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${category.color}`}
                  />
                  <span className="text-sm font-medium text-bf-text">
                    {category.name}
                  </span>
                </div>
                <span className="font-data text-xs text-bf-muted">
                  {formatCurrency(category.spent)}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-bf-line">
                <div
                  className={`h-full rounded-full ${category.color}`}
                  style={{ width: `${category.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Expenses */}
      <section className="bf-panel overflow-hidden rounded-xl border border-bf-line bg-bf-concrete-2 shadow-panel">
        <div className="flex flex-col justify-between gap-3 border-b border-bf-line p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              Recent Expenses
            </h2>
            <p className="mt-1 text-xs text-bf-muted">
              {scope === ALL_PROJECTS ? "Manage transactions across all projects" : unassignedView ? "Assign these transactions to their projects" : "Manage transactions recorded for this project"}
            </p>
          </div>
          <span className="text-sm text-bf-muted">
            {expenses.length} transactions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px]">
            <thead>
              <tr className="border-b border-bf-line bg-bf-concrete">
                <th className="px-6 py-3 text-left font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Date
                </th>
                <th className="px-6 py-3 text-left font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Description
                </th>
                <th className="px-6 py-3 text-left font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Category
                </th>
                <th className="px-6 py-3 text-left font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">Project</th>
                <th className="px-6 py-3 text-right font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Amount
                </th>
                <th className="px-6 py-3 text-right font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Status
                </th>
                <th className="px-6 py-3 text-right font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-bf-line">
              {expenses.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-10 text-center text-sm text-bf-muted"
                  >
                    {unassignedView ? "No unassigned expenses." : "No expenses added for this selection yet. Click Add Expense to get started."}
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="transition-colors hover:bg-bf-concrete/60"
                  >
                    <td className="whitespace-nowrap px-6 py-4 font-data text-xs text-bf-muted">
                      {formatDate(expense.date)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-bf-text">
                      {expense.description}
                    </td>
                    <td className="px-6 py-4 text-sm text-bf-muted">
                      {expense.category}
                    </td>
                    <td className="px-6 py-4 text-sm text-bf-muted">{expense.projectId && names.has(expense.projectId) ? expenseProjectName(expense, names) : <span className="font-medium text-bf-amber">Unassigned</span>}</td>
                    <td className="px-6 py-4 text-right font-data text-sm font-medium text-bf-text">
                      {formatCurrency(expense.amount)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          expense.status === "Paid"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                            : "bg-bf-amber/15 text-bf-amber"
                        }`}
                      >
                        {expense.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => openEditModal(expense)} disabled={busy}
                          title="Edit expense"
                          className="text-bf-steel transition hover:text-bf-steel-light"
                        >
                          <LuPencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(expense.id)} disabled={busy}
                          title="Delete expense"
                          className="text-red-500 transition hover:text-red-600"
                        >
                          <LuTrash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-bf-text">
                  {editingId !== null ? "Edit Expense" : "Add Expense"}
                </h2>
                <p className="mt-1 text-xs text-bf-muted">
                  Enter the transaction details below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { if (!busy) setIsModalOpen(false); }}
                className="text-bf-muted transition hover:text-bf-text"
              >
                <LuX className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mutationError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
              <div>
                <label htmlFor="expense-project" className="mb-1.5 block text-sm font-medium text-bf-text">Project</label>
                <select id="expense-project" required value={formData.projectId} onChange={e => setFormData({...formData, projectId:e.target.value})} className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel">
                  <option value="">Select a project</option>
                  {projects.map(project => <option key={project.id} value={project.id}>{project.name} · {project.location}</option>)}
                </select>
                {!formData.projectId && editingId && <p className="mt-1 text-xs text-bf-amber">Choose the correct project for this historical expense.</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-bf-text">
                  Expense Description
                </label>
                <input
                  required
                  type="text"
                  value={formData.description}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      description: event.target.value,
                    })
                  }
                  placeholder="e.g. Cement purchase"
                  className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Date
                  </label>
                  <input
                    required
                    type="date"
                    value={formData.date}
                    onChange={(event) =>
                      setFormData({ ...formData, date: event.target.value })
                    }
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Amount (₹)
                  </label>
                  <input
                    required
                    min="0.01"
                    max="1000000000000"
                    step="0.01"
                    type="number"
                    value={formData.amount}
                    onChange={(event) =>
                      setFormData({ ...formData, amount: event.target.value })
                    }
                    placeholder="Enter amount"
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        category: event.target.value as ExpenseCategory,
                      })
                    }
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Payment Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        status: event.target.value as ExpenseStatus,
                      })
                    }
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-bf-line pt-5">
                <button
                  type="button"
                  onClick={() => { if (!busy) setIsModalOpen(false); }}
                  className="rounded-lg border border-bf-line px-4 py-2.5 text-sm font-medium text-bf-text transition hover:bg-bf-concrete"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={busy}
                  className="rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-bf-steel-light"
                >
                  {editingId !== null ? "Save Changes" : "Add Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
