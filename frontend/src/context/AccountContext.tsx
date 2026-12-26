import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getSettings, saveSettings, requestErrorMessage } from "../services/workspaceService";
import type { Settings } from "../types/workspace";
import { DataStatus } from "./WorkspaceContext";
function useAccountState() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getSettings(controller.signal)
      .then(data => { if (!controller.signal.aborted) setSettings(data); })
      .catch(cause => { if (!controller.signal.aborted) setError(requestErrorMessage(cause)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [request]);
  const reload = () => { setLoading(true); setError(""); setRequest(n => n + 1); };
  const save = async (input: Parameters<typeof saveSettings>[0]) => {
    const updated = await saveSettings(input);
    setSettings(updated);
    return updated;
  };
  return { settings, loading, error, reload, save };
}
const AccountContext = createContext<ReturnType<typeof useAccountState> | undefined>(undefined);
export function AccountProvider({ children }: { children: ReactNode }) {
  return <AccountContext.Provider value={useAccountState()}>{children}</AccountContext.Provider>;
}
export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error("AccountProvider is required");
  return context;
}
export function AccountDataStatus() {
  const { loading, error, reload } = useAccount();
  return <DataStatus loading={loading} error={error} reload={reload} label="account settings" />;
}
