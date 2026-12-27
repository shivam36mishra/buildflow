import { BrowserRouter, Navigate, Route, Routes, Outlet, useNavigate, useLocation } from "react-router-dom";
import { lazy, Suspense, useState, type ReactNode } from "react";
import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import { useAuth } from "../context/AuthContext";
const LandingPage = lazy(() => import("../pages/LandingPage"));
const LoginPage = lazy(() => import("../components/auth/LoginPage"));
const AccountActionPage = lazy(() => import("../components/auth/AccountActionPage"));
const DashboardHome = lazy(() => import("../components/dashboard/DashboardHome"));
const ProjectsPage = lazy(() => import("../components/dashboard/ProjectsPage"));
const ProjectDetailsPage = lazy(() => import("../components/dashboard/ProjectDetailsPage"));
const WorkersPage = lazy(() => import("../components/dashboard/WorkersPage"));
const WorkerDetailsPage = lazy(() => import("../components/dashboard/WorkerDetailsPage"));
const SchedulePage = lazy(() => import("../components/dashboard/SchedulePage"));
const BudgetPage = lazy(() => import("../components/dashboard/BudgetPage"));
const ReportsPage = lazy(() => import("../components/dashboard/ReportsPage"));
const SettingsPage = lazy(() => import("../components/dashboard/SettingsPage"));
const ProfilePage = lazy(() => import("../components/dashboard/ProfilePage"));
function LoadingPage(){return <div role="status" className="rounded-xl border border-bf-line bg-bf-concrete-2 p-8 text-center text-sm text-bf-muted">Loading BuildFlow...</div>;}
function PublicRoute({children}:{children: ReactNode}) {
  return useAuth().isAuthenticated ? <Navigate to="/dashboard" replace/> : <>{children}</>;
}
function LoginPageRoute(){
  const navigate=useNavigate();
  return <PublicRoute><LoginPage onLogin={()=>navigate("/dashboard",{replace:true})}/></PublicRoute>;
}
function ProtectedWorkspace(){
  const {isAuthenticated,user}=useAuth();
  const {pathname}=useLocation();
  if(!isAuthenticated)return <Navigate to="/login" replace/>;
  return <DashboardLayout key={user?.id} activeNavId={pathname.split("/")[1]==="profile"?"dashboard":pathname.split("/")[1]}><Suspense fallback={<LoadingPage/>}><Outlet/></Suspense></DashboardLayout>;
}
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


export default function AppRoutes(){
  return <BrowserRouter><Suspense fallback={<LoadingPage/>}><Routes>
    <Route path="/" element={<PublicRoute><LandingPage/></PublicRoute>}/>
    <Route path="/login" element={<LoginPageRoute/>}/>
    <Route path="/forgot-password" element={<AccountActionPage key="forgot" mode="forgot"/>}/>
    <Route path="/reset-password" element={<AccountActionPage key="reset" mode="reset"/>}/>
    <Route path="/verify-email" element={<AccountActionPage key="verify" mode="verify"/>}/>
    <Route path="/logout" element={<LogoutRoute/>}/>
    <Route element={<ProtectedWorkspace/>}>
      <Route path="/dashboard" element={<DashboardHome/>}/>
      <Route path="/projects" element={<ProjectsPage/>}/>
      <Route path="/projects/:id" element={<ProjectDetailsPage/>}/>
      <Route path="/workers" element={<WorkersPage/>}/>
      <Route path="/workers/:id" element={<WorkerDetailsPage/>}/>
      <Route path="/schedule" element={<SchedulePage/>}/>
      <Route path="/budget" element={<BudgetPage/>}/>
      <Route path="/reports" element={<ReportsPage/>}/>
      <Route path="/settings" element={<SettingsPage/>}/>
      <Route path="/profile" element={<ProfilePage/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
  </Routes></Suspense></BrowserRouter>;
}
