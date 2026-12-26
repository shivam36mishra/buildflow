function Navbar() {
  return (
    <nav className="py-5 border-b">
       <div className="container mx-auto flex items-center justify-between px-8">
        <div>
          <h2 className="text-2xl font-bold text-blue-600">
            🏗️ BuildFlow
          </h2>
        </div>

      <div className="flex items-center gap-8">
        <a href="#">Features</a>
        <a href="#">Pricing</a>
        <a href="#">About</a>
      </div>

      <div className="flex items-center gap-4">
          <button className="text-gray-700 hover:text-blue-600">
              Login
          </button>

          <button className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700">
              Get Started
          </button>
      </div>
      </div>
    </nav>
  );
}

export default Navbar;