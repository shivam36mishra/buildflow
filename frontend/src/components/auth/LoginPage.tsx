import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LuArrowRight,
  LuArrowLeft,
  LuShieldCheck,
  LuEye,
  LuEyeOff,
  LuLock,
  LuMail,
  LuUser,
  LuLoaderCircle,
} from "react-icons/lu";

import { Brand } from "../common/Brand";

interface LoginPageProps {
  onLogin?: () => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const { login, register, authError } = useAuth();
  const [params] = useSearchParams();
  const [isRegister, setIsRegister] = useState(() => params.get("mode") === "register");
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
    if (isRegister && ([...password].length < 8 || new TextEncoder().encode(password).length > 72)) {
      setError("Password must contain at least 8 characters and no more than 72 UTF-8 bytes.");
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
    <div className="bf-auth">
      <aside className="bf-auth-photo">
        <Brand />
        <div className="bf-auth-message">
          <p className="bf-auth-kicker"><span /> CONSTRUCTION OPERATIONS</p>
          <h1>Good work starts with a clear plan.</h1>
          <p>Keep your people, projects and costs connected from the office to the jobsite.</p>
        </div>
        <div className="bf-auth-photo-caption"><span /> Projects · Workforce · Schedule · Budget</div>
      </aside>
      <main className="bf-auth-main">
        <div className="bf-auth-nav"><Link to="/" className="bf-back-link"><LuArrowLeft size={16} /> Back to home</Link><div className="bf-auth-mobile-brand"><Brand /></div></div>
        <div className="bf-auth-form">
          <p className="bf-public-eyebrow">{isRegister ? "Get started" : "Welcome back"}</p>
          <h2>{isRegister ? "Create your account" : "Sign in to BuildFlow"}</h2>
          <p className="bf-auth-description">{isRegister ? "Set up your workspace and start managing your sites." : "Enter your details to access your workspace."}</p>
          <div className="bf-auth-tabs">
            <button type="button" disabled={loading} aria-pressed={!isRegister} onClick={() => { if (isRegister) switchMode(); }}>Sign In</button>
            <button type="button" disabled={loading} aria-pressed={isRegister} onClick={() => { if (!isRegister) switchMode(); }}>Create Account</button>
          </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                {isRegister && (
                  <div>
                    <label htmlFor="full-name" className="mb-2 block text-sm font-medium text-[#24312e]">Full Name</label>
                    <div className="relative">
                      <LuUser size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68746e]" />
                      <input id="full-name" type="text" required autoComplete="name" value={name}
                        onChange={(event) => setName(event.target.value)} placeholder="Enter your full name"
                        className="w-full rounded-lg border border-[#d5ddd4] bg-white py-3 pl-10 pr-3 text-sm text-[#24312e] outline-none transition placeholder:text-[#68746e] focus:border-[#266b58] focus:ring-2 focus:ring-[#266b58]/15" />
                    </div>
                  </div>
                )}

                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2 block text-sm font-medium text-[#24312e]"
                  >
                    Email Address
                  </label>

                  <div className="relative">
                    <LuMail
                      size={17}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68746e]"
                    />

                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-[#d5ddd4] bg-white py-3 pl-10 pr-3 text-sm text-[#24312e] outline-none transition placeholder:text-[#68746e] focus:border-[#266b58] focus:ring-2 focus:ring-[#266b58]/15"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="login-password"
                      className="block text-sm font-medium text-[#24312e]"
                    >
                      Password
                    </label>

                    {!isRegister && <button
                      type="button"
                      className="text-xs font-medium text-[#266b58] transition hover:text-[#184f40]"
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
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68746e]"
                    />

                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={isRegister ? 8 : undefined}
                      autoComplete={isRegister ? "new-password" : "current-password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                      className="w-full rounded-lg border border-[#d5ddd4] bg-white py-3 pl-10 pr-11 text-sm text-[#24312e] outline-none transition placeholder:text-[#68746e] focus:border-[#266b58] focus:ring-2 focus:ring-[#266b58]/15"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#68746e] transition hover:text-[#24312e]"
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
                    <label htmlFor="confirm-password" className="mb-2 block text-sm font-medium text-[#24312e]">Confirm Password</label>
                    <div className="relative">
                      <LuLock size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#68746e]" />
                      <input id="confirm-password" required type={showPassword ? "text" : "password"}
                        autoComplete="new-password" value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm your password"
                        className="w-full rounded-lg border border-[#d5ddd4] bg-white py-3 pl-10 pr-3 text-sm text-[#24312e] outline-none transition placeholder:text-[#68746e] focus:border-[#266b58] focus:ring-2 focus:ring-[#266b58]/15" />
                    </div>
                  </div>
                )}

                {/* Remember Me */}
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) => setRememberMe(event.target.checked)}
                    className="h-4 w-4 rounded border-[#d5ddd4] accent-[#266b58]"
                  />

                  <span className="text-sm text-[#68746e]">
                    Remember me
                  </span>
                </label>

                {/* Error */}
                {displayedError && (
                  <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-700">
                    {displayedError}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex w-full items-center justify-center gap-2 rounded-lg bg-[#266b58] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#184f40] focus:outline-none focus:ring-2 focus:ring-[#266b58]/30 disabled:cursor-not-allowed disabled:opacity-60"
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
          <p className="bf-auth-switch">{isRegister ? "Already have an account?" : "Don't have an account?"} <button type="button" disabled={loading} onClick={switchMode}>{isRegister ? "Sign In" : "Create Account"}</button></p>
          <div className="bf-auth-security"><LuShieldCheck size={17} /> Your session uses HTTP-only cookies.</div>
        </div>
        <p className="bf-auth-footer">© {new Date().getFullYear()} BuildFlow</p>
      </main>
    </div>
  );
}
