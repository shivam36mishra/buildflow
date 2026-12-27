import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft, LuMail, LuShieldCheck, LuLock } from "react-icons/lu";
import { Brand } from "../common/Brand";
import api from "../../services/api";
import { requestErrorMessage } from "../../services/workspaceService";
import { useAuth } from "../../context/AuthContext";

type Mode = "forgot" | "reset" | "verify";
export default function AccountActionPage({mode}: {mode: Mode}) {
  const [token, setToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") || "");
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const {isAuthenticated,endSession} = useAuth();
  useEffect(() => {
    if (mode !== "forgot" && window.location.hash) window.history.replaceState(null,"",window.location.pathname);
  },[mode]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (busy) return;
    setMessage("");setError("");
    if (mode !== "forgot" && !/^[a-f0-9]{64}$/.test(token)) {setError("This link is invalid. Request a new email.");return;}
    if(mode==="reset" && (password!==confirm || [...password].length<8 || new TextEncoder().encode(password).length>72)){setError("Use matching passwords of at least 8 characters (72 UTF-8 bytes maximum).");return;}
    setBusy(true);
    try {
      const response=await api.post(mode==="forgot"?"/auth/forgot-password":mode==="reset"?"/auth/reset-password":"/auth/verify-email",mode==="forgot"?{email}:mode==="reset"?{token,password}:{token});
      setMessage(response.data.message);setToken("");setPassword("");setConfirm("");
      if(mode==="reset" && isAuthenticated) endSession();
    } catch(cause){setError(requestErrorMessage(cause));} finally{setBusy(false);}
  };
  const inputClass="w-full rounded-lg border border-bf-line bg-bf-concrete-2 px-3 py-3 text-sm text-bf-text focus:border-bf-steel";
  const title=mode==="forgot"?"Reset your password":mode==="reset"?"Choose a new password":"Verify your email";
  return <div className="bf-auth">
    <aside className="bf-auth-photo"><Brand/><div className="bf-auth-message"><p className="bf-auth-kicker"><span/> CONSTRUCTION OPERATIONS</p><h1>Good work starts with a clear plan.</h1><p>Keep your people, projects and costs connected from the office to the jobsite.</p></div><div className="bf-auth-photo-caption">Projects · Workforce · Schedule · Budget</div></aside>
    <main className="bf-auth-main"><div className="bf-auth-nav"><Link to="/login" className="bf-back-link"><LuArrowLeft size={16}/> Back to sign in</Link><div className="bf-auth-mobile-brand"><Brand/></div></div>
      <div className="bf-auth-form"><div className="bf-feature-icon">{mode==="verify"?<LuShieldCheck size={24}/>:mode==="reset"?<LuLock size={24}/>:<LuMail size={24}/>}</div><h2>{title}</h2>
        <p className="bf-auth-description">{mode==="forgot"?"Enter your registered email to request a secure reset link.":mode==="reset"?"Use the secure link in your email to choose a new password.":"Confirm ownership of your email address."}</p>
        {message?<div className="mt-5 rounded-xl border border-bf-steel/30 bg-bf-steel/10 p-4 text-sm text-bf-text" role="status">{message}<Link className="mt-4 block font-semibold text-bf-steel" to={mode==="verify"&&isAuthenticated?"/settings":"/login"}>{mode==="verify"&&isAuthenticated?"Return to Settings":"Return to sign in"}</Link></div>:
        <form className="mt-6 space-y-4" onSubmit={submit}>
          {mode==="forgot"?<div><label htmlFor="recovery-email" className="mb-2 block text-sm font-medium">Email Address</label><input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} className={inputClass}/></div>: mode==="reset"?<>
            <div><label htmlFor="new-password" className="mb-2 block text-sm font-medium">New Password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} className={inputClass}/></div>
            <div><label htmlFor="confirm-new-password" className="mb-2 block text-sm font-medium">Confirm Password</label><input id="confirm-new-password" type="password" autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)} className={inputClass}/></div>
          </>:null}
          {error&&<p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy || (mode!=="forgot"&&!token)} className="bf-btn bf-btn-primary w-full disabled:opacity-50">{busy?"Please wait…":mode==="forgot"?"Send reset link":mode==="reset"?"Update password":"Verify email"}</button>
          {mode!=="forgot"&&!token&&<p className="text-sm text-bf-muted">No valid email link was supplied. {mode==="reset"?<Link to="/forgot-password" className="text-bf-steel">Request a new reset link</Link>:<Link to="/settings" className="text-bf-steel">Request a new verification link in Settings</Link>}.</p>}
        </form>}
      </div><p className="bf-auth-footer">© {new Date().getFullYear()} BuildFlow</p>
    </main>
  </div>;
}
