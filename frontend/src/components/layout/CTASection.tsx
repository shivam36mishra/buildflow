// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface CTAButton {
  label: string;
  href: string;
  variant: "primary" | "secondary";
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const ctaButtons: CTAButton[] = [
  { label: "Get Started", href: "#signup", variant: "primary" },
  { label: "Book Demo", href: "#demo", variant: "secondary" },
];

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------
function CTAAction({ label, href, variant }: CTAButton) {
  const baseStyles =
    "inline-flex items-center justify-center rounded-lg px-7 py-3.5 text-sm font-semibold transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700";

  const variantStyles: Record<CTAButton["variant"], string> = {
    primary:
      "bg-white text-blue-700 shadow-[0_8px_20px_rgba(15,23,42,0.18)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(15,23,42,0.24)] focus-visible:ring-white",

    secondary:
      "border border-white/40 bg-white/10 text-white backdrop-blur-sm hover:-translate-y-0.5 hover:bg-white/20 focus-visible:ring-white",
  };

  return (
    <a
      href={href}
      className={`${baseStyles} ${variantStyles[variant]}`}
    >
      {label}
    </a>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------
export default function CTASection() {
  return (
    <section className="px-6 py-20 sm:py-24">
      <div
        className="
          relative mx-auto max-w-6xl overflow-hidden rounded-3xl
          bg-linear-to-br from-blue-600 via-blue-700 to-slate-900
          px-6 py-16 text-center
          shadow-[0_25px_60px_rgba(29,78,216,0.25)]
          sm:px-12 sm:py-20
        "
      >
        {/* Decorative Glow */}
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-400/30 blur-3xl"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-100 backdrop-blur-sm">
            BuildFlow
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to bring your sites onto one platform?
          </h2>

          <p className="mt-4 text-base text-blue-100 sm:text-lg">
            Join construction companies across India using BuildFlow's AI to
            catch delays early, control costs, and keep every project on
            schedule.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            {ctaButtons.map((button) => (
              <CTAAction
                key={button.label}
                {...button}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}