import { Link } from "react-router-dom";
import {
  LuArrowRight, LuBuilding2, LuHardHat, LuCalendarDays, LuWallet,
  LuChartNoAxesCombined, LuLayoutDashboard, LuCheck, LuArrowUpRight,
} from "react-icons/lu";
import { Brand } from "../components/common/Brand";

const modules = [
  { Icon: LuBuilding2, name: "Projects", text: "See site progress, timelines and budgets in one place." },
  { Icon: LuHardHat, name: "Workers", text: "Organize your workforce and assignments across jobsites." },
  { Icon: LuCalendarDays, name: "Schedule", text: "Plan tasks, track deadlines and see delays early." },
  { Icon: LuWallet, name: "Budget", text: "Record expenses and understand what is still outstanding." },
  { Icon: LuChartNoAxesCombined, name: "Reports", text: "Turn your site records into useful, exportable reports." },
  { Icon: LuLayoutDashboard, name: "Dashboard", text: "Get a quick picture of your projects and next actions." },
];

export default function LandingPage() {
  return (
    <div className="bf-public">
      <header className="bf-public-header">
        <div className="bf-public-nav">
          <Brand />
          <nav aria-label="Website navigation" className="bf-public-links">
            <a href="#workspace">Features</a>
            <a href="#workflow">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="bf-public-signin">Sign in</Link>
            <Link to="/login?mode=register" className="bf-btn bf-btn-primary">Get started <LuArrowRight size={17} /></Link>
          </div>
        </div>
      </header>
      <main>
        <section className="bf-landing-hero">
          <div className="bf-landing-copy">
            <div className="bf-public-eyebrow"><span /> Construction management</div>
            <h1>Every site.<br />Every detail.<br /><em>One workspace.</em></h1>
            <p>Bring projects, crews, schedules and costs together. BuildFlow helps you stay in control of the work happening on site.</p>
            <div className="bf-hero-actions">
              <Link to="/login?mode=register" className="bf-btn bf-btn-primary">Create your workspace <LuArrowRight size={19} /></Link>
              <a href="#workspace" className="bf-text-link">Explore features <LuArrowUpRight size={17} /></a>
            </div>
            <div className="bf-hero-checks"><span><LuCheck size={15} /> Manage multiple sites</span><span><LuCheck size={15} /> Save records to your account</span></div>
          </div>
          <div className="bf-landing-photo" role="img" aria-label="Construction site manager overseeing an active building site" />
        </section>
        <section id="workspace" className="bf-features">
          <div className="bf-section-intro"><div><p className="bf-public-eyebrow">Your operations, connected</p><h2>Everything you need to keep work moving.</h2></div><p>Stop jumping between spreadsheets and disconnected records. Keep the details that matter together.</p></div>
          <div className="bf-feature-grid">
            {modules.map(({ Icon, name, text }) => (
              <article className="bf-feature-tile" key={name}><span className="bf-feature-icon"><Icon size={24} /></span><h3>{name}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>
        <section id="workflow" className="bf-workflow">
          <div><p className="bf-public-eyebrow">Get to work</p><h2>From the first plan<br />to the final handover.</h2><Link to="/login?mode=register" className="bf-btn bf-btn-primary">Create an account <LuArrowRight size={17} /></Link></div>
          <ol>
            <li><span>01</span><div><h3>Set up your projects</h3><p>Record your location, timeline, budget and progress.</p></div></li>
            <li><span>02</span><div><h3>Organize people and tasks</h3><p>Assign workers to projects and plan their schedules.</p></div></li>
            <li><span>03</span><div><h3>Track the bigger picture</h3><p>Review expenses, spot risks and export reports.</p></div></li>
          </ol>
        </section>
      </main>
      <footer className="bf-public-footer"><Brand /><span>Construction operations, organized.</span><span>© {new Date().getFullYear()} BuildFlow</span></footer>
    </div>
  );
}
