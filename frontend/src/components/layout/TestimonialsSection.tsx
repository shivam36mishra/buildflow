interface Testimonial {
  name: string;
  role: string;
  company: string;
  review: string;
  rating: number;
  avatar: string;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------
const testimonials: Testimonial[] = [
  {
    name: "Rajesh Patil",
    role: "Managing Director",
    company: "Patil Infra Projects",
    review:
      "BuildFlow brought every one of our sites onto a single dashboard. Delays that used to surface weeks late now show up the same day.",
    rating: 5,
    avatar: "🧑🏽‍💼",
  },
  {
    name: "Ananya Krishnan",
    role: "Site Operations Head",
    company: "Krishnan Builders",
    review:
      "Material tracking and vendor billing finally live in one place. Our procurement team saves close to ten hours every week.",
    rating: 5,
    avatar: "👩🏽‍💼",
  },
  {
    name: "Vikram Shah",
    role: "Project Manager",
    company: "Shah Constructions Pvt Ltd",
    review:
      "The Gantt view alone justified the switch. Handover to sub-contractors is smoother and disputes over scope have dropped sharply.",
    rating: 5,
    avatar: "👨🏽‍🔧",
  },
  {
    name: "Meera Nair",
    role: "Finance Controller",
    company: "Nair & Sons Developers",
    review:
      "Invoice approvals that took days over email now clear in hours. BuildFlow's audit trail has made our quarterly reviews painless.",
    rating: 5,
    avatar: "👩🏽‍💻",
  },
  {
    name: "Arjun Deshmukh",
    role: "Founder",
    company: "Deshmukh Realty Group",
    review:
      "We run twelve active sites across three cities. BuildFlow is the only tool that gives us one honest picture of all of them.",
    rating: 5,
    avatar: "🧑🏽‍💼",
  },
  {
    name: "Priya Iyer",
    role: "Civil Engineer",
    company: "Iyer & Associates",
    review:
      "Daily progress logging used to be a chore. The mobile flow is fast enough that our site supervisors actually keep it updated.",
    rating: 5,
    avatar: "👩🏽‍🔧",
  },
];

// ---------------------------------------------------------------------------
// Star Rating
// ---------------------------------------------------------------------------
function StarRating({ rating }: { rating: number }) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          className={`h-4 w-4 ${
            i < rating ? "fill-amber-400" : "fill-slate-200"
          }`}
          aria-hidden="true"
        >
          <path d="M10 1.5l2.6 5.27 5.82.85-4.21 4.1.99 5.8L10 14.9l-5.2 2.73.99-5.8-4.21-4.1 5.82-.85z" />
        </svg>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------
function TestimonialCard({
  name,
  role,
  company,
  review,
  rating,
  avatar,
}: Testimonial) {
  return (
    <div
      className="
        group relative flex h-full flex-col justify-between
        rounded-2xl bg-white p-7
        shadow-[0_2px_10px_rgba(15,23,42,0.06)]
        ring-1 ring-slate-900/5
        transition-all duration-300 ease-out
        hover:-translate-y-1.5 hover:shadow-[0_20px_40px_rgba(15,23,42,0.12)]
      "
    >
      {/* Accent Corner */}
      <span
        className="absolute right-0 top-0 h-8 w-8 rounded-tr-2xl rounded-bl-2xl bg-orange-500/10 transition-colors duration-300 group-hover:bg-orange-500/20"
        aria-hidden="true"
      />

      <div>
        <StarRating rating={rating} />

        <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
          “{review}”
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl">
          <span role="img" aria-label={`${name} avatar`}>
            {avatar}
          </span>
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {name}
          </p>

          <p className="truncate text-xs text-slate-500">
            {role} · {company}
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section
// ---------------------------------------------------------------------------
export default function TestimonialsSection() {
  return (
    <section className="bg-slate-50 px-6 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-orange-600">
            BuildFlow
          </span>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            What Our Clients Say
          </h2>

          <p className="mt-3 text-base text-slate-500 sm:text-lg">
            Trusted by construction companies across India.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <TestimonialCard
              key={`${testimonial.name}-${testimonial.company}`}
              {...testimonial}
            />
          ))}
        </div>
      </div>
    </section>
  );
}