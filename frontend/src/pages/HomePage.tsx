import { Link } from "react-router-dom";
import stockflowLogo from "../assets/stockflow.png";

function HomePage() {
  return (
    <>
      {/* Main Content */}
      <main className="min-h-screen bg-slate-50 flex flex-col justify-between text-slate-800 selection:bg-blue-100 selection:text-blue-700 pt-22 lg:pt-4">
        <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 text-center">
          {/* Hero Logo */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl shadow-sm border border-slate-200/80 mb-5 sm:mb-6">
            <img
              src={stockflowLogo}
              alt="StockFlow Logo"
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain"
            />
          </div>

          {/* Hero Heading */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight mb-3 max-w-2xl">
            Manage Stock & Orders{" "}
            <span className="text-blue-600 block sm:inline">Faster</span>
          </h1>

          <p className="text-slate-500 max-w-md sm:max-w-lg text-sm sm:text-base lg:text-lg leading-relaxed mb-8 sm:mb-10 px-2">
            Select a module below to track product availability or process
            incoming orders.
          </p>

          {/* Navigation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 w-full max-w-2xl text-left">
            {/* Card Product */}
            <Link
              to="/product"
              className="group bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-500 active:scale-[0.99] transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between md:block mb-3 sm:mb-4">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                  </div>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  Products
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  View your item catalog, add new products, and update warehouse
                  stock levels.
                </p>
              </div>

              <div className="mt-5 sm:mt-6 pt-3 border-t border-slate-100 flex items-center text-xs sm:text-sm font-semibold text-blue-600">
                Go to Products
                <span className="ml-1.5 group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </div>
            </Link>

            {/* Card Order */}
            <Link
              to="/order"
              className="group bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-emerald-500 active:scale-[0.99] transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between md:block mb-3 sm:mb-4">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                      />
                    </svg>
                  </div>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  Orders
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Record outgoing transactions, monitor order history, and track
                  fulfillment status.
                </p>
              </div>

              <div className="mt-5 sm:mt-6 pt-3 border-t border-slate-100 flex items-center text-xs sm:text-sm font-semibold text-emerald-600">
                Go to Orders
                <span className="ml-1.5 group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </div>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export default HomePage;
