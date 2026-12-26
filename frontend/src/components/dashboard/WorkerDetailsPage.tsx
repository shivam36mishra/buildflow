
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  LuArrowLeft,
  LuSave,
  LuTrash2,
  LuUser,
  LuPhone,
  LuMapPin,
  LuBriefcaseBusiness,
} from "react-icons/lu";

import {
  getWorkerById,
  updateWorker,
  deleteWorker,
} from "../../services/workerService";

import { useProjects, ProjectDataStatus } from "../../context/ProjectsContext";
import { requestErrorMessage } from "../../services/workspaceService";
import type { WorkerRecord, WorkerInput, WorkerStatus } from "../../types/worker";

const initialFormData: WorkerInput = {
  name: "",
  role: "",
  phone: "",
  projectId: "",
  location: "",
  status: "Active",
  attendance: 0,
};

function WorkerDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [worker, setWorker] = useState<WorkerRecord | null>(null);
  const [formData, setFormData] =
    useState<WorkerInput>(initialFormData);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const { projects, loading: projectsLoading, error: projectsError } = useProjects();
  const [loadError, setLoadError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    if (!id) { setLoading(false); return; }
    getWorkerById(id, controller.signal)
      .then(found => {
        if (controller.signal.aborted) return;
        setWorker(found);
        const { id: _recordId, ...input } = found;
        setFormData(input);
      })
      .catch(cause => { if (!controller.signal.aborted) setLoadError(requestErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!id || busy) return;
    setBusy(true); setMutationError(""); setMessage("");
    try {
      setWorker(await updateWorker(id, formData));
      setMessage("Worker details updated successfully!");
    } catch (cause) { setMutationError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };

  const handleDelete = async () => {
    if (!worker || busy || !window.confirm(`Delete ${worker.name}?`)) return;
    setBusy(true); setMutationError(""); setMessage("");
    try { await deleteWorker(worker.id); navigate("/workers"); }
    catch (cause) { setMutationError(requestErrorMessage(cause)); setBusy(false); }
  };

  if (projectsLoading || projectsError) return <ProjectDataStatus />;
  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500">
        Loading worker details...
      </div>
    );
  }

  if (!worker) {
    return (
      <div className="p-8">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">
          {loadError || "Worker not found"}
        </h2>

        <button
          onClick={() => navigate("/workers")}
          className="mt-4 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          <LuArrowLeft />
          Back to Workers
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate("/workers")}
            className="mb-3 flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400"
          >
            <LuArrowLeft />
            Back to Workers
          </button>

          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Worker Details
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            View and manage worker information
          </p>
        </div>

        <button
          onClick={handleDelete} disabled={busy}
          className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950"
        >
          <LuTrash2 />
          Delete Worker
        </button>
      </div>

      {mutationError && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{mutationError}</p>}
      {/* Worker Profile */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {worker.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()}
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white">
              {worker.name}
            </h2>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              {worker.role}
            </p>

            <span className="mt-2 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {worker.status}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <LuPhone className="text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Phone</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {worker.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LuBriefcaseBusiness className="text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Project</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {projects.find(p => p.id === worker.projectId)?.name ?? "Unavailable project"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LuMapPin className="text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Location</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {worker.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LuUser className="text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Attendance</p>
              <p className="text-sm font-medium text-slate-800 dark:text-white">
                {worker.attendance}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="mb-6 text-lg font-bold text-slate-800 dark:text-white">
          Edit Worker Information
        </h2>

        {message && (
          <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
            {message}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Phone Number
            </label>
            <input
              type="tel"
              required
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Role
            </label>
            <input
              type="text"
              required
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Project
            </label>
            <select required value={formData.projectId} onChange={e => setFormData({ ...formData, projectId: e.target.value })} className={"w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"}>
                    <option value="">Select project</option>
                    {projects.map(project => <option key={project.id} value={project.id}>{project.name} · {project.location}</option>)}
                  </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Location
            </label>
            <input
              type="text"
              required
              value={formData.location}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  status: e.target.value as WorkerStatus,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            >
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Attendance (%)
            </label>
            <input
              type="number"
              required
              min="0"
              max="100"
              value={formData.attendance}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  attendance: Number(e.target.value),
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-7 flex justify-end">
          <button
            type="submit" disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <LuSave />
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}

export default WorkerDetailsPage;
