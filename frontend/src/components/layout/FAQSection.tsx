// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface FAQItem {
  question: string;
  answer: string;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const faqs: FAQItem[] = [
  {
    question: "What is BuildFlow and who is it built for?",
    answer:
      "BuildFlow is an AI-powered project management platform built for construction companies, contractors, and developers. It brings scheduling, budgets, material tracking, and vendor billing into a single dashboard, so site teams and management always see the same real-time picture.",
  },
  {
    question: "How does the AI in BuildFlow actually help on site?",
    answer:
      "BuildFlow's AI reviews daily progress logs and flags schedule slippage, cost overruns, and material shortages before they become expensive. It can also auto-draft status reports and suggest realistic revised timelines based on your project's own historical pace.",
  },
  {
    question: "Can I migrate data from spreadsheets or another tool?",
    answer:
      "Yes. You can import existing project data from Excel, CSV, or most common construction management tools. Our onboarding team maps your columns to BuildFlow's structure and validates the import before it goes live, so nothing is lost in the switch.",
  },
  {
    question: "Is there a free trial before I commit to a plan?",
    answer:
      "Every paid plan includes a 14-day free trial with full access to its features, no credit card required. You can invite your team, load a real project, and decide if BuildFlow fits before any billing begins.",
  },
  {
    question: "How secure is our project and financial data?",
    answer:
      "All data is encrypted in transit and at rest, with role-based access control so site staff, engineers, and finance teams only see what's relevant to them. We run regular third-party security audits and support single sign-on on Enterprise plans.",
  },
  {
    question: "Can BuildFlow scale across multiple sites and cities?",
    answer:
      "Yes. BuildFlow is used by firms running anywhere from a single site to dozens across multiple cities. Enterprise plans include portfolio-level dashboards so leadership can compare progress and spend across every active project at once.",
  },
];

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
interface FAQCardProps extends FAQItem {
  index: number;
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------
function FAQCard({ question, answer, index }: FAQCardProps) {
  return (
    <div
      className="
        rounded-2xl bg-white p-7
        shadow-[0_2px_10px_rgba(15,23,42,0.06)]
        ring-1 ring-slate-900/5
        transition-all duration-300 ease-out
        hover:-translate-y-1
        hover:shadow-[0_16px_32px_rgba(15,23,42,0.1)]
      "
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-semibold text-orange-600">
          {String(index + 1).padStart(2, "0")}
        </span>

        <h3 className="text-base font-semibold leading-snug text-slate-900">
          {question}
        </h3>
      </div>

      <p className="mt-3 pl-10 text-sm leading-relaxed text-slate-600">
        {answer}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------
export default function FAQSection() {
  return (
    <section className="bg-slate-50 px-6 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl">
        {/* Heading */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-600">
            BuildFlow
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Frequently Asked Questions
          </h2>

          <p className="mt-3 text-base text-slate-500 sm:text-lg">
            Everything you need to know about running your projects on
            BuildFlow.
          </p>
        </div>

        {/* FAQ Cards */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2">
          {faqs.map((faq, index) => (
            <FAQCard
              key={faq.question}
              index={index}
              {...faq}
            />
          ))}
        </div>
      </div>
    </section>
  );
}