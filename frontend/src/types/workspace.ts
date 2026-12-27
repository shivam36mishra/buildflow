import type { Project } from "./project";
import type { WorkerRecord } from "./worker";
export type ScheduleStatus = "Completed" | "In Progress" | "Delayed";
export interface ScheduleInput {
  projectId: string;
  workerId: string;
  task: string;
  date: string;
  time: string;
  status: ScheduleStatus;
}
export interface ScheduleRecord extends ScheduleInput { id: string }
export interface ScheduleItem extends ScheduleRecord { project: string; worker: string }
export type ExpenseStatus = "Paid" | "Pending";
export type ExpenseCategory = "Materials" | "Labour" | "Equipment" | "Transportation" | "Other";
export interface ExpenseInput {
  projectId: string;
  date: string;
  description: string;
  category: ExpenseCategory;
  amount: number;
  status: ExpenseStatus;
}
// Null only for historical expenses that have not been allocated yet.
export interface Expense extends Omit<ExpenseInput, "projectId"> { id: string; projectId: string | null }
export interface WorkspaceSnapshot {
  projects: Project[];
  workers: WorkerRecord[];
  schedules: ScheduleRecord[];
  expenses: Expense[];
}
export interface Settings {
  fullName: string;
  email: string;
  role: string;
  theme: "light" | "dark";
  projectUpdates: boolean;
  budgetAlerts: boolean;
  scheduleAlerts: boolean;
  emailReports: boolean;
  createdAt?: string;
  emailVerified?: boolean;
}
