interface Plan {
  name: string;
  price: number;
  tagline: string;
  popular: boolean;
  features: string[];
  cta: string;
}

interface CheckIconProps {
  className?: string;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const plans: Plan[] = [
  {
    name: "Starter",
    price: 999,
    tagline: "For small teams running a single site.",
    popular: false,
    features: [
      "Up to 3 active projects",
      "Daily progress tracking",
      "Material & vendor logs",
      "Email support",
      "1 admin seat",
    ],
    cta: "Get Started",
  },
  {
    name: "Professional",
    price: 2499,
    tagline: "For growing builders managing multiple sites.",
    popular: true,
    features: [
      "Up to 15 active projects",
      "Real-time Gantt scheduling",
      "Invoice & budget approvals",
      "Priority support",
      "5 admin seats",
    ],
    cta: "Start Free Trial",
  },
  {
    name: "Enterprise",
    price: 4999,
    tagline: "For firms operating at portfolio scale.",
    popular: false,
    features: [
      "Unlimited active projects",
      "Custom workflow automation",
      "Dedicated account manager",
      "24/7 phone support",
      "Unlimited admin seats",
    ],
    cta: "Contact Sales",
  },
];

// ---------------------------------------------------------------------------
// Check Icon
// ---------------------------------------------------------------------------
function CheckIcon({ className }: CheckIconProps) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7.4 7.4a1 1 0 01-1.4 0L3.3 9.5a1 1 0 111.4-1.4l3.6 3.6 6.7-6.7a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Pricing Card
// ---------------------------------------------------------------------------
function PricingCard({
  name,
  price,
  tagline,
  popular,
  features,
  cta,
}: Plan) {
  return (
    <div
      className={`
        relative flex h-full flex-col rounded-2xl bg-white p-8
        transition-all duration-300 ease-out
        ${
          popular
            ? "border-2 border-blue-500 shadow-[0_20px_45px_rgba(37,99,235,0.16)] lg:-translate-y-3 lg:scale-105"
            : "border border-slate-200 shadow-[0_2px_10px_rgba(15,23,42,0.06)] hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(15,23,42,0.1)]"
        }
      `}
    >
      {popular && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-blue-600 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-white shadow-sm">
          Most Popular
        </span>
      )}

      <div>
        <h3 className="text-lg font-semibold text-slate-900">{name}</h3>

        <p className="mt-1 text-sm text-slate-500">{tagline}</p>

        <div className="mt-6 flex items-baseline gap-1">
          <span className="text-4xl font-bold tracking-tight text-slate-900">
            ₹{price.toLocaleString("en-IN")}
          </span>

          <span className="text-sm font-medium text-slate-500">
            / month
          </span>
        </div>
      </div>

      <ul className="mt-8 flex-1 space-y-3.5">
        {features.map((feature, i) => (
          <li
            key={i}
            className="flex items-start gap-2.5 text-sm text-slate-600"
          >
            <CheckIcon
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                popular ? "fill-blue-600" : "fill-orange-500"
              }`}
            />

            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className={`
          mt-8 w-full rounded-lg px-5 py-3 text-sm font-semibold
          transition-colors duration-200
          ${
            popular
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-slate-900 text-white hover:bg-slate-800"
          }
        `}
      >
        {cta}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------
export default function PricingSection() {
  return (
    <section className="bg-slate-50 px-6 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-600">
            BuildFlow
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Simple Pricing
          </h2>

          <p className="mt-3 text-base text-slate-500 sm:text-lg">
            Choose the perfect plan for your construction business.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:items-center">
          {plans.map((plan) => (
            <PricingCard
              key={plan.name}
              {...plan}
            />
          ))}
        </div>
      </div>
    </section>
  );
}