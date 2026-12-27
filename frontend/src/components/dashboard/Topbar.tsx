
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  LuBell,
  LuRefreshCw,
  LuChevronDown,
  LuLogOut,
  LuMenu,
  LuMoon,
  LuSearch,
  LuSettings,
  LuSun,
  LuUser,
} from "react-icons/lu";

import type { IconType } from "react-icons";

import { useClickOutside } from "../../hooks/useClickOutside";
import { useProjects } from "../../context/ProjectsContext";
import { useAccount } from "../../context/AccountContext";
import { useAuth } from "../../context/AuthContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { portfolioBudget } from "../../utils/budget";
import { projectFinancials, sumAmounts } from "../../utils/expenses";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TopbarProps {
  onMobileMenuToggle: () => void;
  theme: "light" | "dark";
  onThemeToggle: () => void;
  themeDisabled?: boolean;
  onSearch?: (query: string) => void;
}

// ---------------------------------------------------------------------------
// Topbar
// ---------------------------------------------------------------------------

export function Topbar({
  onMobileMenuToggle,
  theme,
  onThemeToggle,
  themeDisabled = false,
  onSearch,
}: TopbarProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileDetailsOpen, setProfileDetailsOpen] = useState(false);

  const { settings: profileSettings, reload: reloadAccount } = useAccount();
  const { user } = useAuth();
  const displayName = profileSettings?.fullName || user?.name || "Account";
  const displayRole = profileSettings?.role || user?.role || "Member";
  const { schedules, expenses, loading: workspaceLoading, error: workspaceError, reload: reloadWorkspace } = useWorkspace();
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  useClickOutside(alertRef, () => setAlertsOpen(false), alertsOpen);
  const profileRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // -------------------------------------------------------------------------
  // Global Search
  // -------------------------------------------------------------------------

  const [searchTerm, setSearchTerm] = useState("");

  const { projects, loading: projectsLoading, error: projectsError, reload: reloadProjects } = useProjects();

  const alerts: { text: string; path: string }[] = [];
  if (profileSettings && !projectsLoading && !projectsError && !workspaceLoading && !workspaceError) {
    const risk = projects.filter(p => p.status === "At Risk").length;
    const pending = expenses.filter(e => e.status === "Pending").length;
    const delayed = schedules.filter(s => s.status === "Delayed").length;
    const now = new Date();
    const end = new Date(now); end.setDate(now.getDate() + 7); end.setHours(23, 59, 59, 999);
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const upcoming = schedules.filter(s => s.status !== "Completed" && new Date(s.date + "T00:00:00") >= today && new Date(s.date + "T00:00:00") <= end).length;
    const {total: budget, invalid} = portfolioBudget(projects);
    if (profileSettings.projectUpdates && risk) alerts.push({ text: risk + " at-risk project(s)", path: "/projects" });
    if (profileSettings.budgetAlerts && pending) alerts.push({ text: pending + " pending expense(s)", path: "/budget" });
    if (profileSettings.budgetAlerts && invalid === 0 && budget > 0 && sumAmounts(expenses) > budget) alerts.push({ text: "Total committed expenses exceed the budget", path: "/budget" });
    if (profileSettings.budgetAlerts) {
      const finances = projectFinancials(projects, expenses);
      for (const project of projects) {
        const financial = finances.get(project.id);
        if (financial && financial.remaining !== null && financial.remaining < 0)
          alerts.push({ text: project.name + " exceeds its budget", path: `/budget?project=${project.id}` });
      }
    }
    if (profileSettings.scheduleAlerts && delayed) alerts.push({ text: delayed + " delayed task(s)", path: "/schedule" });
    if (profileSettings.scheduleAlerts && upcoming) alerts.push({ text: upcoming + " task(s) due in the next 7 days", path: "/schedule" });
  }
  const notificationCount = alerts.length;

  const searchResults = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    if (!search) {
      return [];
    }

    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(search) ||
        project.location.toLowerCase().includes(search)
    );
  }, [projects, searchTerm]);

  const handleSearchChange = (query: string) => {
    setSearchTerm(query);
    onSearch?.(query);
  };

  const handleSearchResult = (projectId: string) => {
    const project = projects.find((item) => item.id === projectId);

    if (!project) {
      return;
    }

    navigate("/projects", {
      state: {
        searchTerm: project.name,
      },
    });

    setSearchTerm("");
  };

  // -------------------------------------------------------------------------
  // Profile Dropdown
  // -------------------------------------------------------------------------

  useClickOutside(
    profileRef,
    () => setProfileOpen(false),
    profileOpen
  );

  // Generate initials from user's name
  const initials = displayName
    .split(" ")
    .map((part: string) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // -------------------------------------------------------------------------
  // Return UI
  // -------------------------------------------------------------------------

  return (
    <header className="bf-topbar sticky top-0 z-30 flex h-[70px] items-center gap-3 border-b border-bf-line bg-bf-concrete-2 px-4 backdrop-blur  sm:px-6">

      {/* Mobile Menu Button */}

      <button
        type="button"
        onClick={onMobileMenuToggle}
        aria-label="Open menu"
        className="rounded-md p-2 text-bf-muted transition-colors hover:bg-bf-line/60 hover:text-bf-text md:hidden"
      >
        <LuMenu size={20} />
      </button>

      {/* Search */}

      <div className="relative min-w-0 max-w-md flex-1">
        <LuSearch
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-bf-muted"
        />

        <input
          type="text"
          placeholder="Search projects..."
          value={searchTerm}
          onChange={(e) => handleSearchChange(e.target.value)}
          aria-label="Search"
          className="w-full rounded-lg border border-bf-line bg-bf-concrete py-2.5 pl-10 pr-3 text-[13.5px] text-bf-text placeholder:text-bf-muted transition-shadow duration-150 focus:border-bf-steel focus:outline-none focus:ring-2 focus:ring-bf-steel/25 dark:bg-bf-concrete-2"
        />

        {/* Search Results */}

        {searchTerm.trim() && (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-bf-line bg-bf-concrete-2 shadow-xl">
            {projectsLoading ? (
              <div className="px-4 py-4 text-sm text-bf-muted">Loading projects...</div>
            ) : projectsError ? (
              <div className="px-4 py-4 text-sm text-bf-muted">{projectsError}</div>
            ) : searchResults.length > 0 ? (
              <div className="py-1">
                {searchResults.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => handleSearchResult(project.id)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-white/[0.04]"
                  >
                    <div>
                      <p className="text-sm font-medium text-bf-text">
                        {project.name}
                      </p>

                      <p className="mt-0.5 text-xs text-bf-muted">
                        {project.location}
                      </p>
                    </div>

                    <span className="text-xs text-bf-steel">
                      View →
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="px-4 py-4 text-sm text-bf-muted">
                No projects found.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Side Controls */}

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">

        <button type="button" aria-label="Refresh workspace" title="Refresh workspace" disabled={projectsLoading || workspaceLoading} onClick={()=>{reloadProjects();reloadWorkspace();reloadAccount();}} className="hidden md:inline-flex items-center justify-center rounded-lg p-2 text-bf-muted hover:bg-bf-concrete hover:text-bf-steel disabled:opacity-40"><LuRefreshCw size={17}/></button>
        {/* Theme Toggle */}

        <button
          type="button"
          onClick={onThemeToggle} disabled={themeDisabled}
          aria-label="Toggle theme"
          aria-pressed={theme === "dark"}
          className="relative flex h-9 w-9 items-center justify-center rounded-md text-bf-muted transition-colors duration-150 hover:bg-bf-line/60 hover:text-bf-text"
        >
          <LuSun
            size={18}
            className={`absolute transition-all duration-300 ease-swift ${
              theme === "dark"
                ? "rotate-90 scale-0 opacity-0"
                : "rotate-0 scale-100 opacity-100"
            }`}
          />

          <LuMoon
            size={18}
            className={`absolute transition-all duration-300 ease-swift ${
              theme === "dark"
                ? "rotate-0 scale-100 opacity-100"
                : "-rotate-90 scale-0 opacity-0"
            }`}
          />
        </button>

        {/* Notifications */}

        <div ref={alertRef} className="relative">
          <button type="button" onClick={() => setAlertsOpen(v => !v)} aria-expanded={alertsOpen} aria-label={`Notifications, ${notificationCount} active alerts`} className="relative flex h-9 w-9 items-center justify-center rounded-md text-bf-muted hover:bg-bf-line/60 hover:text-bf-text">
            <LuBell size={18} />
            {notificationCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-bf-danger" />}
          </button>
          {alertsOpen && <div className="bf-alert-menu absolute right-0 mt-2 w-64 rounded-xl border border-bf-line bg-bf-concrete-2 p-4 shadow-popover">
            <p className="mb-3 text-sm font-semibold text-bf-text">Workspace alerts</p>
            {workspaceLoading || projectsLoading ? <p className="text-xs text-bf-muted">Loading alerts...</p> : workspaceError || projectsError || !profileSettings ? <p className="text-xs text-bf-muted">Alerts are unavailable.</p> : alerts.length ? alerts.map(alert => <button type="button" key={alert.path + ":" + alert.text} onClick={() => { setAlertsOpen(false); navigate(alert.path); }} className="block w-full rounded-lg p-2 text-left text-xs text-bf-text hover:bg-bf-line/40">{alert.text}</button>) : <p className="text-xs text-bf-muted">No active alerts.</p>}
            <button type="button" onClick={() => { setAlertsOpen(false); navigate("/settings"); }} className="mt-3 text-xs font-medium text-bf-steel">Notification preferences</button>
          </div>}
        </div>

        {/* Divider */}

        <div className="mx-1 hidden h-6 w-px bg-bf-line sm:block" />

        {/* Profile */}

        <div ref={profileRef} className="relative">

          <button
            type="button"
            onClick={() => setProfileOpen((value) => !value)}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors duration-150 hover:bg-bf-line/60"
          >
            {/* Avatar */}

            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bf-steel font-data text-[11px] font-medium text-white">
              {initials}
            </span>

            {/* User Details */}

            <span className="hidden text-left leading-tight sm:block">
              <span className="block text-[13px] font-medium text-bf-text">
                {displayName}
              </span>

              <span className="block text-[11px] text-bf-muted">
                {displayRole}
              </span>
            </span>

            {/* Chevron */}

            <LuChevronDown
              size={14}
              className={`hidden shrink-0 text-bf-muted transition-transform duration-200 sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Profile Dropdown */}

          <div
            role="menu"
            aria-hidden={!profileOpen}
            className={`absolute right-0 mt-2 w-52 origin-top-right rounded-xl border border-bf-line bg-white p-1.5 shadow-popover transition-all duration-150 ease-swift dark:bg-bf-concrete-2 ${
              profileOpen
                ? "translate-y-0 scale-100 opacity-100"
                : "pointer-events-none -translate-y-1 scale-95 opacity-0"
            }`}
          >
            {/* My Profile */}

            <MenuLink
              icon={LuUser}
              label="My Profile"
              onClick={() => {
                setProfileOpen(false);
                navigate("/profile");
             }}
            />

            {/* Account Settings */}

            <MenuLink
              icon={LuSettings}
              label="Account Settings"
              onClick={() => {
                setProfileOpen(false);
                navigate("/settings");
              }}
            />

            <div className="my-1 h-px bg-bf-line" />

            {/* Logout */}

            <MenuLink
              icon={LuLogOut}
              label="Logout"
              isDestructive
              onClick={() => {
                setProfileOpen(false);
                navigate("/logout");
              }}
            />
          </div>

          {/* My Profile Modal */}

          {profileDetailsOpen && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
              onClick={() => setProfileDetailsOpen(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-modal-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-xl border border-bf-line bg-white p-6 shadow-xl dark:bg-bf-concrete-2"
              >
                {/* Modal Header */}

                <div className="flex items-center justify-between">
                  <h2
                    id="profile-modal-title"
                    className="text-lg font-semibold text-bf-text"
                  >
                    My Profile
                  </h2>

                  <button
                    type="button"
                    onClick={() => setProfileDetailsOpen(false)}
                    aria-label="Close profile"
                    className="rounded-md px-2 py-1 text-bf-muted hover:bg-bf-line"
                  >
                    ✕
                  </button>
                </div>

                {/* Profile Information */}

                <div className="mt-6 flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-bf-steel text-lg font-semibold text-white">
                    {initials}
                  </div>

                  <div>
                    <p className="font-semibold text-bf-text">
                      {displayName}
                    </p>

                    <p className="text-sm text-bf-muted">
                      {displayRole}
                    </p>
                  </div>
                </div>

                {/* User Details */}

                <div className="mt-6 space-y-4">

                  <div>
                    <p className="text-xs text-bf-muted">
                      Full Name
                    </p>

                    <p className="mt-1 text-sm text-bf-text">
                      {displayName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-bf-muted">
                      Email
                    </p>

                    <p className="mt-1 text-sm text-bf-text">
                      {profileSettings?.email || user?.email || "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-bf-muted">
                      Role
                    </p>

                    <p className="mt-1 text-sm text-bf-text">
                      {displayRole}
                    </p>
                  </div>

                </div>

                {/* Edit Profile Button */}

                <button
                  type="button"
                  onClick={() => {
                    setProfileDetailsOpen(false);
                    navigate("/settings");
                  }}
                  className="mt-6 w-full rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white hover:bg-bf-steel-light"
                >
                  Edit Profile
                </button>

              </div>
            </div>
          )}

        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Menu Link Component
// ---------------------------------------------------------------------------

function MenuLink({
  icon: Icon,
  label,
  isDestructive = false,
  onClick,
}: {
  icon: IconType;
  label: string;
  isDestructive?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors duration-150 ${
        isDestructive
          ? "text-bf-danger hover:bg-bf-danger/10"
          : "text-bf-text hover:bg-bf-concrete"
      }`}
    >
      <Icon size={15} />
      <span>{label}</span>
    </button>
  );
}
