export type ProjectStatus = "On Track" | "At Risk" | "Completed";

export interface Project {
  id: string;
  name: string;
  location: string;
  progress: number;
  budget: string;
  timeline: string;
  status: ProjectStatus;
}