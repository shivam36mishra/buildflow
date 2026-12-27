import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { ProjectsProvider } from "../../context/ProjectsContext";
import { WorkspaceProvider } from "../../context/WorkspaceContext";
import { AccountProvider, useAccount } from "../../context/AccountContext";
import { requestErrorMessage } from "../../services/workspaceService";
import { useLocation } from "react-router-dom";

export interface DashboardLayoutProps {
  children: ReactNode;
  activeNavId?: string;
  onNavigate?: (id: string) => void;
}
export function DashboardLayout(props: DashboardLayoutProps) {
  return <AccountProvider><ProjectsProvider><WorkspaceProvider><DashboardShell {...props} /></WorkspaceProvider></ProjectsProvider></AccountProvider>;
}
function DashboardShell({ children, activeNavId, onNavigate }: DashboardLayoutProps) {
  const location = useLocation();
  useEffect(()=>{window.scrollTo({top:0,behavior:"instant"});setMobileNavOpen(false);},[location.pathname]);
  const [isMobileNavOpen, setMobileNavOpen] = useState(false);
  const { settings, save, loading } = useAccount();
  const [themePending, setThemePending] = useState(false);
  const [themeError, setThemeError] = useState("");
  const theme = settings?.theme ?? (document.documentElement.classList.contains("dark") ? "dark" : "light");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  const onThemeToggle = async () => {
    if (themePending || loading || !settings) return;
    setThemePending(true); setThemeError("");
    try { await save({ theme: theme === "light" ? "dark" : "light" }); }
    catch (cause) { setThemeError(requestErrorMessage(cause)); }
    finally { setThemePending(false); }
  };
  return (
    <div className="min-h-screen bg-bf-concrete md:flex">
      <Sidebar activeNavId={activeNavId} onNavigate={onNavigate} isMobileOpen={isMobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar onMobileMenuToggle={() => setMobileNavOpen(true)} theme={theme} onThemeToggle={onThemeToggle} themeDisabled={themePending || loading || !settings} />
        <main className="bf-dashboard-main flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {themeError && <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-300">{themeError}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
