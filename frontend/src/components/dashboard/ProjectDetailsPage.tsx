import { useEffect, useState } from "react";
import axios from "axios";
import type { Project } from "../../types/project";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import {
  LuArrowLeft,
  LuBuilding2,
  LuCalendarDays,
  LuMapPin,
  LuWallet,
} from "react-icons/lu";

import { getProjectById, projectErrorMessage } from "../../services/projectService";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const backTo = location.state?.from === "reports" ? "/reports" : "/projects";

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setProject(null);
    setLoading(true);
    setError("");

    if (!id) {
      setLoading(false);
      return () => controller.abort();
    }

    getProjectById(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProject(data);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (axios.isAxiosError(cause) && [400, 404].includes(cause.response?.status ?? 0)) {
          return;
        }
        setError(projectErrorMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id]);

  if (loading || (project && project.id !== id)) {
    return <p role="status" className="rounded-xl border border-bf-line bg-bf-concrete-2 p-8 text-center text-sm text-bf-muted">Loading project...</p>;
  }

  if (!project) {
    return (
      <div className="mx-auto w-full max-w-[1450px]">
        <div className="rounded-xl border border-bf-line bg-bf-concrete-2 p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-bf-text">
            {error ? "Unable to load project" : "Project Not Found"}
          </h1>

          <p className="mt-2 text-sm text-bf-muted">
            {error || "The project you are looking for does not exist or is not accessible."}
          </p>

          <button
            type="button"
            onClick={() => navigate(backTo)}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
          >
            <LuArrowLeft size={16} />
            {backTo === "/reports" ? "Back to Reports" : "Back to Projects"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bf-page-content bf-page-content mx-auto w-full max-w-[1450px] space-y-6">
      {/* Back */}
      <button
        type="button"
        onClick={() => navigate(backTo)}
        className="inline-flex items-center gap-2 text-sm font-medium text-bf-muted transition hover:text-bf-text"
      >
        <LuArrowLeft size={16} />
        {backTo === "/reports" ? "Back to Reports" : "Back to Projects"}
      </button>

      {/* Header */}
      <section className="bf-module-header flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-data text-[10px] uppercase tracking-[0.16em] text-bf-steel">
            Project Details
          </p>

          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-bf-text">
            {project.name}
          </h1>

          <p className="mt-1 flex items-center gap-1.5 text-sm text-bf-muted">
            <LuMapPin size={15} />
            {project.location}
          </p>
        </div>

        <span
          className={`inline-flex w-fit items-center rounded-full px-3 py-1.5 text-xs font-medium ${
            project.status === "On Track"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : project.status === "At Risk"
                ? "bg-bf-danger/10 text-bf-danger"
                : "bg-blue-500/10 text-blue-700 dark:text-blue-300"
          }`}
        >
          {project.status}
        </span>
      </section>

      {/* Main Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InfoCard
          icon={LuBuilding2}
          label="Project"
          value={project.name}
        />

        <InfoCard
          icon={LuMapPin}
          label="Location"
          value={project.location}
        />

        <InfoCard
          icon={LuWallet}
          label="Budget"
          value={project.budget}
        />

        <InfoCard
          icon={LuCalendarDays}
          label="Timeline"
          value={project.timeline}
        />
      </section>

      {/* Direct link to the selected project's existing Budget screen. */}
      <div className="flex justify-end"><Link to={`/budget?project=${project.id}`} className="inline-flex w-fit items-center justify-center gap-2 rounded-lg border border-bf-line bg-bf-concrete-2 px-4 py-2.5 text-sm font-semibold text-bf-steel transition hover:border-bf-steel hover:bg-bf-steel/5"><LuWallet size={16}/> View project budget</Link></div>

      {/* Progress */}
      <section className="rounded-xl border border-bf-line bg-bf-concrete-2 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-bf-text">
              Project Progress
            </h2>

            <p className="mt-1 text-sm text-bf-muted">
              Current completion status
            </p>
          </div>

          <span className="font-data text-lg font-medium text-bf-text">
            {project.progress}%
          </span>
        </div>

        <div className="mt-5 h-3 overflow-hidden rounded-full bg-bf-line">
          <div
            className="bf-progress-fill h-full rounded-full" data-status={project.status}
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </section>

      {/* Overview */}
      <section className="rounded-xl border border-bf-line bg-bf-concrete-2 p-6">
        <h2 className="font-display text-lg font-semibold text-bf-text">
          Project Overview
        </h2>

        <p className="mt-2 text-sm leading-6 text-bf-muted">
          {project.name} is currently at {project.progress}% completion.
          The project is located in {project.location} with a total budget
          of {project.budget}. The planned timeline is {project.timeline}.
        </p>
      </section>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof LuBuilding2;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-bf-line bg-bf-concrete-2 p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bf-steel/10 text-bf-steel">
          <Icon size={18} />
        </div>

        <p className="font-data text-[10px] uppercase tracking-[0.12em] text-bf-muted">
          {label}
        </p>
      </div>

      <p className="mt-4 text-sm font-medium text-bf-text">
        {value}
      </p>
    </div>
  );
}