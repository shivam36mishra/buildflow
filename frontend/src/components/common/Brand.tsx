import { Link } from "react-router-dom";

export function Brand({ to = "/", onClick }: { to?: string; onClick?: () => void }) {
  return (
    <Link to={to} onClick={onClick} className="bf-brand" aria-label="BuildFlow home">
      <span className="bf-brand-mark"><img src="/icons/brand-mark.svg" width="38" height="38" alt="" /></span>
      <span className="bf-brand-word">Build<span>Flow</span><span className="bf-brand-period">.</span></span>
    </Link>
  );
}
