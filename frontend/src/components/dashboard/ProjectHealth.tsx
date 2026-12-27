import { Link } from "react-router-dom";
import { LuArrowUpRight } from "react-icons/lu";
import type { Project } from "../../types/project";
export function ProjectHealth({ projects, showReportLink = true }: { projects: Project[]; showReportLink?: boolean }) {
  const counts = [
    { name: "On Track", color: "var(--color-bf-steel)", value: projects.filter(p => p.status === "On Track").length },
    { name: "At Risk", color: "var(--color-bf-danger)", value: projects.filter(p => p.status === "At Risk").length },
    { name: "Completed", color: "var(--color-bf-blue)", value: projects.filter(p => p.status === "Completed").length },
  ];
  let offset = 0;
  const segments = counts.map(({ color, value }) => {
    const start = offset;
    offset += projects.length ? value / projects.length * 100 : 0;
    return `${color} ${start}% ${offset}%`;
  });
  return (
    <section className="bf-panel rounded-xl border border-bf-line bg-bf-concrete-2 p-5">
      <div className="bf-dashboard-title-row"><h2>Project health</h2>{showReportLink && <Link to="/reports" className="text-xs font-semibold text-bf-steel">Reports <LuArrowUpRight className="inline" size={14} /></Link>}</div>
      <p className="mt-1 text-xs text-bf-muted">Portfolio by current status</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-5">
        <div className="bf-project-ring" role="img" aria-label={counts.map(c => `${c.name}: ${c.value}`).join(", ")} style={{ background: projects.length ? `conic-gradient(${segments.join(",")})` : "var(--color-bf-line)" }}>
          <div className="bf-project-ring-inner"><strong>{projects.length}</strong><small>Projects</small></div>
        </div>
        <div className="min-w-[115px] flex-1 space-y-3">
          {counts.map(c => <Link key={c.name} to="/projects" state={{statusFilter:c.name}} className="bf-legend-link flex items-center justify-between gap-3 text-xs"><span className="flex items-center gap-2 text-bf-muted"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: c.color }} />{c.name}</span><strong className="tabular-nums text-bf-text">{c.value}</strong></Link>)}
        </div>
      </div>
      <div className="mt-5 border-t border-bf-line pt-4"><div className="flex justify-between gap-3 text-xs font-medium"><span className="text-bf-muted">Average completion</span><span className="text-bf-text">{projects.length ? Math.round(projects.reduce((sum,p) => sum + p.progress,0)/projects.length) + "%" : "—"}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-bf-line"><div className="h-full rounded-full bg-bf-steel" style={{ width: `${projects.length ? projects.reduce((sum,p)=>sum+p.progress,0)/projects.length : 0}%` }} /></div></div>
    </section>
  );
}

