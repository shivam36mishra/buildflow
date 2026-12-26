import { Link } from "react-router-dom";
import { LuLayers3 } from "react-icons/lu";

export function Brand({ to = "/", onClick }: { to?: string; onClick?: () => void }) {
  return (
    <Link to={to} onClick={onClick} className="bf-brand" aria-label="BuildFlow home">
      <span className="bf-brand-mark"><LuLayers3 size={23} strokeWidth={2.2} /></span>
      <span className="bf-brand-word">Build<span>Flow</span><span className="bf-brand-period">.</span></span>
    </Link>
  );
}
