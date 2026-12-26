import { csvCell } from "../../utils/csv";
import { useMemo, useState, type ReactNode } from "react";
import {
  LuFileChartColumn,
  LuDownload,
  LuTrendingUp,
  LuCircleCheck,
  LuTriangleAlert,
  LuClock3,
  LuIndianRupee,
  LuWallet,
} from "react-icons/lu";
import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { parseProjectBudget } from "../../utils/budget";

const formatCurrency = (amount: number) =>
  amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

function downloadCSV(filename: string, rows: string[][]) {
  const csvContent = rows
    .map((row) =>
      row.map(csvCell).join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function StatusBadge({ status }: { status: string }) {
  const isGood = status === "On Track" || status === "Completed";
  const isWarning = status === "At Risk" || status === "In Progress";
  const Icon = isGood ? LuCircleCheck : isWarning ? LuTriangleAlert : LuClock3;
  const color = isGood
    ? "bg-emerald-500/10 text-emerald-500"
    : isWarning
      ? "bg-bf-amber/10 text-bf-amber"
      : "bg-red-500/10 text-red-400";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${color}`}>
      <Icon size={13} />
      {status}
    </span>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent = "blue",
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof LuFileChartColumn;
  accent?: "blue" | "amber" | "green";
}) {
  const accents = {
    blue: "bg-bf-steel/10 text-bf-steel dark:text-bf-steel-light",
    amber: "bg-bf-amber/10 text-bf-amber",
    green: "bg-emerald-500/10 text-emerald-500",
  };

  return (
    <article className="bf-metric-card rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-data text-[10px] uppercase tracking-[0.15em] text-bf-muted">
            {label}
          </p>
          <p className="mt-3 truncate font-display text-2xl font-semibold tracking-tight text-bf-text sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-bf-muted">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accents[accent]}`}>
          <Icon size={20} />
        </span>
      </div>
      <div className="mt-5 h-1 overflow-hidden rounded-full bg-bf-line">
        <div className={`h-full w-2/3 rounded-full ${accent === "amber" ? "bg-bf-amber" : accent === "green" ? "bg-emerald-500" : "bg-bf-steel"}`} />
      </div>
    </article>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-bf-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-tight text-bf-text">{title}</h2>
        <p className="mt-1 text-sm text-bf-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default function ReportsPage() {
  const [filter, setFilter] = useState("all");

  // Read the live source data used by the Projects, Budget and Schedule modules.
  const { loading: projectLoading, error: projectError } = useProjects();
  const { reportProjects: projects, workers, expenses, schedules, loading, error } = useWorkspace();

  const filteredExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter((expense) => {
      const date = new Date(`${expense.date}T00:00:00`);
      if (filter === "month") {
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }
      if (filter === "30days") {
        const difference = now.getTime() - date.getTime();
        return difference >= 0 && difference <= 30 * 24 * 60 * 60 * 1000;
      }
      return true;
    });
  }, [expenses, filter]);

  const filteredSchedules = useMemo(() => {
    const now = new Date();
    return schedules.filter((schedule) => {
      const date = new Date(`${schedule.date}T00:00:00`);
      if (filter === "month") {
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }
      if (filter === "30days") {
        const difference = now.getTime() - date.getTime();
        return difference >= 0 && difference <= 30 * 24 * 60 * 60 * 1000;
      }
      return true;
    });
  }, [schedules, filter]);

  const paidExpenses = filteredExpenses
    .filter((expense) => expense.status === "Paid")
    .reduce((total, expense) => total + Number(expense.amount || 0), 0);
  const pendingExpenses = filteredExpenses
    .filter((expense) => expense.status === "Pending")
    .reduce((total, expense) => total + Number(expense.amount || 0), 0);
  const totalCommitted = paidExpenses + pendingExpenses;

  const projectBudget = projects.reduce((total, project) => total + parseProjectBudget(project.budget), 0);
  const averageProgress = projects.length
    ? projects.reduce((total, project) => total + project.progress, 0) / projects.length
    : 0;
  const attentionProjects = projects.filter((project) => project.status === "At Risk").length;
  const activeWorkers = workers.filter((worker) => worker.status === "Active").length;
  const completedTasks = filteredSchedules.filter((schedule) => schedule.status === "Completed").length;
  const delayedTasks = filteredSchedules.filter((schedule) => schedule.status === "Delayed").length;
  const completionRate = filteredSchedules.length ? (completedTasks / filteredSchedules.length) * 100 : 0;
  const budgetUtilization = projectBudget > 0 ? (totalCommitted / projectBudget) * 100 : 0;

  const exportProjectReport = () => {
    downloadCSV("BuildFlow-Project-Report.csv", [
      ["Project", "Location", "Progress", "Budget", "Timeline", "Status"],
      ...projects.map((project) => [
        project.name,
        project.location,
        `${project.progress}%`,
        project.budget,
        project.timeline,
        project.status,
      ]),
    ]);
  };

  const exportExpenseReport = () => {
    downloadCSV("BuildFlow-Expense-Report.csv", [
      ["Date", "Description", "Category", "Amount", "Status"],
      ...filteredExpenses.map((expense) => [
        expense.date,
        expense.description,
        expense.category,
        String(expense.amount),
        expense.status,
      ]),
    ]);
  };

  const exportFullReport = () => {
    downloadCSV("BuildFlow-Full-Report.csv", [
      ["BUILDFLOW OPERATIONS REPORT"],
      ["Report Period", filter === "all" ? "All Time" : filter === "month" ? "This Month" : "Last 30 Days"],
      [],
      ["PROJECT PERFORMANCE"],
      ["Project", "Location", "Progress", "Budget", "Timeline", "Status"],
      ...projects.map((project) => [project.name, project.location, `${project.progress}%`, project.budget, project.timeline, project.status]),
      [],
      ["WORKFORCE REPORT (current roster)"],
      ["Worker", "Role", "Project", "Location", "Attendance", "Status"],
      ...workers.map(worker => [worker.name, worker.role, worker.project, worker.location, `${worker.attendance}%`, worker.status]),
      [],
      ["EXPENSE REPORT"],
      ["Date", "Description", "Category", "Amount", "Status"],
      ...filteredExpenses.map((expense) => [expense.date, expense.description, expense.category, String(expense.amount), expense.status]),
      [],
      ["SCHEDULE REPORT"],
      ["Date", "Task", "Project", "Worker", "Status"],
      ...filteredSchedules.map((schedule) => [schedule.date, schedule.task, schedule.project, schedule.worker, schedule.status]),
    ]);
  };

  const monthlyData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const value = expenses
        .filter((expense) => {
          const expenseDate = new Date(`${expense.date}T00:00:00`);
          return expenseDate.getMonth() === date.getMonth() && expenseDate.getFullYear() === date.getFullYear();
        })
        .reduce((total, expense) => total + Number(expense.amount || 0), 0);
      return { month: date.toLocaleDateString("en-IN", { month: "short" }), value };
    });
  }, [expenses]);
  const maxMonthlyExpense = Math.max(...monthlyData.map((item) => item.value), 1);

  const exportButton = (onClick: () => void, label = "Download CSV") => (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-2 rounded-lg border border-bf-line px-3 py-2 text-xs font-semibold text-bf-steel transition hover:border-bf-steel hover:bg-bf-steel/5 dark:text-bf-steel-light">
      <LuDownload size={14} />
      {label}
    </button>
  );

  if (projectLoading || projectError) return <ProjectDataStatus />;
  if (loading || error) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content mx-auto w-full max-w-[1600px] space-y-6">
      <header className="bf-page-heading flex flex-col gap-4 rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-bf-amber shadow-[0_0_0_4px_rgba(242,169,59,0.12)]" />
            <p className="font-data text-[10px] uppercase tracking-[0.18em] text-bf-steel dark:text-bf-steel-light">Operations intelligence</p>
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-bf-text sm:text-4xl">Reports & analytics</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-bf-muted">A live view of project delivery, site spending and workforce execution. Date filters apply to expenses and tasks; projects and workforce show the current portfolio.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel">
            <option value="all">All Time</option>
            <option value="month">This Month</option>
            <option value="30days">Last 30 Days</option>
          </select>
          <button type="button" onClick={exportFullReport} className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-bf-steel-light">
            <LuDownload size={16} /> Export full report
          </button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Active projects" value={String(projects.filter((project) => project.status !== "Completed").length)} detail={`${projects.length} projects in portfolio`} icon={LuFileChartColumn} />
        <MetricCard label="Average completion" value={`${averageProgress.toFixed(1)}%`} detail="Across current projects" icon={LuTrendingUp} accent="green" />
        <MetricCard label="Committed spend" value={formatCurrency(totalCommitted)} detail={`${filteredExpenses.length} expense records · paid + pending`} icon={LuIndianRupee} />
        <MetricCard label="Needs attention" value={String(attentionProjects)} detail={`${activeWorkers} active workers on the roster`} icon={LuTriangleAlert} accent="amber" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="bf-panel overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
          <SectionHeader title="Monthly spending" description="Recorded expense value over the last six months" action={<span className="rounded-md bg-bf-steel/10 px-2.5 py-1 font-data text-[10px] tracking-wider text-bf-steel dark:text-bf-steel-light">INR</span>} />
          <div className="px-5 pb-6 pt-5">
            <div className="grid h-56 grid-cols-6 items-end gap-3 sm:gap-6">
              {monthlyData.map((item, index) => (
                <div key={`${item.month}-${index}`} className="group flex h-full min-w-0 flex-col items-center justify-end gap-3">
                  <span className="font-data text-[10px] text-bf-muted">{item.value ? `${(item.value / 1000).toFixed(0)}k` : "—"}</span>
                  <div className="flex h-40 w-full items-end rounded-t-lg bg-bf-concrete p-1 dark:bg-bf-ink/50">
                    <div className="w-full rounded-t-md bg-gradient-to-t from-bf-steel to-bf-steel-light transition-all duration-500 group-hover:brightness-110" style={{ height: `${item.value ? Math.max((item.value / maxMonthlyExpense) * 100, 4) : 0}%` }} />
                  </div>
                  <span className="font-data text-[10px] uppercase tracking-wider text-bf-muted">{item.month}</span>
                </div>
              ))}
            </div>
            {expenses.length === 0 && <p className="mt-4 text-center text-xs text-bf-muted">Add expenses in Budget to populate this trend.</p>}
          </div>
        </div>

        <div className="bf-panel overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
          <SectionHeader title="Operational pulse" description="Current portfolio health" />
          <div className="space-y-5 p-5">
            {[
              { label: "Portfolio budget committed", value: budgetUtilization, text: projectBudget > 0 ? `${budgetUtilization.toFixed(1)}%` : "N/A", color: "bg-bf-steel" },
              { label: "Project completion", value: averageProgress, text: `${averageProgress.toFixed(1)}%`, color: "bg-emerald-500" },
              { label: "Scheduled task completion", value: completionRate, text: `${completionRate.toFixed(1)}%`, color: "bg-bf-amber" },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between gap-3"><span className="text-sm text-bf-muted">{item.label}</span><span className="font-data text-xs font-medium text-bf-text">{item.text}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-bf-line"><div className={`h-full rounded-full ${item.color} transition-all duration-500`} style={{ width: `${Math.min(Math.max(item.value, 0), 100)}%` }} /></div>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3 border-t border-bf-line pt-5">
              <div className="rounded-xl bg-bf-concrete p-3 dark:bg-bf-ink/50"><p className="text-xs text-bf-muted">Paid expenses</p><p className="mt-1 font-display text-lg font-semibold text-emerald-500">{formatCurrency(paidExpenses)}</p></div>
              <div className="rounded-xl bg-bf-concrete p-3 dark:bg-bf-ink/50"><p className="text-xs text-bf-muted">Pending invoices</p><p className="mt-1 font-display text-lg font-semibold text-bf-amber">{formatCurrency(pendingExpenses)}</p></div>
              <div className="rounded-xl bg-bf-concrete p-3 dark:bg-bf-ink/50"><p className="text-xs text-bf-muted">Delayed tasks</p><p className="mt-1 font-display text-lg font-semibold text-bf-text">{delayedTasks}</p></div>
              <div className="rounded-xl bg-bf-concrete p-3 dark:bg-bf-ink/50"><p className="text-xs text-bf-muted">Total workforce</p><p className="mt-1 font-display text-lg font-semibold text-bf-text">{workers.length}</p></div>
            </div>
            <p className="text-[11px] leading-5 text-bf-muted">Budget utilization compares recorded paid and pending expenses against the combined budgets of the listed projects. Expenses are not yet assigned to individual projects.</p>
          </div>
        </div>
      </section>

      <section className="bf-panel overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
        <SectionHeader title="Project performance" description="Live project records from the Projects module" action={exportButton(exportProjectReport)} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead><tr className="border-b border-bf-line bg-bf-concrete/70 text-left dark:bg-bf-ink/30"><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Project / Location</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Progress</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Approved budget</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Timeline</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Status</th></tr></thead>
            <tbody>{projects.length ? projects.map((project) => (
              <tr key={project.id} className="border-b border-bf-line/70 last:border-0 transition-colors hover:bg-bf-steel/[0.035]">
                <td className="px-5 py-4"><p className="text-sm font-semibold text-bf-text">{project.name}</p><p className="mt-1 text-xs text-bf-muted">{project.location}</p></td>
                <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="h-2 w-24 overflow-hidden rounded-full bg-bf-line"><div className="h-full rounded-full bg-bf-steel" style={{ width: `${Math.min(Math.max(project.progress, 0), 100)}%` }} /></div><span className="font-data text-xs text-bf-muted">{project.progress}%</span></div></td>
                <td className="px-5 py-4 font-data text-sm text-bf-text">{project.budget}</td>
                <td className="px-5 py-4 text-xs text-bf-muted">{project.timeline}</td>
                <td className="px-5 py-4"><StatusBadge status={project.status} /></td>
              </tr>
            )) : <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-bf-muted">No projects have been added yet.</td></tr>}</tbody>
          </table>
        </div>
        <div className="border-t border-bf-line px-5 py-3"><p className="text-[11px] leading-5 text-bf-muted">Project-level actual spending is not displayed because current expense records are not linked to a project. This avoids reporting misleading allocations.</p></div>
      </section>

      <section className="bf-panel overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
        <SectionHeader title="Expense ledger" description={`${filteredExpenses.length} expense records in the selected period`} action={exportButton(exportExpenseReport)} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px]"><thead><tr className="border-b border-bf-line bg-bf-concrete/70 text-left dark:bg-bf-ink/30"><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Date</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Description</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Category</th><th className="px-5 py-3 text-right font-data text-[10px] uppercase tracking-wider text-bf-muted">Amount</th><th className="px-5 py-3 text-right font-data text-[10px] uppercase tracking-wider text-bf-muted">Status</th></tr></thead>
            <tbody>{filteredExpenses.length ? filteredExpenses.map((expense) => <tr key={expense.id} className="border-b border-bf-line/70 last:border-0 hover:bg-bf-steel/[0.035]"><td className="whitespace-nowrap px-5 py-4 text-xs text-bf-muted">{formatDate(expense.date)}</td><td className="px-5 py-4 text-sm font-medium text-bf-text">{expense.description}</td><td className="px-5 py-4 text-sm text-bf-muted">{expense.category}</td><td className="px-5 py-4 text-right font-data text-sm text-bf-text">{formatCurrency(expense.amount)}</td><td className="px-5 py-4 text-right"><StatusBadge status={expense.status} /></td></tr>) : <tr><td colSpan={5} className="px-5 py-9 text-center text-sm text-bf-muted">No expenses found for this reporting period.</td></tr>}</tbody>
          </table>
        </div>
      </section>

      <section className="bf-panel overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
        <SectionHeader title="Schedule performance" description="Task execution records from the Schedule module" />
        <div className="grid gap-3 border-b border-bf-line p-5 sm:grid-cols-3">
          <div className="rounded-xl border border-bf-line bg-bf-concrete p-4 dark:bg-bf-ink/40"><p className="text-xs text-bf-muted">Total tasks</p><p className="mt-2 font-display text-2xl font-semibold text-bf-text">{filteredSchedules.length}</p></div>
          <div className="rounded-xl border border-bf-line bg-bf-concrete p-4 dark:bg-bf-ink/40"><p className="text-xs text-bf-muted">Completed</p><p className="mt-2 font-display text-2xl font-semibold text-emerald-500">{completedTasks}</p></div>
          <div className="rounded-xl border border-bf-line bg-bf-concrete p-4 dark:bg-bf-ink/40"><p className="text-xs text-bf-muted">Delayed</p><p className="mt-2 font-display text-2xl font-semibold text-bf-amber">{delayedTasks}</p></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[700px]"><thead><tr className="border-b border-bf-line bg-bf-concrete/70 text-left dark:bg-bf-ink/30"><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Date</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Task</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Project</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Assigned worker</th><th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">Status</th></tr></thead>
          <tbody>{filteredSchedules.length ? filteredSchedules.map((schedule) => <tr key={schedule.id} className="border-b border-bf-line/70 last:border-0 hover:bg-bf-steel/[0.035]"><td className="whitespace-nowrap px-5 py-4 text-xs text-bf-muted">{formatDate(schedule.date)}</td><td className="px-5 py-4 text-sm font-medium text-bf-text">{schedule.task}</td><td className="px-5 py-4 text-sm text-bf-muted">{schedule.project}</td><td className="px-5 py-4 text-sm text-bf-muted">{schedule.worker}</td><td className="px-5 py-4"><StatusBadge status={schedule.status} /></td></tr>) : <tr><td colSpan={5} className="px-5 py-9 text-center text-sm text-bf-muted">No schedule records found for this reporting period. Add tasks in Schedule to populate this section.</td></tr>}</tbody>
        </table></div>
      </section>

      <footer className="flex flex-col gap-2 rounded-xl border border-bf-line bg-bf-concrete-2/70 px-4 py-3 text-xs text-bf-muted sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-2"><LuWallet size={14} /> Portfolio budget: {formatCurrency(projectBudget)}</span>
        <span>Report data is read from the current BuildFlow project and browser records.</span>
      </footer>
    </div>
  );
}
