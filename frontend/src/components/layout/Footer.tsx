import { FaGithub, FaLinkedin, FaTwitter } from "react-icons/fa";
import type { IconType } from "react-icons";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FooterLink {
  label: string;
  href: string;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

interface SocialLink {
  label: string;
  href: string;
  icon: IconType;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const footerColumns: FooterColumn[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Pricing", href: "#pricing" },
      { label: "Integrations", href: "#integrations" },
      { label: "Changelog", href: "#changelog" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Us", href: "#about" },
      { label: "Careers", href: "#careers" },
      { label: "Press", href: "#press" },
      { label: "Contact", href: "#contact" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", href: "#docs" },
      { label: "Case Studies", href: "#case-studies" },
      { label: "Help Center", href: "#help" },
      { label: "API Reference", href: "#api" },
    ],
  },
];

const socialLinks: SocialLink[] = [
  {
    label: "GitHub",
    href: "https://github.com",
    icon: FaGithub,
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com",
    icon: FaLinkedin,
  },
  {
    label: "Twitter",
    href: "https://twitter.com",
    icon: FaTwitter,
  },
];

// ---------------------------------------------------------------------------
// Footer Column
// ---------------------------------------------------------------------------

function FooterColumnBlock({ title, links }: FooterColumn) {
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-wide text-white">
        {title}
      </h3>

      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <a
              href={link.href}
              className="text-sm text-slate-400 transition-colors duration-200 hover:text-orange-400"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

export default function FooterSection() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-slate-900 px-6 pt-20 sm:pt-24">
      <div className="mx-auto max-w-6xl">

        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">

          {/* Brand */}
          <div className="lg:pr-8">

            <a href="#top" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                BF
              </span>

              <span className="text-lg font-bold tracking-tight text-white">
                BuildFlow
              </span>
            </a>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              AI-powered project management for construction companies —
              schedules, budgets and materials in one dashboard.
            </p>

            <div className="mt-6 flex items-center gap-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-400/40 hover:bg-orange-500/10 hover:text-orange-400"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>

          </div>

          {/* Footer Columns */}
          {footerColumns.map((column) => (
            <FooterColumnBlock
              key={column.title}
              {...column}
            />
          ))}

        </div>

        {/* Bottom Bar */}

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 py-8 sm:flex-row">

          <p className="text-xs text-slate-500">
            © {year} BuildFlow. All rights reserved.
          </p>

          <div className="flex items-center gap-6">

            <a
              href="#privacy"
              className="text-xs text-slate-500 transition-colors duration-200 hover:text-slate-300"
            >
              Privacy Policy
            </a>

            <a
              href="#terms"
              className="text-xs text-slate-500 transition-colors duration-200 hover:text-slate-300"
            >
              Terms of Service
            </a>

          </div>

        </div>

      </div>
    </footer>
  );
}