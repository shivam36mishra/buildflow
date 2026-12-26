export default function StatsSection() {
  const stats = [
  {
    icon: "🏗️",
    number: "500+",
    label: "Projects",
  },
  {
    icon: "👷",
    number: "1200+",
    label: "Workers",
  },
  {
    icon: "📈",
    number: "98%",
    label: "Success Rate",
  },
];

  return (
    <section className="py-24 bg-gray-50">
      <div className="container mx-auto px-8">
        {/* Heading */}
        <h2 className="text-center text-4xl font-bold">
          Our Impact
        </h2>

        <p className="mt-4 text-center text-lg text-gray-600 max-w-2xl mx-auto">
          Trusted by construction teams worldwide
        </p>

        {/* Stats Cards */}
        <div className="mt-16 grid grid-cols-3 gap-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="rounded-xl bg-white p-8 shadow-md text-center transition-all duration-300 hover:shadow-xl hover:-translate-y-2"
            >
              <div className="text-5xl mb-4">
                {stat.icon}
              </div>
              <h3 className="text-5xl font-bold text-blue-600">
                {stat.number}
              </h3>

              <p className="mt-4 text-lg text-gray-600">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}