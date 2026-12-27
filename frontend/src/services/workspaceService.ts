import api from "./api";
import type { Expense, ExpenseInput, ScheduleRecord, Settings, WorkspaceSnapshot } from "../types/workspace";
import type { WorkerRecord } from "../types/worker";
export { projectErrorMessage as requestErrorMessage } from "./projectService";
export function recordApi<T extends { id: string }, Input = Omit<T, "id">>(path: string) {
  return {
    list: async (signal?: AbortSignal) => (await api.get<T[]>(path, { signal })).data,
    get: async (id: string, signal?: AbortSignal) => (await api.get<T>(path + "/" + encodeURIComponent(id), { signal })).data,
    create: async (input: Input) => (await api.post<T>(path, input)).data,
    update: async (id: string, input: Input) => (await api.patch<T>(path + "/" + encodeURIComponent(id), input)).data,
    remove: async (id: string) => { await api.delete(path + "/" + encodeURIComponent(id)); },
  };
}
export const workerApi = recordApi<WorkerRecord>("/workers");
export const scheduleApi = recordApi<ScheduleRecord>("/schedules");
export const expenseApi = recordApi<Expense, ExpenseInput>("/expenses");
export const getWorkspace = async (signal?: AbortSignal) => (await api.get<WorkspaceSnapshot>("/reports?scope=workspace", { signal })).data;
export const getSettings = async (signal?: AbortSignal) => (await api.get<Settings>("/settings", { signal })).data;
export const saveSettings = async (input: Partial<Omit<Settings, "createdAt">> & { currentPassword?: string }) =>
  (await api.patch<Settings>("/settings", input)).data;
export const changePassword = async (currentPassword: string, newPassword: string) => {
  await api.post("/settings/password", { currentPassword, newPassword });
};
