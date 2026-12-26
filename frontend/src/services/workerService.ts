import { workerApi } from "./workspaceService";
export const getWorkers = workerApi.list;
export const getWorkerById = workerApi.get;
export const addWorker = workerApi.create;
export const updateWorker = workerApi.update;
export const deleteWorker = workerApi.remove;
