import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LuArrowRight,
  LuBuilding2,
  LuEye,
  LuEyeOff,
  LuLock,
  LuMail,
  LuUser,
  LuLoaderCircle,
} from "react-icons/lu";

interface LoginPageProps {
  onLogin?: () => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const { login, register, authError } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [showAuthError, setShowAuthError] = useState(false);
  const [loading, setLoading] = useState(false);

  const switchMode = () => {
    setIsRegister((current) => !current);
    setError("");
    setShowAuthError(false);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setError("");
    setShowAuthError(false);
    if (isRegister && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }
    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }
    if (isRegister && ([...password].length < 15 || new TextEncoder().encode(password).length > 72)) {
      setError("Password must contain at least 15 characters and no more than 72 UTF-8 bytes.");
      return;
    }
    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const success = isRegister
        ? await register(name, email, password, rememberMe)
        : await login(email, password, rememberMe);
      if (!success) {
        setShowAuthError(true);
        return;
      }
      if (onLogin) onLogin();
      else navigate("/dashboard", { replace: true });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const displayedError = error || (showAuthError ? authError || "Authentication failed." : "");

  return (
    <div className="min-h-screen bg-[#0d1420] text-slate-100">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Branding Section */}
        <div className="relative hidden overflow-hidden border-r border-slate-700 bg-[#152033] lg:flex">
          {/* Background grid */}
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(48,112,180,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(48,112,180,0.12)_1px,transparent_1px)] [background-size:44px_44px]" />

          {/* Glow */}
          <div className="absolute left-1/4 top-1/4 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />

          <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
            {/* Logo */}
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/60 bg-[#0d1420] text-blue-400 shadow-lg">
                <LuBuilding2 size={22} />
              </div>

              <div>
                <div className="text-xl font-bold tracking-tight text-slate-100">
                  BuildFlow
                </div>

                <div className="font-data text-[10px] uppercase tracking-[0.2em] text-blue-400">
                  AI Site Control
                </div>
              </div>
            </div>

            {/* Main message */}
            <div className="max-w-xl">
              <p className="font-data text-xs uppercase tracking-[0.2em] text-blue-400">
                Construction Intelligence
              </p>

              <h1 className="mt-5 text-4xl font-bold leading-tight text-slate-100 xl:text-5xl">
                Run your construction sites with{" "}
                <span className="text-blue-400">clarity.</span>
              </h1>

              <p className="mt-6 max-w-lg text-base leading-7 text-slate-400">
                Monitor projects, manage workers, track schedules, control
                budgets and make faster decisions from one intelligent
                workspace.
              </p>

              <div className="mt-8 grid max-w-lg grid-cols-3 gap-3">
                <FeatureStat value="Projects" label="Site Management" />
                <FeatureStat value="Schedule" label="Task Tracking" />
                <FeatureStat value="Budget" label="Cost Control" />
              </div>
            </div>

            {/* Footer */}
            <div className="font-data text-[10px] uppercase tracking-[0.16em] text-slate-400">
              BUILD SMART · BUILD BETTER · BUILD FLOW
            </div>
          </div>
        </div>

        {/* Right Login Section */}
        <div className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-md">
            {/* Mobile Logo */}
            <div className="mb-10 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/60 bg-[#152033] text-blue-400">
                <LuBuilding2 size={20} />
              </div>

              <div>
                <div className="font-bold text-slate-100">BuildFlow</div>

                <div className="font-data text-[9px] uppercase tracking-[0.18em] text-blue-400">
                  AI Site Control
                </div>
              </div>
            </div>

            {/* Login Header */}
            <div>
              <p className="font-data text-xs uppercase tracking-[0.18em] text-blue-400">
                {isRegister ? "Get Started" : "Welcome Back"}
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-100">
                {isRegister ? "Create your account" : "Sign in to BuildFlow"}
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                {isRegister ? "Start managing your construction projects." : "Access your construction operations dashboard."}
              </p>
            </div>

            {/* Authentication mode */}
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-slate-700 bg-[#152033] p-1">
              <button type="button" disabled={loading} onClick={() => { if (isRegister) switchMode(); }}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${!isRegister ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
                Sign In
              </button>
              <button type="button" disabled={loading} onClick={() => { if (!isRegister) switchMode(); }}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${isRegister ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
                Create Account
              </button>
            </div>

            {/* Login Card */}
            <div className="mt-5 rounded-2xl border border-slate-700 bg-[#152033] p-6 shadow-xl sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                {isRegister && (
                  <div>
                    <label htmlFor="full-name" className="mb-2 block text-sm font-medium text-slate-200">Full Name</label>
                    <div className="relative">
                      <LuUser size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input id="full-name" type="text" required autoComplete="name" value={name}
                        onChange={(event) => setName(event.target.value)} placeholder="Enter your full name"
                        className="w-full rounded-lg border border-slate-700 bg-[#0d1420] py-3 pl-10 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
                    </div>
                  </div>
                )}

                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-medium text-slate-100"
                  >
                    Email Address
                  </label>

                  <div className="relative">
                    <LuMail
                      size={17}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-slate-700 bg-[#0d1420] py-3 pl-10 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-slate-100"
                    >
                      Password
                    </label>

                    {!isRegister && <button
                      type="button"
                      className="text-xs font-medium text-blue-400 transition hover:text-blue-300"
                      onClick={() =>
                        setError("Password reset is not available yet.")
                      }
                    >
                      Forgot password?
                    </button>}
                  </div>

                  <div className="relative">
                    <LuLock
                      size={17}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={isRegister ? 15 : undefined}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={isRegister ? "At least 15 characters" : "Enter your password"}
                      className="w-full rounded-lg border border-slate-700 bg-[#0d1420] py-3 pl-10 pr-11 text-sm text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-100"
                    >
                      {showPassword ? (
                        <LuEyeOff size={17} />
                      ) : (
                        <LuEye size={17} />
                      )}
                    </button>
                  </div>
                </div>

                {isRegister && (
                  <div>
                    <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-slate-200">Confirm Password</label>
                    <div className="relative">
                      <LuLock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input id="confirm-password" required type={showPassword ? "text" : "password"}
                        autoComplete="new-password" value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm your password"
                        className="w-full rounded-lg border border-slate-700 bg-[#0d1420] py-3 pl-10 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
                    </div>
                  </div>
                )}

                {/* Remember Me */}
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-700 accent-blue-600"
                  />

                  <span className="text-sm text-slate-400">
                    Remember me
                  </span>
                </label>

                {/* Error */}
                {displayedError && (
                  <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-400">
                    {displayedError}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <LuLoaderCircle size={17} className="animate-spin" />
                      {isRegister ? "Creating account..." : "Signing in..."}
                    </>
                  ) : (
                    <>
                      {isRegister ? "Create Account" : "Sign In"}
                      <LuArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <p className="mt-6 text-center text-sm text-slate-400">
              {isRegister ? "Already have an account?" : "Don't have an account?"}
              <button type="button" disabled={loading} onClick={switchMode} className="ml-2 font-medium text-blue-400 hover:text-blue-300">
                {isRegister ? "Sign In" : "Create Account"}
              </button>
            </p>

            {/* Authentication Information */}
            <div className="mt-6 rounded-xl border border-slate-700/70 bg-[#152033]/50 px-4 py-3">
              <p className="font-data text-[10px] uppercase tracking-[0.15em] text-slate-400">
                Account Authentication
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                Your account is managed through the BuildFlow backend with hashed passwords and token-based authentication.
              </p>
            </div>

            <p className="mt-8 text-center font-data text-[10px] uppercase tracking-[0.14em] text-slate-400">
              © 2026 BuildFlow · AI Site Control
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Feature Stat                                                               */
/* -------------------------------------------------------------------------- */

function FeatureStat({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-slate-700 bg-[#0d1420]/70 p-4">
      <div className="text-lg font-bold text-slate-100">{value}</div>

      <div className="mt-1 font-data text-[9px] uppercase tracking-[0.12em] text-slate-400">
        {label}
      </div>
    </div>
  );
}