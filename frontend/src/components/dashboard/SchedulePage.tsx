
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";

import {
  LuCalendarDays,
  LuClock3,
  LuCircleCheck,
  LuCircleAlert,
  LuHardHat,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuX,
} from "react-icons/lu";

import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { requestErrorMessage } from "../../services/workspaceService";
import type { ScheduleItem, ScheduleInput, ScheduleStatus } from "../../types/workspace";
const emptyForm: ScheduleInput = { projectId: "", task: "", workerId: "", date: "", time: "", status: "In Progress" };

function formatDate(date: string) {
  if (!date) return "-";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function StatusBadge({ status }: { status: ScheduleStatus }) {
  const styles = {
    Completed: "bg-green-500/10 text-green-600",
    "In Progress": "bg-bf-steel/10 text-bf-steel",
    Delayed: "bg-bf-danger/15 text-bf-danger",
  };

  const icons = {
    Completed: <LuCircleCheck size={14} />,
    "In Progress": <LuClock3 size={14} />,
    Delayed: <LuCircleAlert size={14} />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {icons[status]}
      {status}
    </span>
  );
}

export default function SchedulePage() {
  const { schedules, workers, loading, error, createSchedule, updateSchedule, deleteSchedule } = useWorkspace();
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] =
    useState<ScheduleInput>(emptyForm);
  const [filter, setFilter] = useState("All");

  const openAddModal = () => {
    setMutationError("");
    setEditingId(null);
    setFormData({
      ...emptyForm,
      date: getToday(),
      workerId: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: ScheduleItem) => {
    setMutationError("");
    setEditingId(item.id);
    setFormData({
      projectId: item.projectId,
      task: item.task,
      workerId: item.workerId,
      date: item.date,
      time: item.time,
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return;
    const worker = workers.find(w=>w.id===formData.workerId);
    if (worker?.projectId!==formData.projectId && formData.status!=="Completed") { setMutationError("Select a worker assigned to this project."); return; }
    if (formData.status!=="Completed" && schedules.some(s=>s.id!==editingId && s.workerId===formData.workerId && s.date===formData.date && s.time===formData.time && s.status!=="Completed")) { setMutationError("This worker already has a task at the chosen date and time."); return; }
    setBusy(true); setMutationError("");
    try {
      if (editingId !== null) await updateSchedule(editingId, formData);
      else await createSchedule(formData);
      closeModal(); setFilter("All");
    } catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };
  const handleDelete = async (id: string) => {
    if (busy || !window.confirm("Are you sure you want to delete this schedule?")) return;
    setBusy(true); setMutationError("");
    try { await deleteSchedule(id); }
    catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };

  const today = getToday();

  const todayTasks = schedules.filter(
    (item) => item.date === today
  ).length;

  const inProgressTasks = schedules.filter(
    (item) => item.status === "In Progress"
  ).length;

  const delayedTasks = schedules.filter(
    (item) => item.status === "Delayed"
  ).length;

  const filteredSchedules =
    filter === "All"
      ? schedules
      : schedules.filter((item) => item.status === filter);

  const inputClass =
    "w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel";

  if (projectsLoading || projectsError) return <ProjectDataStatus />;
  if (loading || error) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content mx-auto max-w-7xl space-y-6">
      {!isModalOpen && mutationError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
      {/* Header */}
      <div className="bf-module-header flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-data text-xs uppercase tracking-[0.15em] text-bf-steel">
            BuildFlow
          </p>

          <h1 className="mt-1 text-3xl font-bold text-bf-text">
            Schedule
          </h1>

          <p className="mt-1 text-sm text-bf-muted">
            Manage project tasks, workers and construction timelines.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal} disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
        >
          <LuPlus size={17} />
          Add Schedule
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Today's Tasks"
          value={String(todayTasks)}
          description="Tasks scheduled today"
          icon={<LuCalendarDays size={20} />}
        />

        <SummaryCard
          title="In Progress"
          value={String(inProgressTasks)}
          description="Tasks currently active"
          icon={<LuClock3 size={20} />}
        />

        <SummaryCard
          title="Delayed"
          value={String(delayedTasks)}
          description="Tasks need attention"
          icon={<LuCircleAlert size={20} />}
        />
      </div>

      {/* Schedule table */}
      <div className="bf-panel overflow-hidden rounded-xl border border-bf-line bg-bf-concrete-2 shadow-panel">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bf-line px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              Upcoming Schedule
            </h2>

            <p className="mt-1 text-sm text-bf-muted">
              Manage your construction activities.
            </p>
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2 text-sm text-bf-text outline-none"
          >
            <option value="All">All Status</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="Delayed">Delayed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="border-b border-bf-line bg-bf-concrete">
              <tr>
                {[
                  "Project",
                  "Task",
                  "Worker",
                  "Date",
                  "Time",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-bf-line">
              {filteredSchedules.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-bf-concrete"
                >
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium text-bf-text">
                      {item.project}
                    </p>
                  </td>

                  <td className="px-5 py-4 text-sm text-bf-text">
                    {item.task}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-bf-steel/10 text-bf-steel">
                        <LuHardHat size={15} />
                      </span>

                      <span className="text-sm text-bf-muted">
                        {item.worker}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4 font-data text-xs text-bf-muted">
                    {formatDate(item.date)}
                  </td>

                  <td className="px-5 py-4 font-data text-xs text-bf-muted">
                    {item.time}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        title="Edit schedule"
                        onClick={() => openEditModal(item)} disabled={busy}
                        className="rounded-lg p-2 text-bf-steel transition hover:bg-bf-steel/10"
                      >
                        <LuPencil size={16} />
                      </button>

                      <button
                        type="button"
                        title="Delete schedule"
                        onClick={() => handleDelete(item.id)} disabled={busy}
                        className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                      >
                        <LuTrash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredSchedules.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-bf-muted"
                  >
                    No schedules found. Add a new schedule to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-bf-text">
                  {editingId !== null ? "Edit Schedule" : "Add Schedule"}
                </h2>

                <p className="mt-1 text-sm text-bf-muted">
                  Enter the construction task details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => { if (!busy) closeModal(); }}
                className="rounded-lg p-2 text-bf-muted hover:bg-bf-concrete"
              >
                <LuX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mutationError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
              {(!projects.length || !workers.length) && <p className="text-sm text-bf-danger">Add a project and worker before scheduling a task.</p>}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-bf-text">
                  Project Name
                </label>

                <select required value={formData.projectId} onChange={e => setFormData({ ...formData, projectId: e.target.value, workerId: "" })} className={inputClass}>
                    <option value="">Select project</option>
                    {projects.map(project => <option key={project.id} value={project.id}>{project.name} · {project.location}</option>)}
                  </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-bf-text">
                  Task Name
                </label>

                <input
                  required
                  value={formData.task}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      task: e.target.value,
                    })
                  }
                  placeholder="e.g. Foundation Work"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-bf-text">
                  Assign Worker
                </label>

                <select
                  required
                  value={formData.workerId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      workerId: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Select worker</option>

                  {workers.filter(worker => worker.projectId === formData.projectId || (editingId && worker.id === formData.workerId)).map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.name} - {worker.role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Date
                  </label>

                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        date: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Time
                  </label>

                  <input
                    type="time"
                    required
                    value={formData.time}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        time: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-bf-text">
                  Task Status
                </label>

                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as ScheduleStatus,
                    })
                  }
                  className={inputClass}
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Delayed">Delayed</option>
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-bf-line pt-5">
                <button
                  type="button"
                  onClick={() => { if (!busy) closeModal(); }}
                  className="rounded-lg border border-bf-line px-4 py-2.5 text-sm font-medium text-bf-muted hover:bg-bf-concrete"
                >
                  Cancel
                </button>

                <button
                  type="submit" disabled={busy || !projects.length || !workers.length}
                  className="rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
                >
                  {busy ? "Saving..." : editingId !== null ? "Save Changes" : "Add Schedule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="bf-metric-card rounded-xl border border-bf-line bg-bf-concrete-2 p-5 shadow-panel">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
            {title}
          </p>

          <p className="mt-2 font-display text-3xl font-bold text-bf-text">
            {value}
          </p>

          <p className="mt-1 text-xs text-bf-muted">{description}</p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bf-steel/10 text-bf-steel">
          {icon}
        </div>
      </div>
    </div>
  );
}
