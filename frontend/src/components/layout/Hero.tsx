
export default function Hero() {
  return (
    <section className="min-h-[85vh] flex items-center mt-6">
        <div className="container mx-auto flex items-center justify-between px-8">
            <div className="w-1/2">
                <h2 className="inline-block rounded-full bg-blue-500 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white">
                  AI Powered Construction Platform
                </h2>
                <h1 className="text-6xl font-bold leading-tight">Build Smarter
                    <br/>
                Deliver Faster
                <br/>
                Manage Every Project with AI</h1>
                <p className="text-gray-600 text-lg mt-6 max-w-xl">BuildFlow helps construction teams manage projects, track progress, assign tasks, and collaborate using AI-powered workflows</p>
                <div className="flex gap-4 mt-8">
                <button className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700">Get Started</button>
                <button className="border border-gray-400 px-6 py-3 rounded-lg hover:bg-gray-100">Book Demo</button>
                </div>

            </div>
            <div className="w-1/2 flex justify-center">
            <div className="w-96 rounded-2xl border bg-white shadow-xl p-8">

            <h3 className="text-xl font-semibold mb-6">
                📊 Project Overview
            </h3>

            <p className="text-sm text-gray-600 mb-2">
                Progress
            </p>

            <div className="w-full h-3 bg-gray-200 rounded-full">
                <div className="h-3 w-[92%] bg-blue-600 rounded-full"></div>
            </div>

            <p className="text-right text-sm text-gray-600 mt-2">
                92%
            </p>

            <div className="mt-8 space-y-4">

                <div className="flex justify-between">
                <span>📁 Active Projects</span>
                <span className="font-semibold">12</span>
                </div>

             <div className="flex justify-between">
                <span>👷 Workers</span>
                <span className="font-semibold">48</span>
                </div>

                <div className="flex justify-between">
                <span>✅ Completed</span>
                <span className="font-semibold">92%</span>
                </div>
            </div>
            </div>
        </div>
        </div>

    </section>
  );
}