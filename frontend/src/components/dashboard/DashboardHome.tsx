import { ProjectHealth } from "./ProjectHealth";

import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  LuArrowUpRight,
  LuBuilding2,
  LuWallet,
  LuArrowRight,
  LuCalendarDays,
  LuCircleAlert,
  LuIndianRupee,
  LuPackage,
  LuClock3,
} from "react-icons/lu";

import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import type { Project } from "../../types/project";

interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  warning?: boolean;
  fullValue?: string;
  tone?: string; filter?: string;
}

import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { useAccount } from "../../context/AccountContext";
import { useAuth } from "../../context/AuthContext";
import { formatCompactINR, portfolioBudget, displayProjectBudget } from "../../utils/budget";
import { expenseTotals, expenseProjectName } from "../../utils/expenses";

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

function StatCard({ title, value, subtitle, icon: Icon, fullValue, warning = false, tone = warning ? "risk" : "mint", filter }: StatCardProps) {
  const cardClass = `bf-metric-card ${filter ? "bf-metric-link" : ""} bf-dashboard-metric rounded-xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel`;
  const content = <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-bf-muted">{title}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone === "risk" ? "bg-bf-danger/15 text-bf-danger" : tone === "blue" ? "bg-blue-500/10 text-blue-500" : tone === "neutral" ? "bg-bf-line text-bf-muted" : "bg-bf-steel/10 text-bf-steel"}`}><Icon size={19} /></span>
      </div>
      <h3 className="mt-3 font-display text-[28px] font-semibold leading-tight text-bf-text" title={fullValue}>{value}</h3>
      <p className="mt-2 pr-3 text-xs text-bf-muted">{subtitle}</p>{filter && <LuArrowUpRight className="bf-metric-arrow" size={14}/>}
  </>;
  return filter ? <Link to="/projects" state={{statusFilter:filter}} data-tone={tone} className={cardClass}>{content}</Link>
    : <div data-tone={tone} className={cardClass}>{content}</div>;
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

      <div className="hidden overflow-x-auto sm:block">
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
            {projects.slice(0, 5).map((project) => (
              <tr
                key={project.id}
                className="border-b border-bf-line/70 last:border-b-0"
              >
                <td className="px-5 py-4">
                  <Link className="text-sm font-semibold text-bf-text hover:text-bf-steel" to={`/projects/${project.id}`}>{project.name}</Link>

                  <p className="mt-1 text-xs text-bf-muted">
                    {project.location}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="h-2 w-24 overflow-hidden rounded-full bg-bf-line">
                      <div
                        className="bf-progress-fill h-full rounded-full" data-status={project.status}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>

                    <span className="font-data text-xs text-bf-muted">
                      {project.progress}%
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4 font-data text-xs text-bf-text">
                  {displayProjectBudget(project.budget)}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      project.status === "At Risk"
                        ? "bg-bf-danger/15 text-bf-danger"
                        : project.status === "Completed"
                          ? "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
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
                  className="px-5 py-4 text-sm text-bf-muted"
                >
                  <div className="bf-empty"><span className="bf-empty-icon"><LuBuilding2 size={22} /></span><p>No projects available.</p><Link to="/projects" className="font-semibold text-bf-steel">Set up your first project <LuArrowRight size={14} className="inline" /></Link></div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="sm:hidden divide-y divide-bf-line">
        {projects.slice(0,5).map(project => (
          <Link key={project.id} to={`/projects/${project.id}`} className="block p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="break-words text-sm font-semibold text-bf-text">{project.name}</p><p className="mt-1 text-xs text-bf-muted">{project.location}</p></div>
              <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold ${project.status === "At Risk" ? "bg-bf-danger/10 text-bf-danger" : project.status === "Completed" ? "bg-blue-500/10 text-blue-700 dark:text-blue-300" : "bg-bf-steel/10 text-bf-steel"}`}>{project.status}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-bf-muted"><span>{displayProjectBudget(project.budget)}</span><span>{project.progress}% complete</span></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bf-line"><div className="bf-progress-fill h-full rounded-full" data-status={project.status} style={{ width: `${project.progress}%` }} /></div>
          </Link>
        ))}
        {!projects.length && <div className="bf-empty"><span className="bf-empty-icon"><LuBuilding2 size={22} /></span><p className="text-sm text-bf-muted">No projects available.</p><Link to="/projects" className="text-sm font-semibold text-bf-steel">Set up your first project <LuArrowRight size={14} className="inline" /></Link></div>}
      </div>
    </div>
  );
}


function NeedsAttention({ projects, pendingInvoices }: { projects: Project[]; pendingInvoices: number }) {
  const { schedules } = useWorkspace();
  const risk = projects.filter(p => p.status === "At Risk").length;
  const delayed = schedules.filter(s => s.status === "Delayed").length;
  const items = [
    { Icon: LuCircleAlert, value: risk, title: "At-risk projects", to: "/projects", warning: risk > 0 },
    { Icon: LuClock3, value: delayed, title: "Delayed tasks", to: "/schedule", warning: delayed > 0 },
    { Icon: LuWallet, value: pendingInvoices.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }), title: "Awaiting payment", to: "/budget", warning: pendingInvoices > 0 },
  ];
  return <section className="bf-panel rounded-xl border border-bf-line bg-bf-concrete-2 p-5">
    <div className="bf-dashboard-title-row"><h2>Needs attention</h2></div>
    <div className="mt-3 divide-y divide-bf-line">
      {items.map(({ Icon, value, title, to, warning }) => <Link key={title} to={to} className="flex items-center gap-3 py-3 hover:text-bf-steel"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${warning ? "bg-bf-danger/10 text-bf-danger" : "bg-bf-steel/10 text-bf-steel"}`}><Icon size={17} /></span><span className="min-w-0 flex-1 text-sm text-bf-muted">{title}</span><strong className="text-sm font-semibold text-bf-text break-all">{value}</strong><LuArrowUpRight size={14} className="shrink-0 text-bf-muted" /></Link>)}
    </div>
  </section>;
}

function RecentActivity() {
  const { expenses, schedules } = useWorkspace();
  const { projects } = useProjects();
  const names = useMemo(() => new Map(projects.map(p=>[p.id,p.name])), [projects]);
  const activities = useMemo(() => {
    const expenseActivities = expenses.map((expense) => ({
      id: `expense-${expense.id}`,
      date: expense.date,
      title: expense.status === "Paid" ? "Expense payment recorded" : "Invoice awaiting payment",
      description: `${expense.description} · ${expenseProjectName(expense,names)} · ₹${expense.amount.toLocaleString("en-IN")}`,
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
  }, [expenses, schedules, names]);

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

  const {total: totalBudget, invalid: invalidBudgets} = portfolioBudget(projects);

  const pendingInvoices = expenseTotals(expenses).pending;

  const userName = settings?.fullName || user?.name || "there";

  if (loading || error) return <ProjectDataStatus />;
  if (workspaceLoading || workspaceError) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content space-y-6">
      <section className="bf-dashboard-hero">
        <div>
          <div className="bf-hero-date"><LuCalendarDays size={15} /> {formatToday()}</div>
          <h1>{getGreeting()}, {userName}</h1>
          <p>Here's what's happening across your construction sites today.</p>
        </div>
        <div className="bf-dashboard-hero-actions">
          <Link to="/projects" className="bf-hero-cta"><LuBuilding2 size={17} /> Manage projects</Link>
          <Link to="/reports" className="bf-hero-secondary">View reports <LuArrowUpRight size={15} /></Link>
        </div>
      </section>

      {/* KPI Cards */}
      <div className="bf-dashboard-stats grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          title="Active Projects"
          value={String(activeProjects)}
          subtitle="projects running"
          icon={LuBuilding2} filter="Active"
        />

        <StatCard
          title="Projects At Risk"
          value={String(atRiskProjects)}
          subtitle="need attention"
          icon={LuCircleAlert}
          warning={atRiskProjects > 0} tone="risk" filter="At Risk"
        />

        <StatCard
          title="Total Project Budget"
          value={formatCompactINR(totalBudget)}
          fullValue={totalBudget.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })}
          subtitle={invalidBudgets ? `${invalidBudgets} budget(s) need correction; known total` : "across listed projects"}
          icon={LuIndianRupee} tone="blue"
        />

        <StatCard
          title="Pending Invoices"
          value={formatCompactINR(pendingInvoices)}
          fullValue={pendingInvoices.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })}
          subtitle="awaiting payment"
          icon={LuPackage}
          tone="neutral"
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <ProjectOverview projects={projects} />
        <ProjectHealth projects={projects} />
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        <NeedsAttention projects={projects} pendingInvoices={pendingInvoices} />
        <UpcomingTasks />
        <div className="lg:col-span-2 2xl:col-span-1"><RecentActivity /></div>
      </div>
    </div>
  );
}
