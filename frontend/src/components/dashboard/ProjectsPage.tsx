import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
  LuArrowUpRight,
  LuBuilding2,
  LuMapPin,
  LuCircleAlert,
  LuCircleCheck,
  LuClock3,
  LuPlus,
  LuSearch,
  LuSlidersHorizontal,
  LuX,
  LuPencil,
  LuTrash2,
} from "react-icons/lu";

import type { Project, ProjectStatus } from "../../types/project";
import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { projectErrorMessage } from "../../services/projectService";

import { budgetFromInput, budgetInput, readBudget, displayProjectBudget, type BudgetUnit } from "../../utils/budget";

const statusConfig = {
  "On Track": {
    icon: LuCircleCheck,
    className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  "At Risk": {
    icon: LuCircleAlert,
    className: "bg-bf-danger/10 text-bf-danger",
  },
  Completed: {
    icon: LuCircleCheck,
    className: "bg-blue-500/10 text-blue-700 dark:text-blue-300",
  },
};

const emptyForm = {
  name: "",
  location: "",
  progress: "0",
  budget: "",
  budgetUnit: "10000000" as BudgetUnit,
  timeline: "",
  status: "On Track" as ProjectStatus,
};

export default function ProjectsPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { projects, loading, error, create, update, remove } = useProjects();
  const [saving, setSaving] = useState(false);
  const [mutationError, setMutationError] = useState("");

  const [searchTerm, setSearchTerm] = useState(
    typeof location.state?.searchTerm === "string" ? location.state.searchTerm : ""
  );

  const [statusFilter, setStatusFilter] = useState("All Status");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const navigationSearch = typeof location.state?.searchTerm === "string"
    ? location.state.searchTerm : "";

  useEffect(() => {
    setSearchTerm(navigationSearch);
    setStatusFilter(["All Status", "Active", "On Track", "At Risk", "Completed"].includes(location.state?.statusFilter) ? location.state.statusFilter : "All Status");
  }, [location.key, navigationSearch, location.state?.statusFilter]);

  const activeProjects = projects.filter(
    (project) => project.status !== "Completed"
  ).length;

  const atRiskProjects = projects.filter(
    (project) => project.status === "At Risk"
  ).length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        project.name.toLowerCase().includes(search) ||
        project.location.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All Status" || (statusFilter === "Active" && project.status !== "Completed") ||
        project.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchTerm, statusFilter]);

  const openAddModal = () => {
    setMutationError("");
    setEditingId(null);
    setFormData(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (project: Project) => {
    setMutationError("");
    setEditingId(project.id);

    setFormData({
      name: project.name,
      location: project.location,
      progress: String(project.progress),
      ...budgetInput(project.budget),
      timeline: project.timeline,
      status: project.status,
    });

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setMutationError("");
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  // Delete project with confirmation
  const handleDelete = async (project: Project) => {
    if (saving) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setSaving(true);
    setMutationError("");
    try {
      await remove(project.id);
    } catch (cause) {
      setMutationError(projectErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setMutationError("");

    const progress = Number(formData.progress);
    const budget = budgetFromInput(formData.budget, formData.budgetUnit);
    if (!budget) { setMutationError("Enter a positive numeric budget (maximum ₹1,00,000 Cr, accurate to paise)."); return; }

    if (
      !formData.name.trim() ||
      !formData.location.trim() ||
      !formData.budget.trim() ||
      !formData.timeline.trim() ||
      !formData.progress.trim() ||
      !Number.isFinite(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      setMutationError("Please enter valid project details.");
      return;
    }

    const projectData = {
      name: formData.name.trim(),
      location: formData.location.trim(),
      progress,
      budget,
      timeline: formData.timeline.trim(),
      status: formData.status,
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await update(editingId, projectData);
      } else {
        await create(projectData);
        setSearchTerm("");
        setStatusFilter("All Status");
      }

      closeModal();
    } catch (cause) {
      setMutationError(projectErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  if (loading || error) return <ProjectDataStatus />;

  return (
    <div className="bf-page-content mx-auto w-full max-w-[1450px] space-y-6">
      {/* Page Header */}
      <section className="bf-module-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.16em] text-bf-steel">
            Operations
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bf-text">
            Projects
          </h1>

          <p className="mt-1 text-sm text-bf-muted">
            Manage and monitor all active construction projects.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
        >
          <LuPlus size={17} />
          New Project
        </button>
      </section>

      {mutationError && !isModalOpen && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{mutationError}</p>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <SummaryCard
          label="Total Projects"
          tone="neutral"
          onClick={() => { setSearchTerm(""); setStatusFilter("All Status"); }}
          value={String(projects.length)}
          description="Across all sites"
          icon={LuBuilding2}
        />

        <SummaryCard
          label="Active"
          tone="mint"
          onClick={() => { setSearchTerm(""); setStatusFilter("Active"); }}
          value={String(activeProjects)}
          description="Currently running"
          icon={LuCircleCheck}
        />

        <SummaryCard
          label="At Risk"
          tone="risk"
          onClick={() => { setSearchTerm(""); setStatusFilter("At Risk"); }}
          value={String(atRiskProjects)}
          description="Need attention"
          icon={LuCircleAlert}
          warning
        />

        <SummaryCard
          label="Completed"
          tone="blue"
          onClick={() => { setSearchTerm(""); setStatusFilter("Completed"); }}
          value={String(completedProjects)}
          description="Completed projects"
          icon={LuClock3}
        />
      </section>

      {/* Search and Filters */}
      <section className="flex flex-col gap-3 rounded-xl border border-bf-line bg-bf-concrete-2 p-4 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <LuSearch
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-bf-muted"
          />

          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="w-full rounded-lg border border-bf-line bg-bf-concrete px-10 py-2.5 text-sm text-bf-text placeholder:text-bf-muted outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setSearchTerm("");
            setStatusFilter("All Status");
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm font-medium text-bf-muted transition hover:border-bf-steel hover:text-bf-text"
        >
          <LuSlidersHorizontal size={16} />
          Clear Filters
        </button>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
        >
          <option>All Status</option>
          <option>Active</option>
          <option>On Track</option>
          <option>At Risk</option>
          <option>Completed</option>
        </select>
      </section>

      {/* Projects Table */}
      <section className="bf-panel overflow-hidden rounded-xl border border-bf-line bg-bf-concrete-2">
        <div className="flex flex-col gap-1 border-b border-bf-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              All Projects
            </h2>

            <p className="mt-0.5 text-xs text-bf-muted">
              Current status across your construction sites
            </p>
          </div>

          <span className="text-xs text-bf-muted">
            {filteredProjects.length} projects found
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px]">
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
                  Timeline
                </th>

                <th className="px-5 py-3 font-data text-[10px] uppercase tracking-wider text-bf-muted">
                  Status
                </th>

                <th className="px-5 py-3 text-right font-data text-[10px] uppercase tracking-wider text-bf-muted">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-bf-muted"
                  >
                    {projects.length === 0 ? "No projects yet. Click New Project to create your first project." : "No projects match your search or filters."}
                  </td>
                </tr>
              ) : (
                filteredProjects.map((project) => {
                  const config = statusConfig[project.status];
                  const StatusIcon = config.icon;

                  return (
                    <tr
                      key={project.id}
                      className="bf-click-row border-b border-bf-line last:border-b-0 transition"
                      onClick={e => { if (!(e.target as HTMLElement).closest("button,a") && !window.getSelection()?.toString()) navigate(`/projects/${project.id}`); }}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3"><span className="bf-project-glyph"><LuBuilding2 size={17} /></span><div><Link to={`/projects/${project.id}`} className="text-sm font-semibold text-bf-text hover:text-bf-steel">{project.name}</Link><p className="mt-1 flex items-center gap-1 text-xs text-bf-muted"><LuMapPin size={11}/>{project.location}</p></div></div>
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

                      <td className="px-5 py-4">
                        <span className="font-data text-xs font-semibold text-bf-text" title={project.budget}>{displayProjectBudget(project.budget)}</span>{readBudget(project.budget) === null && <span className="block text-xs text-bf-danger">Needs correction</span>}
                      </td>

                      <td className="px-5 py-4">
                        <span className="text-xs text-bf-muted">
                          {project.timeline}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${config.className}`}
                        >
                          <StatusIcon size={12} />
                          {project.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-4">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(project)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-bf-muted transition hover:text-bf-text"
                          >
                            <LuPencil size={13} />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleDelete(project)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400 transition hover:text-red-300"
                          >
                            <LuTrash2 size={13} />
                            Delete
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => navigate(`/projects/${project.id}`)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-bf-steel transition hover:text-bf-steel-light"
                          >
                            Details
                            <LuArrowUpRight size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-xl rounded-xl border border-bf-line bg-bf-concrete-2 p-6 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="font-data text-[10px] uppercase tracking-[0.15em] text-bf-steel">
                  Project Management
                </p>

                <h2 className="mt-1 font-display text-xl font-semibold text-bf-text">
                  {editingId !== null ? "Edit Project" : "Create New Project"}
                </h2>

                <p className="mt-1 text-xs text-bf-muted">
                  {editingId !== null
                    ? "Update the details of your construction project."
                    : "Add the basic details of your construction project."}
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                className="rounded-lg p-2 text-bf-muted transition hover:bg-bf-concrete hover:text-bf-text"
                aria-label="Close modal"
              >
                <LuX size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <fieldset disabled={saving} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Project Name
                  </label>

                  <input
                    required
                    type="text"
                    value={formData.name}
                    onChange={(event) =>
                      setFormData({ ...formData, name: event.target.value })
                    }
                    placeholder="e.g. Sunrise Apartments"
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Location
                  </label>

                  <input
                    required
                    type="text"
                    value={formData.location}
                    onChange={(event) =>
                      setFormData({ ...formData, location: event.target.value })
                    }
                    placeholder="e.g. Delhi, India"
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  />
                </div>

                <div>
                  <label htmlFor="project-budget" className="mb-1.5 block text-sm font-medium text-bf-text">Budget</label>
                  <div className="grid grid-cols-[minmax(0,1fr)_112px] gap-2">
                    <input id="project-budget" required type="number" inputMode="decimal" min="0" step="any" value={formData.budget}
                      onChange={e => setFormData({...formData, budget:e.target.value})} placeholder="e.g. 2.5"
                      className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel" />
                    <select aria-label="Budget unit" value={formData.budgetUnit} onChange={e=>setFormData({...formData,budgetUnit:e.target.value as BudgetUnit})} className="rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text">
                      <option value="1">Rupees</option><option value="100000">Lakh</option><option value="10000000">Crore</option>
                    </select>
                  </div>
                  <p className="mt-2 text-xs font-medium text-bf-steel">{budgetFromInput(formData.budget,formData.budgetUnit) ? "Total budget: "+readBudget(budgetFromInput(formData.budget,formData.budgetUnit))?.toLocaleString("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0}) : "Enter an amount and select a unit."}</p>
                  {editingId && readBudget(projects.find(p=>p.id===editingId)?.budget)===null && <p className="mt-1 text-xs text-bf-danger">The previous budget is not a valid currency amount. Enter its corrected value.</p>}
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-bf-text">
                      Progress (%)
                    </label>

                    <input
                      required
                      type="number"
                      min="0"
                      max="100"
                      value={formData.progress}
                      onChange={(event) =>
                        setFormData({ ...formData, progress: event.target.value })
                      }
                      className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Project Timeline
                  </label>

                  <input
                    required
                    type="text"
                    value={formData.timeline}
                    onChange={(event) =>
                      setFormData({ ...formData, timeline: event.target.value })
                    }
                    placeholder="e.g. Jan 2027 – Dec 2027"
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-bf-text">
                    Project Status
                  </label>

                  <select
                    value={formData.status}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        status: event.target.value as ProjectStatus,
                      })
                    }
                    className="w-full rounded-lg border border-bf-line bg-bf-concrete px-3 py-2.5 text-sm text-bf-text outline-none focus:border-bf-steel"
                  >
                    <option value="On Track">On Track</option>
                    <option value="At Risk">At Risk</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

              </fieldset>
              {mutationError && (
                <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">{mutationError}</p>
              )}
              <div className="flex justify-end gap-3 border-t border-bf-line pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="rounded-lg border border-bf-line px-4 py-2.5 text-sm font-medium text-bf-text transition hover:bg-bf-concrete"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-bf-steel-light"
                >
                  {saving ? "Saving..." : editingId !== null ? (
                    <>
                      <LuPencil size={15} />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <LuPlus size={16} />
                      Create Project
                    </>
                  )}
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
  label,
  value,
  description,
  icon: Icon,
  warning = false, tone, onClick,
}: {
  label: string;
  value: string;
  description: string;
  icon: typeof LuBuilding2;
  warning?: boolean; tone: string; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} data-tone={tone} className="bf-metric-card bf-metric-link rounded-xl border border-bf-line bg-bf-concrete-2 p-4 sm:p-5 text-left">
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
              ? "bg-bf-danger/10 text-bf-danger"
              : tone === "blue" ? "bg-blue-500/10 text-blue-500" : tone === "neutral" ? "bg-bf-line text-bf-muted"
              : "bg-bf-steel/10 text-bf-steel"
          }`}
        >
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-3 pr-3 text-xs text-bf-muted">{description}</p><LuArrowUpRight className="bf-metric-arrow" size={14}/>
    </button>
  );
}
