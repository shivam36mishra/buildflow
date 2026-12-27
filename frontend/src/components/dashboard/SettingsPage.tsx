
import api from "../../services/api";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  LuBell,
  LuUser,
  LuShieldCheck,
  LuPalette,
  LuSave,
  LuX,
  LuArrowRight,
  LuPencil,
  LuMail,
  LuBuilding2,
} from "react-icons/lu";

import type { Settings } from "../../types/workspace";
import { useAccount, AccountDataStatus } from "../../context/AccountContext";
import { useAuth } from "../../context/AuthContext";
import { changePassword, requestErrorMessage } from "../../services/workspaceService";

export default function SettingsPage() {
  const { settings, loading, error } = useAccount();
  if (loading || error || !settings) return <AccountDataStatus />;
  return <SettingsEditor initial={settings} />;
}

function SettingsEditor({ initial }: { initial: Settings }) {
  const navigate = useNavigate();
  const { save, settings: persisted } = useAccount();
  const { endSession } = useAuth();
  const [settings, setSettings] = useState<Settings>(initial);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [mailStatus,setMailStatus] = useState("");
  const [mailBusy,setMailBusy] = useState(false);
  const [mailError,setMailError] = useState(false);
  const resendVerification = async () => {
    if(mailBusy)return;setMailBusy(true);setMailStatus("");setMailError(false);
    try{const result=await api.post("/auth/verification/resend",{});setMailStatus(result.data.message);}
    catch(cause){setMailError(true);setMailStatus(requestErrorMessage(cause));}
    finally{setMailBusy(false);}
  };
  const [passwordForEmail, setPasswordForEmail] = useState("");
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordError, setPasswordError] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const emailChanged = settings.email.trim().toLowerCase() !== persisted?.email;
  const [saved, setSaved] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const updateSetting = <K extends keyof Settings>(
    key: K,
    value: Settings[K]
  ) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setSaved(false);
  };

  const handleSave = async () => {
    if (busy) return;
    setBusy(true); setSaveError(""); setSaved(false);
    try {
      const { fullName, email, role, projectUpdates, budgetAlerts, scheduleAlerts, emailReports } = settings;
      const updated = await save({ fullName, email, role, projectUpdates, budgetAlerts, scheduleAlerts, emailReports, ...(emailChanged ? { currentPassword: passwordForEmail } : {}) });
      setSettings(updated); setPasswordForEmail(""); setSaved(true); setMailStatus("");
    } catch (cause) { setSaveError(requestErrorMessage(cause)); }
    finally { setBusy(false); }
  };
  const closePassword = () => {
    if (passwordBusy) return;
    setShowPasswordModal(false); setPasswords({ current: "", next: "", confirm: "" }); setPasswordError("");
  };
  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passwordBusy) return;
    if ([...passwords.next].length < 8 || new TextEncoder().encode(passwords.next).length > 72) { setPasswordError("Use at least 8 characters, up to 72 UTF-8 bytes."); return; }
    if (passwords.next !== passwords.confirm) { setPasswordError("New passwords do not match."); return; }
    setPasswordBusy(true); setPasswordError("");
    try {
      await changePassword(passwords.current, passwords.next);
      endSession();
      navigate("/login", { replace: true });
    } catch (cause) { setPasswordError(requestErrorMessage(cause)); setPasswordBusy(false); }
  };

  const initials = settings.fullName
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="bf-page-content mx-auto w-full max-w-[1400px]">

      {/* Page Header */}

      <div className="bf-module-header mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-data text-xs uppercase tracking-[0.18em] text-bf-steel">
            System Control
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-bf-text">
            Settings
          </h1>

          <p className="mt-2 text-sm text-bf-muted">
            Manage your BuildFlow account and notification preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave} disabled={busy || (emailChanged && !passwordForEmail)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-bf-steel-light"
        >
          <LuSave size={16} />
          {busy ? "Saving..." : saved ? "Saved Successfully" : "Save Changes"}
        </button>
      </div>

      {saveError && <p role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-300">{saveError}</p>}
      <div className="space-y-6">

        {/* My Profile */}

        <section className="overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2">

          <div className="border-b border-bf-line px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bf-steel/15 text-bf-steel">
                <LuUser size={22} />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-bf-text">
                  My Profile
                </h2>

                <p className="text-sm text-bf-muted">
                  View and manage your BuildFlow profile.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">

            <div className="flex items-center gap-4">

              {/* Avatar */}

              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-bf-steel text-xl font-bold text-white shadow-md">
                {initials || "U"}
              </div>

              {/* Profile Details */}

              <div className="min-w-0">
                <h3 className="text-lg font-bold text-bf-text">
                  {settings.fullName}
                </h3>

                <p className="mt-1 flex items-center gap-2 text-sm text-bf-muted">
                  <LuMail size={14} />
                  <span className="break-all">{settings.email}</span>
                </p>

                <p className="mt-1 flex items-center gap-2 text-sm text-bf-muted">
                  <LuBuilding2 size={14} />
                  {settings.role}
                </p>

                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active Account
                </span>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={`rounded-md px-2.5 py-1 text-xs font-medium ${persisted?.emailVerified ? "bg-bf-steel/10 text-bf-steel" : "bg-bf-line text-bf-muted"}`}>{persisted?.emailVerified ? "Email verified" : "Email not verified"}</span>
                  {!persisted?.emailVerified && <button type="button" disabled={mailBusy} onClick={resendVerification} className="text-xs font-semibold text-bf-steel hover:underline">{mailBusy?"Sending…":"Send verification email"}</button>}
                </div>
                {mailStatus && <p className={`mt-2 text-xs ${mailError?"text-bf-danger":"text-bf-muted"}`} role={mailError?"alert":"status"}>{mailStatus}</p>}
              </div>
            </div>

            {/* Profile Actions */}

            <div className="flex flex-wrap gap-3">

              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
              >
                View My Profile
                <LuArrowRight size={16} />
              </button>

              <button
                type="button"
                onClick={() => {
                  document.getElementById("account-section")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-bf-line px-4 py-2.5 text-sm font-medium text-bf-text transition hover:bg-bf-line/40"
              >
                <LuPencil size={15} />
                Edit Details
              </button>

            </div>
          </div>
        </section>

        {/* Account */}

        <section
          id="account-section"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2"
        >
          <div className="flex items-center gap-4 border-b border-bf-line px-6 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bf-steel/15 text-bf-steel">
              <LuUser size={22} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-bf-text">
                Account
              </h2>

              <p className="text-sm text-bf-muted">
                Manage your personal account information.
              </p>
            </div>
          </div>

          <div className="grid gap-6 p-6 md:grid-cols-2">

            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-medium text-bf-text"
              >
                Full Name
              </label>

              <input
                id="fullName"
                type="text"
                value={settings.fullName}
                onChange={(e) =>
                  updateSetting("fullName", e.target.value)
                }
                className="w-full rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm text-bf-text outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-bf-text"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={settings.email}
                onChange={(e) =>
                  updateSetting("email", e.target.value)
                }
                className="w-full rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm text-bf-text outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20"
              />
            </div>

            <div>
              <label
                htmlFor="role"
                className="mb-2 block text-sm font-medium text-bf-text"
              >
                Designation (display only)
              </label>

              <select
                id="role"
                value={settings.role}
                onChange={(e) =>
                  updateSetting("role", e.target.value)
                }
                className="w-full rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm text-bf-text outline-none transition focus:border-bf-steel focus:ring-2 focus:ring-bf-steel/20"
              >
                {!["Site Manager", "Project Manager", "Administrator"].includes(settings.role) && <option value={settings.role}>{settings.role}</option>}
                <option value="Site Manager">Site Manager</option>
                <option value="Project Manager">Project Manager</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>

            {emailChanged && <div>
              <label htmlFor="email-password" className="mb-2 block text-sm font-medium text-bf-text">Current password (required to change email)</label>
              <input id="email-password" type="password" autoComplete="current-password" value={passwordForEmail} onChange={e => setPasswordForEmail(e.target.value)} className="w-full rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm text-bf-text" />
            </div>}
          </div>
        </section>

        {/* Notifications */}

        <section className="overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2">

          <div className="flex items-center gap-4 border-b border-bf-line px-6 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bf-amber/10 text-bf-amber">
              <LuBell size={22} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-bf-text">
                Notifications
              </h2>

              <p className="text-sm text-bf-muted">
                Choose which alerts you want to receive.
              </p>
            </div>
          </div>

          <div>
            <NotificationRow
              title="Project Updates"
              description="Show at-risk projects in the notification panel."
              enabled={settings.projectUpdates}
              onToggle={() =>
                updateSetting("projectUpdates", !settings.projectUpdates)
              }
            />

            <NotificationRow
              title="Budget Alerts"
              description="Show pending expenses and budget overruns in the notification panel."
              enabled={settings.budgetAlerts}
              onToggle={() =>
                updateSetting("budgetAlerts", !settings.budgetAlerts)
              }
            />

            <NotificationRow
              title="Schedule Alerts"
              description="Show delayed tasks and upcoming deadlines in the notification panel."
              enabled={settings.scheduleAlerts}
              onToggle={() =>
                updateSetting("scheduleAlerts", !settings.scheduleAlerts)
              }
            />

            <NotificationRow
              title="Email Reports"
              description="Save an email-report preference. Email delivery is not configured yet."
              enabled={settings.emailReports}
              onToggle={() =>
                updateSetting("emailReports", !settings.emailReports)
              }
              last
            />
          </div>
        </section>

        {/* Security */}

        <section className="overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2">

          <div className="flex items-center gap-4 border-b border-bf-line px-6 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bf-steel/15 text-bf-steel">
              <LuShieldCheck size={22} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-bf-text">
                Security
              </h2>

              <p className="text-sm text-bf-muted">
                Manage your account security settings.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h3 className="text-sm font-medium text-bf-text">
                Password
              </h3>

              <p className="mt-1 text-sm text-bf-muted">
                Manage your account password.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="rounded-lg border border-bf-line px-4 py-2.5 text-sm font-medium text-bf-text transition-colors hover:bg-bf-line/40"
            >
              Change Password
            </button>

          </div>
        </section>

        {/* Appearance */}

        <section className="overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2">

          <div className="flex items-center gap-4 border-b border-bf-line px-6 py-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-bf-steel/15 text-bf-steel">
              <LuPalette size={22} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-bf-text">
                Appearance
              </h2>

              <p className="text-sm text-bf-muted">
                Your theme preference is saved to your account.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-6">

            <div>
              <h3 className="text-sm font-medium text-bf-text">
                Theme
              </h3>

              <p className="mt-1 text-sm text-bf-muted">
                Use the theme toggle in the top navigation to switch
                between light and dark mode.
              </p>
            </div>

            <span className="shrink-0 rounded-full border border-bf-line px-3 py-1 text-xs font-medium text-bf-muted">
              Managed in Topbar
            </span>

          </div>
        </section>
      </div>

      {/* Password Information Modal */}

      {showPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">

          <div className="w-full max-w-md rounded-2xl border border-bf-line bg-bf-concrete-2 p-6 shadow-2xl">

            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-bf-text">
                Change Password
              </h2>

              <button
                type="button"
                onClick={closePassword}
                className="rounded-lg p-2 text-bf-muted transition hover:bg-bf-line/40 hover:text-bf-text"
                aria-label="Close password form"
              >
                <LuX size={20} />
              </button>
            </div>

            <form onSubmit={handlePassword} className="space-y-4">
              <p className="text-sm text-bf-muted">Changing your password will sign you out. Use a passphrase of at least 8 characters (maximum 72 UTF-8 bytes).</p>
              {passwordError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{passwordError}</p>}
              {([
                ["current", "Current password", "current-password"],
                ["next", "New password", "new-password"],
                ["confirm", "Confirm new password", "new-password"],
              ] as const).map(([key, label, autocomplete]) => <div key={key}>
                <label htmlFor={key + "-password"} className="mb-2 block text-sm font-medium text-bf-text">{label}</label>
                <input id={key + "-password"} required type="password" autoComplete={autocomplete} minLength={key === "current" ? undefined : 8} value={passwords[key]} onChange={e => setPasswords(p => ({ ...p, [key]: e.target.value }))} className="w-full rounded-lg border border-bf-line bg-bf-concrete px-4 py-2.5 text-sm text-bf-text" />
              </div>)}
              <button type="submit" disabled={passwordBusy} className="w-full rounded-lg bg-bf-steel px-4 py-2.5 text-sm font-medium text-white">{passwordBusy ? "Updating..." : "Update Password"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* Notification Row */

function NotificationRow({
  title,
  description,
  enabled,
  onToggle,
  last = false,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-6 px-6 py-6 ${
        !last ? "border-b border-bf-line" : ""
      }`}
    >
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-bf-text">
          {title}
        </h3>

        <p className="mt-1 text-sm text-bf-muted">
          {description}
        </p>
      </div>

      <button
        type="button"
        onClick={onToggle}
        aria-label={`${title} ${enabled ? "enabled" : "disabled"}`}
        aria-pressed={enabled}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-bf-steel/40 ${
          enabled ? "bg-bf-steel" : "bg-bf-line"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
