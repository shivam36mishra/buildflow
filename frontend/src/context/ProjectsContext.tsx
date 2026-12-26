import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Project } from "../types/project";
import {
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  projectErrorMessage,
  type ProjectInput,
} from "../services/projectService";

interface ProjectsContextValue {
  projects: Project[];
  loading: boolean;
  error: string;
  reload: () => void;
  create: (input: ProjectInput) => Promise<void>;
  update: (id: string, input: ProjectInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const ProjectsContext = createContext<ProjectsContextValue | undefined>(undefined);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    getProjects(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProjects(data);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(projectErrorMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [request]);

  const reload = () => {
    setError("");
    setLoading(true);
    setProjects([]);
    setRequest((value) => value + 1);
  };

  const create = async (input: ProjectInput) => {
    const project = await addProject(input);
    setProjects((current) => [project, ...current]);
  };

  const update = async (id: string, input: ProjectInput) => {
    const project = await updateProject(id, input);
    setProjects((current) => current.map((item) => item.id === id ? project : item));
  };

  const remove = async (id: string) => {
    await deleteProject(id);
    setProjects((current) => current.filter((item) => item.id !== id));
  };

  return (
    <ProjectsContext.Provider value={{ projects, loading, error, reload, create, update, remove }}>
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectsContext);
  if (!context) throw new Error("useProjects must be used inside ProjectsProvider");
  return context;
}

// Shared loading/error state. Never present a failed request as an empty list.
export function ProjectDataStatus() {
  const { loading, error, reload } = useProjects();
  return (
    <div className="rounded-xl border border-bf-line bg-bf-concrete-2 p-8 text-center">
      {loading ? (
        <p role="status" className="text-sm text-bf-muted">Loading projects...</p>
      ) : (
        <>
          <p role="alert" className="text-sm text-bf-text">{error}</p>
          <button type="button" onClick={reload} className="mt-4 rounded-lg bg-bf-steel px-4 py-2 text-sm font-medium text-white">
            Retry
          </button>
        </>
      )}
    </div>
  );
}
