import axios from "axios";
import api from "./api";
import type { Project } from "../types/project";

export type ProjectInput = Omit<Project, "id">;
type ProjectDocument = ProjectInput & { _id: string };

function toProject(document: ProjectDocument): Project {
  return {
    id: document._id,
    name: document.name,
    location: document.location,
    progress: document.progress,
    budget: document.budget,
    timeline: document.timeline,
    status: document.status,
  };
}

export async function getProjects(signal?: AbortSignal): Promise<Project[]> {
  const response = await api.get<ProjectDocument[]>("/projects", { signal });
  return response.data.map(toProject);
}

export async function getProjectById(
  id: string,
  signal?: AbortSignal
): Promise<Project> {
  const response = await api.get<ProjectDocument>(
    `/projects/${encodeURIComponent(id)}`,
    { signal }
  );
  return toProject(response.data);
}

export async function addProject(projectData: ProjectInput): Promise<Project> {
  const response = await api.post<ProjectDocument>("/projects", projectData);
  return toProject(response.data);
}

export async function updateProject(
  id: string,
  updatedData: ProjectInput
): Promise<Project> {
  const response = await api.patch<ProjectDocument>(
    `/projects/${encodeURIComponent(id)}`,
    updatedData
  );
  return toProject(response.data);
}

export async function deleteProject(id: string): Promise<void> {
  await api.delete(`/projects/${encodeURIComponent(id)}`);
}

export function projectErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      return "Your session has expired. Please sign in again.";
    }
    if (!error.response) {
      return "Unable to reach the backend. Check that the server is running and try again.";
    }
    const message = error.response.data?.message;
    if (typeof message === "string") return message;
  }
  return "The request failed. Please try again.";
}
