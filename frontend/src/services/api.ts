import axios from "axios";

// Same-origin by default. Vite proxies /api in development, and the
// production Express server can serve the compiled frontend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout: 20000,
  allowAbsoluteUrls: false,
});
let sessionGeneration = 0;
const generations = new WeakMap<object, number>();
export function advanceSessionGeneration() { sessionGeneration++; }
export const SESSION_EXPIRED_EVENT = "buildflow-session-expired";
api.interceptors.request.use(config => {
  generations.set(config, sessionGeneration);
  if (!["get", "head", "options"].includes((config.method || "get").toLowerCase())) {
    config.headers.set("X-BuildFlow-Request", "1");
  }
  return config;
});
api.interceptors.response.use(response => response, error => {
  const config = error.config;
  if (config && generations.get(config) === sessionGeneration && error.response?.status === 401 &&
      !["/auth/login", "/auth/register", "/auth/me"].includes(config.url)) {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  return Promise.reject(error);
});
export default api;
