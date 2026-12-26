import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useProjects } from "./ProjectsContext";
import { getWorkspace, workerApi, scheduleApi, expenseApi, requestErrorMessage } from "../services/workspaceService";
import type { WorkspaceSnapshot, ScheduleInput, ExpenseInput } from "../types/workspace";
import type { WorkerInput } from "../types/worker";

function useWorkspaceState() {
  const { projects } = useProjects();
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>({ projects: [], workers: [], schedules: [], expenses: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getWorkspace(controller.signal)
      .then(data => { if (!controller.signal.aborted) setSnapshot(data); })
      .catch(cause => { if (!controller.signal.aborted) setError(requestErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [request]);
  const reload = () => { setLoading(true); setError(""); setRequest(n => n + 1); };
  const names = useMemo(() => new Map(projects.map(p => [p.id, p.name])), [projects]);
  const workers = useMemo(() => snapshot.workers.map(w => ({ ...w, project: names.get(w.projectId) ?? "Unavailable project" })), [snapshot.workers, names]);
  const schedules = useMemo(() => {
    const workerNames = new Map(snapshot.workers.map(w => [w.id, w.name]));
    return snapshot.schedules.map(s => ({ ...s, project: names.get(s.projectId) ?? "Unavailable project", worker: workerNames.get(s.workerId) ?? "Unavailable worker" }));
  }, [names, snapshot.workers, snapshot.schedules]);
  const createWorker = async (input: WorkerInput) => {
    const row = await workerApi.create(input);
    setSnapshot(s => ({ ...s, workers: [row, ...s.workers] }));
  };
  const updateWorker = async (id: string, input: WorkerInput) => {
    const row = await workerApi.update(id, input);
    setSnapshot(s => ({ ...s, workers: s.workers.map(w => w.id === id ? row : w) }));
  };
  const deleteWorker = async (id: string) => {
    await workerApi.remove(id);
    setSnapshot(s => ({ ...s, workers: s.workers.filter(w => w.id !== id) }));
  };
  const createSchedule = async (input: ScheduleInput) => {
    const row = await scheduleApi.create(input);
    setSnapshot(s => ({ ...s, schedules: [row, ...s.schedules] }));
  };
  const updateSchedule = async (id: string, input: ScheduleInput) => {
    const row = await scheduleApi.update(id, input);
    setSnapshot(s => ({ ...s, schedules: s.schedules.map(w => w.id === id ? row : w) }));
  };
  const deleteSchedule = async (id: string) => {
    await scheduleApi.remove(id);
    setSnapshot(s => ({ ...s, schedules: s.schedules.filter(w => w.id !== id) }));
  };
  const createExpense = async (input: ExpenseInput) => {
    const row = await expenseApi.create(input);
    setSnapshot(s => ({ ...s, expenses: [row, ...s.expenses] }));
  };
  const updateExpense = async (id: string, input: ExpenseInput) => {
    const row = await expenseApi.update(id, input);
    setSnapshot(s => ({ ...s, expenses: s.expenses.map(w => w.id === id ? row : w) }));
  };
  const deleteExpense = async (id: string) => {
    await expenseApi.remove(id);
    setSnapshot(s => ({ ...s, expenses: s.expenses.filter(w => w.id !== id) }));
  };
  return { workers, schedules, expenses: snapshot.expenses, reportProjects: snapshot.projects, loading, error, reload, createWorker, updateWorker, deleteWorker, createSchedule, updateSchedule, deleteSchedule, createExpense, updateExpense, deleteExpense };
}
const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | undefined>(undefined);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  return <WorkspaceContext.Provider value={useWorkspaceState()}>{children}</WorkspaceContext.Provider>;
}
export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("WorkspaceProvider is required");
  return context;
}
export function DataStatus({ loading, error, reload, label = "workspace" }: { loading: boolean; error: string; reload: () => void; label?: string }) {
  return <div className="rounded-xl border border-bf-line bg-bf-concrete-2 p-8 text-center">
    {loading ? <p role="status" className="text-sm text-bf-muted">Loading {label}...</p> : <>
      <p role="alert" className="text-sm text-bf-text">{error}</p>
      <button type="button" onClick={reload} className="mt-4 rounded-lg bg-bf-steel px-4 py-2 text-sm font-medium text-white">Retry</button>
    </>}
  </div>;
}
export function WorkspaceDataStatus() {
  const { loading, error, reload } = useWorkspace();
  return <DataStatus loading={loading} error={error} reload={reload} />;
}
