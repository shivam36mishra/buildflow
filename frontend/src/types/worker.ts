export type WorkerStatus = "Active" | "On Leave" | "Inactive";
export interface WorkerInput {
  name: string;
  role: string;
  phone: string;
  projectId: string;
  location: string;
  status: WorkerStatus;
  attendance: number;
}
export interface WorkerRecord extends WorkerInput { id: string }
export interface Worker extends WorkerRecord { project: string }
