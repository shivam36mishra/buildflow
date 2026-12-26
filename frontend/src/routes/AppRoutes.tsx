
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import type { ReactNode } from "react";
import { useState } from "react";
import ProfilePage from "../components/dashboard/ProfilePage";  //for profile section  

import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import DashboardHome from "../components/dashboard/DashboardHome";
import ProjectsPage from "../components/dashboard/ProjectsPage";
import ProjectDetailsPage from "../components/dashboard/ProjectDetailsPage";
import WorkersPage from "../components/dashboard/WorkersPage";
import WorkerDetailsPage from "../components/dashboard/WorkerDetailsPage";
import SchedulePage from "../components/dashboard/SchedulePage";
import BudgetPage from "../components/dashboard/BudgetPage";
import ReportsPage from "../components/dashboard/ReportsPage";
import SettingsPage from "../components/dashboard/SettingsPage";

import LoginPage from "../components/auth/LoginPage";
import LandingPage from "../pages/LandingPage";
import { useAuth } from "../context/AuthContext";

// Settings Route
function SettingsPageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="settings"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <SettingsPage />
    </DashboardLayout>
  );
}

// Reports Route
function ReportsPageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="reports"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <ReportsPage />
    </DashboardLayout>
  );
}

// Budget Route
function BudgetRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="budget"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <BudgetPage />
    </DashboardLayout>
  );
}

// Schedule Route
function SchedulePageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="schedule"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <SchedulePage />
    </DashboardLayout>
  );
}

// Workers Route
function WorkersPageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="workers"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <WorkersPage />
    </DashboardLayout>
  );
}

// Worker Details Route
function WorkerDetailsPageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="workers"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <WorkerDetailsPage />
    </DashboardLayout>
  );
}

// Dashboard Route
function DashboardPage() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="dashboard"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <DashboardHome />
    </DashboardLayout>
  );
}

// Projects Route
function ProjectsPageRoute() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="projects"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <ProjectsPage />
    </DashboardLayout>
  );
}

// Protected Route
function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Public Route
function PublicRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// Login Route
function LoginPageRoute() {
  const navigate = useNavigate();

  return (
    <PublicRoute>
      <LoginPage
        onLogin={() => navigate("/dashboard", { replace: true })}
      />
    </PublicRoute>
  );
}



function ProfilePageRoute() {             /// profile vale section ka ha ye
  const navigate = useNavigate();

  return (
    <DashboardLayout
      activeNavId="dashboard"
      onNavigate={(id) => navigate(`/${id}`)}
    >
      <ProfilePage />
    </DashboardLayout>
  );
}

// Logout Route
function LogoutRoute() {
  const { logout, authError, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  // A GET navigation from an external site must never silently log a user out.
  const signOut = async () => {
    setBusy(true);
    if (await logout()) navigate("/login", { replace: true });
    else setBusy(false);
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-bf-concrete p-4">
      <div className="w-full max-w-md rounded-xl border border-bf-line bg-bf-concrete-2 p-6 text-bf-text">
        <h1 className="font-display text-2xl font-semibold">Sign out of BuildFlow?</h1>
        <p className="mt-2 text-sm text-bf-muted">Your saved project data will stay in MongoDB.</p>
        {authError && <p role="alert" className="mt-3 text-sm text-bf-danger">{authError}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" disabled={busy} onClick={() => navigate("/dashboard")} className="rounded-lg border border-bf-line px-4 py-2 text-sm">Cancel</button>
          <button type="button" disabled={busy} onClick={signOut} className="rounded-lg bg-bf-steel px-4 py-2 text-sm font-medium text-white">{busy ? "Signing out..." : "Sign out"}</button>
        </div>
      </div>
    </div>
  );
}

// Main App Routes
export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        {/* Projects */}
        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <ProjectsPageRoute />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects/:id"
          element={
            <ProtectedRoute>
              <DashboardLayout
                activeNavId="projects"
              >
                <ProjectDetailsPage />
              </DashboardLayout>
            </ProtectedRoute>
          }
        />

        {/* Workers */}
        <Route
          path="/workers"
          element={
            <ProtectedRoute>
              <WorkersPageRoute />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workers/:id"
          element={
            <ProtectedRoute>
              <WorkerDetailsPageRoute />
            </ProtectedRoute>
          }
        />

        {/* Schedule */}
        <Route
          path="/schedule"
          element={
            <ProtectedRoute>
              <SchedulePageRoute />
            </ProtectedRoute>
          }
        />

        {/* Budget */}
        <Route
          path="/budget"
          element={
            <ProtectedRoute>
              <BudgetRoute />
            </ProtectedRoute>
          }
        />

        {/* Reports */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <ReportsPageRoute />
            </ProtectedRoute>
          }
        />

        {/* Settings */}
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPageRoute />
            </ProtectedRoute>
          }
        />

        {/* Login */}
        <Route
          path="/login"
          element={<LoginPageRoute />}
        />

        {/* Logout */}
        <Route
          path="/logout"
          element={<LogoutRoute />}
        />

        <Route        // for profile section
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePageRoute />
            </ProtectedRoute>
         }
        />

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
