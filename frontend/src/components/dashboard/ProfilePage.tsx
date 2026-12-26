
import { useAccount, AccountDataStatus } from "../../context/AccountContext";
import { useNavigate } from "react-router-dom";

import {
  LuArrowLeft,
  LuUser,
  LuMail,
  LuShieldCheck,
  LuSettings,
  LuPencil,
  LuCalendarDays,
  LuBuilding2,
} from "react-icons/lu";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { settings: profile, loading, error } = useAccount();
  if (loading || error || !profile) return <AccountDataStatus />;
  const initials = profile.fullName
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">

      {/* Page Heading */}

      <div>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-4 flex items-center gap-2 text-sm text-bf-muted transition hover:text-bf-text"
        >
          <LuArrowLeft size={16} />
          Back to Dashboard
        </button>

        <p className="font-data text-xs uppercase tracking-[0.18em] text-bf-steel">
          Account Management
        </p>

        <h1 className="mt-2 text-2xl font-bold text-bf-text sm:text-3xl">
          My Profile
        </h1>

        <p className="mt-1 text-sm text-bf-muted">
          Manage your personal information and account details.
        </p>
      </div>

      {/* Profile Header */}

      <div className="overflow-hidden rounded-2xl border border-bf-line bg-bf-concrete-2 shadow-sm">

        <div className="h-32 bg-gradient-to-r from-slate-800 via-blue-900 to-slate-700 sm:h-40" />

        <div className="px-5 pb-6 sm:px-8">

          <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">

              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-bf-concrete-2 bg-bf-steel text-3xl font-bold text-white shadow-lg sm:h-28 sm:w-28">
                {initials}
              </div>

              <div className="pb-1">
                <h2 className="text-xl font-bold text-bf-text sm:text-2xl">
                  {profile.fullName}
                </h2>

                <p className="mt-1 text-sm text-bf-muted">
                  {profile.role}
                </p>

                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active Account
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/settings")}
              className="flex items-center justify-center gap-2 rounded-lg bg-bf-steel px-5 py-2.5 text-sm font-medium text-white transition hover:bg-bf-steel-light"
            >
              <LuPencil size={15} />
              Edit Profile
            </button>

          </div>
        </div>
      </div>

      {/* Profile Information */}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

        {/* Personal Details */}

        <div className="space-y-5 lg:col-span-2">

          <div className="rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-sm sm:p-6">

            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-lg bg-bf-steel/10 p-2.5 text-bf-steel">
                <LuUser size={20} />
              </div>

              <div>
                <h3 className="font-semibold text-bf-text">
                  Personal Information
                </h3>

                <p className="text-xs text-bf-muted">
                  Your basic profile information
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-bf-muted">
                  Full Name
                </p>

                <div className="mt-2 flex items-center gap-2 text-sm font-medium text-bf-text">
                  <LuUser size={16} className="text-bf-steel" />
                  {profile.fullName}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-bf-muted">
                  Email Address
                </p>

                <div className="mt-2 flex items-center gap-2 break-all text-sm font-medium text-bf-text">
                  <LuMail size={16} className="shrink-0 text-bf-steel" />
                  {profile.email}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-bf-muted">
                  Designation
                </p>

                <div className="mt-2 flex items-center gap-2 text-sm font-medium text-bf-text">
                  <LuBuilding2 size={16} className="text-bf-steel" />
                  {profile.role}
                </div>
              </div>

            </div>
          </div>

          {/* Account Details */}

          <div className="rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-sm sm:p-6">

            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-bf-steel/10 p-2.5 text-bf-steel">
                <LuShieldCheck size={20} />
              </div>

              <div>
                <h3 className="font-semibold text-bf-text">
                  Account Information
                </h3>

                <p className="text-xs text-bf-muted">
                  Your BuildFlow account overview
                </p>
              </div>
            </div>

            <div className="space-y-4">

              <div className="flex items-center justify-between gap-4 border-b border-bf-line pb-4">
                <div>
                  <p className="text-sm font-medium text-bf-text">
                    Account Status
                  </p>
                  <p className="mt-1 text-xs text-bf-muted">
                    Current account availability
                  </p>
                </div>

                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Active
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-bf-text">
                    Account Type
                  </p>
                  <p className="mt-1 text-xs text-bf-muted">
                    Registered BuildFlow account
                  </p>
                </div>

                <span className="text-sm font-medium text-bf-text">
                  Registered
                </span>
              </div>

            </div>
          </div>
        </div>

        {/* Quick Actions */}

        <div className="space-y-5">

          <div className="rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-sm">

            <h3 className="font-semibold text-bf-text">
              Quick Actions
            </h3>

            <p className="mt-1 text-xs text-bf-muted">
              Manage your account
            </p>

            <div className="mt-5 space-y-3">

              <button
                type="button"
                onClick={() => navigate("/settings")}
                className="flex w-full items-center gap-3 rounded-xl border border-bf-line p-3 text-left transition hover:bg-bf-concrete"
              >
                <div className="rounded-lg bg-bf-steel/10 p-2 text-bf-steel">
                  <LuSettings size={18} />
                </div>

                <div>
                  <p className="text-sm font-medium text-bf-text">
                    Account Settings
                  </p>
                  <p className="text-xs text-bf-muted">
                    Manage preferences
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => navigate("/settings")}
                className="flex w-full items-center gap-3 rounded-xl border border-bf-line p-3 text-left transition hover:bg-bf-concrete"
              >
                <div className="rounded-lg bg-bf-steel/10 p-2 text-bf-steel">
                  <LuPencil size={18} />
                </div>

                <div>
                  <p className="text-sm font-medium text-bf-text">
                    Edit Information
                  </p>
                  <p className="text-xs text-bf-muted">
                    Update your profile
                  </p>
                </div>
              </button>

            </div>
          </div>

          {/* Help Card */}

          <div className="rounded-2xl border border-bf-line bg-bf-concrete-2 p-5 shadow-sm">

            <div className="flex items-center gap-2">
              <LuCalendarDays size={18} className="text-bf-steel" />

              <h3 className="font-semibold text-bf-text">
                BuildFlow Account
              </h3>
            </div>

            <p className="mt-3 text-sm leading-6 text-bf-muted">
              Your profile information is used to identify your account
              across the BuildFlow dashboard.
            </p>

          </div>

        </div>
      </div>
    </div>
  );
}
