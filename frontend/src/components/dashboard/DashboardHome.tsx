
import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  LuArrowUpRight,
  LuCalendarDays,
  LuCircleAlert,
  LuIndianRupee,
  LuPackage,
  LuClock3,
  LuTrendingUp,
} from "react-icons/lu";

import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import type { Project } from "../../types/project";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  trend?: string;
  warning?: boolean;
}

import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { useAccount } from "../../context/AccountContext";
import { useAuth } from "../../context/AuthContext";
import { parseProjectBudget } from "../../utils/budget";

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function formatToday() {
  return new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatScheduleDate(date: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const taskDate = new Date(`${date}T00:00:00`);
  taskDate.setHours(0, 0, 0, 0);

  if (taskDate.getTime() === today.getTime()) {
    return "Today";
  }

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (taskDate.getTime() === tomorrow.getTime()) {
    return "Tomorrow";
  }

  return taskDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  warning = false,
}: StatCardProps) {
  return (
    <div className="bf-metric-card rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel transition-all duration-200 hover:-translate-y-1 hover:shadow-popover">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
            {title}
          </p>

          <h3 className="mt-2 font-display text-2xl font-semibold text-bf-text">
            {value}
          </h3>
        </div>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${
            warning
              ? "bg-bf-amber/15 text-bf-amber"
              : "bg-bf-steel/10 text-bf-steel"
          }`}
        >
          <Icon size={19} />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {trend && (
          <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <LuTrendingUp size={13} />
            {trend}
          </span>
        )}

        <span className="text-xs text-bf-muted">{subtitle}</span>
      </div>
    </div>
  );
}

function ProjectOverview({ projects }: { projects: Project[] }) {

  return (
    <div className="bf-panel rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-panel">
      <div className="flex items-center justify-between border-b border-bf-line px-5 py-4">
        <div>
          <h2 className="font-display text-base font-semibold text-bf-text">
            Project Overview
          </h2>

          <p className="mt-1 text-xs text-bf-muted">
            Current status across construction sites
          </p>
        </div>

        <Link
          to="/projects"
          className="flex items-center gap-1 text-xs font-medium text-bf-steel transition-colors hover:text-bf-steel-light"
        >
          View all
          <LuArrowUpRight size={14} />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-bf-line text-left">
              <th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">
                Project
              </th>

              <th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">
                Progress
              </th>

              <th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">
                Budget
              </th>

              <th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">
                Status
              </th>
            </tr>
          </thead>

          <tbody>
            {projects.map((project) => (
              <tr
                key={project.id}
                className="border-b border-bf-line/70 last:border-b-0"
              >
                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-bf-text">
                    {project.name}
                  </p>

                  <p className="mt-1 text-xs text-bf-muted">
                    {project.location}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-bf-line">
                      <div
                        className="h-full rounded-full bg-bf-steel"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>

                    <span className="font-data text-xs text-bf-muted">
                      {project.progress}%
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4 font-data text-xs text-bf-text">
                  {project.budget}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      project.status === "At Risk"
                        ? "bg-bf-amber/15 text-bf-amber"
                        : project.status === "Completed"
                          ? "bg-green-500/10 text-green-600"
                          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    }`}
                  >
                    {project.status}
                  </span>
                </td>
              </tr>
            ))}

            {projects.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-5 py-10 text-center text-sm text-bf-muted"
                >
                  No projects available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AIInsight({
  projects,
  pendingInvoices,
}: {
  projects: Project[];
  pendingInvoices: number;
}) {
  const atRiskProjects = projects.filter((project) => project.status === "At Risk");
  const { schedules } = useWorkspace();
  const delayedTasks = schedules.filter((task) => task.status === "Delayed").length;
  const formatAmount = (amount: number) =>
    amount.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

  const signals = [
    {
      icon: LuCircleAlert,
      color: "text-bf-amber",
      title: atRiskProjects.length
        ? `${atRiskProjects.length} project${atRiskProjects.length > 1 ? "s" : ""} need attention`
        : projects.length ? "No projects marked at risk" : "No projects yet",
      detail: atRiskProjects.length
        ? atRiskProjects.map((project) => project.name).join(" · ")
        : "No project is currently marked At Risk.",
    },
    {
      icon: LuIndianRupee,
      color: "text-bf-steel-light",
      title: `${formatAmount(pendingInvoices)} awaiting payment`,
      detail: "Total of expenses currently marked Pending in Budget.",
    },
    {
      icon: LuClock3,
      color: "text-bf-steel-light",
      title: `${delayedTasks} delayed schedule task${delayedTasks === 1 ? "" : "s"}`,
      detail: "Based on the current Schedule records.",
    },
  ];

  return (
    <div className="bf-feature-panel relative overflow-hidden rounded-2xl border border-bf-steel/25 bg-bf-ink p-5 text-white shadow-panel">
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-bf-steel/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-blueprint-grid opacity-20" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-data text-[10px] uppercase tracking-[0.16em] text-bf-steel-light">BuildFlow / Live data</p>
            <h2 className="mt-2 font-display text-lg font-semibold">Site intelligence</h2>
            <p className="mt-1 text-xs text-white/45">Operational signals from your workspace</p>
          </div>
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300">Live snapshot</span>
        </div>
        <div className="mt-5 space-y-3">
          {signals.map((signal) => {
            const Icon = signal.icon;
            return (
              <div key={signal.title} className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.045] p-3.5">
                <Icon size={17} className={`mt-0.5 shrink-0 ${signal.color}`} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{signal.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-white/50">{signal.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[10px] text-white/35">Live summaries only · AI recommendations are not enabled yet</p>
      </div>
    </div>
  );
}

function RecentActivity() {
  const { expenses, schedules } = useWorkspace();
  const activities = useMemo(() => {
    const expenseActivities = expenses.map((expense) => ({
      id: `expense-${expense.id}`,
      date: expense.date,
      title: expense.status === "Paid" ? "Expense payment recorded" : "Invoice awaiting payment",
      description: `${expense.description} · ₹${expense.amount.toLocaleString("en-IN")}`,
      icon: LuIndianRupee,
      status: expense.status,
    }));
    const scheduleActivities = schedules.map((schedule) => ({
      id: `schedule-${schedule.id}`,
      date: schedule.date,
      title: schedule.status === "Completed" ? "Task marked completed" : schedule.status === "Delayed" ? "Schedule marked delayed" : "Task in progress",
      description: `${schedule.task} · ${schedule.project}`,
      icon: LuCalendarDays,
      status: schedule.status,
    }));
    return [...expenseActivities, ...scheduleActivities]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 4);
  }, [expenses, schedules]);

  return (
    <div className="bf-panel rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-bf-text">Expense & task records</h2>
        <span className="font-data text-[10px] uppercase tracking-wider text-bf-muted">By record date</span>
      </div>
      <div className="mt-5 space-y-4">
        {activities.length ? activities.map((activity) => {
          const Icon = activity.icon;
          return (
            <div key={activity.id} className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bf-steel/10 text-bf-steel"><Icon size={16} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-bf-text">{activity.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-bf-muted">{activity.description}</p>
                <p className="mt-1 font-data text-[10px] text-bf-muted">{formatScheduleDate(activity.date)} · {activity.status}</p>
              </div>
            </div>
          );
        }) : <p className="rounded-xl border border-dashed border-bf-line px-4 py-8 text-center text-sm text-bf-muted">Your expense and schedule records will appear here.</p>}
      </div>
    </div>
  );
}

function UpcomingTasks() {
  const { schedules } = useWorkspace();
  const tasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return schedules
      .filter((item) => {
        if (item.status === "Completed") return false;

        const taskDate = new Date(`${item.date}T00:00:00`);
        return taskDate >= today;
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`).getTime();
        const dateB = new Date(`${b.date}T${b.time}`).getTime();

        return dateA - dateB;
      })
      .slice(0, 3);
  }, [schedules]);

  return (
    <div className="rounded-xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-semibold text-bf-text">
          Upcoming Tasks
        </h2>

        <LuCalendarDays size={18} className="text-bf-muted" />
      </div>

      <div className="mt-5 space-y-3">
        {tasks.length > 0 ? (
          tasks.map((task) => (
            <div
              key={task.id}
              className="rounded-lg border border-bf-line bg-bf-concrete px-3.5 py-3"
            >
              <p className="text-sm font-medium text-bf-text">
                {task.task}
              </p>

              <p className="mt-1 text-xs text-bf-muted">
                {task.project} · {task.worker}
              </p>

              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-bf-muted">
                <LuClock3 size={13} />
                {formatScheduleDate(task.date)} · {task.time}
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-bf-line bg-bf-concrete px-3.5 py-6 text-center text-sm text-bf-muted">
            No upcoming tasks. Add a schedule to see it here.
          </p>
        )}
      </div>

      <Link
        to="/schedule"
        className="mt-4 inline-block text-xs font-medium text-bf-steel hover:text-bf-steel-light"
      >
        View schedule →
      </Link>
    </div>
  );
}

export default function DashboardHome() {
  const { projects, loading, error } = useProjects();
  const { expenses, loading: workspaceLoading, error: workspaceError } = useWorkspace();
  const { settings } = useAccount();
  const { user } = useAuth();

  const activeProjects = projects.filter(
    (project) => project.status !== "Completed"
  ).length;

  const atRiskProjects = projects.filter(
    (project) => project.status === "At Risk"
  ).length;

  const totalBudget = projects.reduce((total, project) => total + parseProjectBudget(project.budget), 0);

  const pendingInvoices = expenses
    .filter((expense) => expense.status === "Pending")
    .reduce((total, expense) => total + expense.amount, 0);

  const userName = settings?.fullName || user?.name || "there";

  if (loading || error) return <ProjectDataStatus />;
  if (workspaceLoading || workspaceError) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content space-y-6">
      {/* Header */}
      <div>
        <p className="font-data text-[10px] uppercase tracking-[0.14em] text-bf-steel">
          Operations overview
        </p>

        <div className="mt-1 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-bf-text sm:text-3xl">
              {getGreeting()}, {userName}
            </h1>

            <p className="mt-1 text-sm text-bf-muted">
              Here's what's happening across your construction sites today.
            </p>
          </div>

          <div className="font-data text-[10px] uppercase tracking-wide text-bf-muted">
            {formatToday()}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Projects"
          value={String(activeProjects)}
          subtitle="projects running"
          icon={LuTrendingUp}
        />

        <StatCard
          title="Projects At Risk"
          value={String(atRiskProjects)}
          subtitle="need attention"
          icon={LuCircleAlert}
          warning={atRiskProjects > 0}
        />

        <StatCard
          title="Total Project Budget"
          value={totalBudget.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })}
          subtitle="across listed projects"
          icon={LuIndianRupee}
        />

        <StatCard
          title="Pending Invoices"
          value={`₹${pendingInvoices.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
          subtitle="awaiting payment"
          icon={LuPackage}
          warning={pendingInvoices > 0}
        />
      </div>

      {/* Projects + AI */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <ProjectOverview projects={projects} />
        <AIInsight projects={projects} pendingInvoices={pendingInvoices} />
      </div>

      {/* Activity + Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentActivity />
        <UpcomingTasks />
      </div>
    </div>
  );
}
