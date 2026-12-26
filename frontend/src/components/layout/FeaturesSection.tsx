export default function FeaturesSection() {
  const features = [
    {
      icon: "🤖",
      title: "AI Project Management",
      description: "Manage projects with AI."
    },
    {
      icon: "📊",
      title: "Live Progress",
      description: "Track every task."
    },
    {
      icon: "👷",
      title: "Workers",
      description: "Manage your workforce efficiently."
    },
    {
      icon: "💰",
      title: "Budget Tracking",
      description: "Monitor project expenses in real time."
    },
    {
      icon: "📅",
      title: "Smart Scheduling",
      description: "Plan deadlines and milestones with ease."
    },
    {
      icon: "📄",
      title: "Reports",
      description: "Generate AI-powered project reports."
    }
  ];

  return (
    <section className="py-24 bg-gray-50">
      <div className="container mx-auto px-8">

        {/* Heading */}
        <h2 className="text-center text-4xl font-bold">
          Powerful Features
        </h2>

        <p className="mt-4 text-center text-lg text-gray-600 max-w-2xl mx-auto">
          Everything you need to manage construction projects smarter.
        </p>

        {/* Feature Cards */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

          {features.map((feature, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 bg-white p-8 shadow-lg hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 cursor-pointer"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-3xl">
                {feature.icon}
              </div>
              <h3 className="mt-4 text-xl font-bold text-gray-900">
                {feature.title}
              </h3>

              <p className="mt-3 text-gray-600 leading-7">
                {feature.description}
              </p>
            </div>
          ))}

        </div>

      </div>
    </section>
  );
}