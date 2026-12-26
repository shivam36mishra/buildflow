import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { FormEvent, ReactNode } from "react";
import type { IconType } from "react-icons";

import {
  LuArrowUpRight,
  LuBriefcaseBusiness,
  LuCircleCheck,
  LuCircleAlert,
  LuClock3,
  LuHardHat,
  LuPlus,
  LuSearch,
  LuPhone,
  LuMapPin,
  LuX,
} from "react-icons/lu";

import { useWorkspace, WorkspaceDataStatus } from "../../context/WorkspaceContext";
import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { requestErrorMessage } from "../../services/workspaceService";

import type { WorkerInput, WorkerStatus } from "../../types/worker";

// Worker status styles
const statusConfig: Record<
  WorkerStatus,
  { icon: IconType; className: string }
> = {
  Active: {
    icon: LuCircleCheck,
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  "On Leave": {
    icon: LuClock3,
    className: "bg-bf-amber/10 text-bf-amber",
  },
  Inactive: {
    icon: LuCircleAlert,
    className: "bg-slate-500/10 text-slate-400",
  },
};

const initialFormData: WorkerInput = {
  name: "",
  role: "Site Engineer",
  phone: "",
  projectId: "",
  location: "",
  status: "Active",
  attendance: 100,
};

const fieldClass =
  "w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20";

export default function WorkersPage() { 
  const navigate = useNavigate();
  const { workers, loading, error, createWorker } = useWorkspace();
  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("All Roles");
  const [selectedStatus, setSelectedStatus] = useState("All Status");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [formData, setFormData] =
    useState<WorkerInput>(initialFormData);

  // Get unique worker roles dynamically
  const roles = [...new Set(workers.map((worker) => worker.role))];

  // Search and filter workers
  const filteredWorkers = workers.filter((worker) => {
    const search = searchTerm.toLowerCase().trim();

    const matchesSearch =
      worker.name.toLowerCase().includes(search) ||
      worker.role.toLowerCase().includes(search) ||
      worker.project.toLowerCase().includes(search) ||
      worker.location.toLowerCase().includes(search);

    const matchesRole =
      selectedRole === "All Roles" || worker.role === selectedRole;

    const matchesStatus =
      selectedStatus === "All Status" ||
      worker.status === selectedStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Summary calculations
  const activeCount = workers.filter(
    (worker) => worker.status === "Active"
  ).length;

  const leaveCount = workers.filter(
    (worker) => worker.status === "On Leave"
  ).length;

  const inactiveCount = workers.filter(
    (worker) => worker.status === "Inactive"
  ).length;

  const hasActiveFilters =
    searchTerm !== "" ||
    selectedRole !== "All Roles" ||
    selectedStatus !== "All Status";

  // Clear all filters
  function clearFilters() {
    setSearchTerm("");
    setSelectedRole("All Roles");
    setSelectedStatus("All Status");
  }

  // Reset add worker form
  function closeAddModal() {
    if (busy) return;
    setMutationError("");
    setIsAddModalOpen(false);
    setFormData(initialFormData);
  }

  // Add new worker
  async function handleAddWorker(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMutationError("");
    try {
      await createWorker(formData);
      clearFilters();
      setFormData(initialFormData);
      setIsAddModalOpen(false);
    } catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  }

  if (projectsLoading || projectsError) return <ProjectDataStatus />;
  if (loading || error) return <WorkspaceDataStatus />;

  return (
    <div className="bf-page-content mx-auto w-full max-w-[1450px] space-y-6">

      {/* Page Header */}
      <section className="bf-module-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.16em] text-bf-steel">
            Workforce
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bf-text">
            Workers
          </h1>

          <p className="mt-1 text-sm text-bf-muted">
            Manage your construction workforce and site assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => { setMutationError(""); setIsAddModalOpen(true); }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
        >
          <LuPlus size={17} />
          Add Worker
        </button>
      </section>

      {/* Add Worker Modal */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeAddModal();
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-2xl">

            {/* Modal Header */}
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-bf-text">
                  Add New Worker
                </h2>

                <p className="mt-1 text-xs text-bf-muted">
                  Enter the worker's information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeAddModal}
                className="rounded-lg p-2 text-bf-muted transition hover:bg-bf-line hover:text-bf-text"
              >
                <LuX size={18} />
              </button>
            </div>

            {/* Worker Form */}
            <form onSubmit={handleAddWorker} className="space-y-4">
              {mutationError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
              {!projects.length && <p className="text-sm text-bf-amber">Create a project first to assign a worker.</p>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                <FormField label="Full Name">
                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        name: e.target.value,
                      })
                    }
                    placeholder="e.g. Rahul Sharma"
                    className={fieldClass}
                  />
                </FormField>

                <FormField label="Phone Number">
                  <input
                    required
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        phone: e.target.value,
                      })
                    }
                    placeholder="+91 98765 43210"
                    className={fieldClass}
                  />
                </FormField>

                <FormField label="Role">
                  <select
                    value={formData.role}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        role: e.target.value,
                      })
                    }
                    className={fieldClass}
                  >
                    {[
                      "Site Engineer",
                      "Mason",
                      "Electrician",
                      "Plumber",
                      "Carpenter",
                      "Supervisor",
                      "Civil Supervisor",
                      "Safety Officer",
                    ].map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Project">
                  <select required value={formData.projectId} onChange={e => setFormData({ ...formData, projectId: e.target.value })} className={fieldClass}>
                    <option value="">Select project</option>
                    {projects.map(project => <option key={project.id} value={project.id}>{project.name} · {project.location}</option>)}
                  </select>
                </FormField>

                <FormField label="Location">
                  <input
                    required
                    type="text"
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        location: e.target.value,
                      })
                    }
                    placeholder="e.g. Noida, UP"
                    className={fieldClass}
                  />
                </FormField>

                <FormField label="Status">
                  <select
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as WorkerStatus,
                      })
                    }
                    className={fieldClass}
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </FormField>

                <FormField label="Attendance (%)">
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    value={formData.attendance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        attendance: Number(e.target.value),
                      })
                    }
                    className={fieldClass}
                  />
                </FormField>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 border-t border-bf-line pt-5">
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="rounded-lg border border-bf-line px-4 py-2.5 text-sm text-bf-muted transition hover:text-bf-text"
                >
                  Cancel
                </button>

                <button
                  type="submit" disabled={busy || !projects.length}
                  className="rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
                >
                  {busy ? "Saving..." : "Save Worker"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total Workers"
          value={String(workers.length)}
          description="Registered workers"
          icon={LuHardHat}
        />

        <SummaryCard
          label="Active Workers"
          value={String(activeCount)}
          description="Currently available"
          icon={LuCircleCheck}
        />

        <SummaryCard
          label="On Leave"
          value={String(leaveCount)}
          description="Currently unavailable"
          icon={LuClock3}
          warning
        />

        <SummaryCard
          label="Inactive Workers"
          value={String(inactiveCount)}
          description="Currently inactive"
          icon={LuBriefcaseBusiness}
        />
      </section>

      {/* Search and Filters */}
      <section className="rounded-xl border border-bf-line bg-bf-concrete-2 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

          {/* Search */}
          <div className="relative min-w-0 flex-1">
            <LuSearch
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-bf-muted"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, role, project or location..."
              className="w-full rounded-lg border border-bf-line bg-bf-concrete px-10 py-2.5 text-sm text-bf-text placeholder:text-bf-muted outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20"
            />
          </div>

          {/* Role Filter */}
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
          >
            <option value="All Roles">All Roles</option>

            {roles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
          >
            <option value="All Status">All Status</option>
            <option value="Active">Active</option>
            <option value="On Leave">On Leave</option>
            <option value="Inactive">Inactive</option>
          </select>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-bf-line px-3 py-2.5 text-sm text-bf-muted transition hover:border-bf-steel hover:text-bf-text"
            >
              <LuX size={15} />
              Clear
            </button>
          )}
        </div>
      </section>

      {/* Workers Table */}
      <section className="bf-panel overflow-hidden rounded-xl border border-bf-line bg-bf-concrete-2">

        {/* Table Header */}
        <div className="flex flex-col gap-1 border-b border-bf-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              Workforce Directory
            </h2>

            <p className="mt-0.5 text-xs text-bf-muted">
              Current workers and their site assignments
            </p>
          </div>

          <p className="text-xs text-bf-muted">
            Showing{" "}
            <span className="font-semibold text-bf-text">
              {filteredWorkers.length}
            </span>{" "}
            of {workers.length} workers
          </p>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px]">

            <thead>
              <tr className="border-b border-bf-line text-left">
                {[
                  "Worker",
                  "Role",
                  "Project",
                  "Location",
                  "Attendance",
                  "Contact",
                  "Status",
                  "Action",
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

            <tbody>
              {filteredWorkers.map((worker) => {
                const config = statusConfig[worker.status];
                const StatusIcon = config.icon;

                return (
                  <tr
                    key={worker.id}
                    className="border-b border-bf-line last:border-b-0 transition hover:bg-white/[0.025]"
                  >

                    {/* Worker */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bf-steel/15 font-data text-xs font-medium text-bf-steel-light">
                          {getInitials(worker.name)}
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-bf-text">
                            {worker.name}
                          </p>

                          <p className="mt-0.5 text-xs text-bf-muted">
                            Worker ID: BF-
                            {String(worker.id).padStart(3, "0")}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-4">
                      <span className="text-xs font-medium text-bf-text">
                        {worker.role}
                      </span>
                    </td>

                    {/* Project */}
                    <td className="px-5 py-4">
                      <span className="text-xs text-bf-muted">
                        {worker.project}
                      </span>
                    </td>

                    {/* Location */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-bf-muted">
                        <LuMapPin size={13} />
                        {worker.location}
                      </div>
                    </td>

                    {/* Attendance */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-bf-line">
                          <div
                            className="h-full rounded-full bg-bf-steel transition-all"
                            style={{
                              width: `${worker.attendance}%`,
                            }}
                          />
                        </div>

                        <span className="font-data text-xs text-bf-muted">
                          {worker.attendance}%
                        </span>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="px-5 py-4">
                      <a
                        href={`tel:${worker.phone.replace(/\s/g, "")}`}
                        className="inline-flex items-center gap-2 text-xs text-bf-muted transition hover:text-bf-steel"
                      >
                        <LuPhone size={13} />
                        {worker.phone}
                      </a>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${config.className}`}
                      >
                        <StatusIcon size={12} />
                        {worker.status}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/workers/${worker.id}`)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-bf-steel transition hover:text-bf-steel-light"
                      >
                        Details
                        <LuArrowUpRight size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {/* Empty State */}
              {filteredWorkers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <LuHardHat
                      size={28}
                      className="mx-auto text-bf-muted"
                    />

                    <p className="mt-3 text-sm font-medium text-bf-text">
                      No workers found
                    </p>

                    <p className="mt-1 text-xs text-bf-muted">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 text-xs font-medium text-bf-steel transition hover:text-bf-steel-light"
                    >
                      Clear all filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// Summary Card Component
function SummaryCard({
  label,
  value,
  description,
  icon: Icon,
  warning = false,
}: {
  label: string;
  value: string;
  description: string;
  icon: IconType;
  warning?: boolean;
}) {
  return (
    <div className="bf-metric-card rounded-xl border border-bf-line bg-bf-concrete-2 p-5 transition hover:border-bf-steel/40">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
            {label}
          </p>

          <p className="mt-3 font-display text-2xl font-semibold text-bf-text">
            {value}
          </p>
        </div>

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            warning
              ? "bg-bf-amber/10 text-bf-amber"
              : "bg-bf-steel/10 text-bf-steel"
          }`}
        >
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-3 text-xs text-bf-muted">
        {description}
      </p>
    </div>
  );
}

// Reusable Form Field
function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-bf-muted">
        {label}
      </label>

      {children}
    </div>
  );
}

// Get Worker Initials
function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
