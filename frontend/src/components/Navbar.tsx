import stockflowLogo from "../assets/stockflow.png";
import { Link, useLocation } from "react-router-dom";

const NAV_ITEMS = [
  { path: "/", label: "Home" },
  { path: "/product", label: "Products" },
  { path: "/order", label: "Orders" },
];

export function Navbar() {
  const { pathname } = useLocation();

  const isItemActive = (path: string) => {
    if (path === "/") return pathname === "/";
    return pathname.startsWith(path);
  };

  return (
    <>
      <header className="fixed top-0 z-20 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-3 gap-x-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2.5 group">
              <img
                src={stockflowLogo}
                alt="StockFlow Logo"
                className="w-8 h-8 sm:w-9 sm:h-9 object-contain transition-transform duration-200 group-hover:scale-105"
              />
              <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                StockFlow
              </span>
            </Link>

            {/* Desktop & Tablet Nav */}
            <nav className="hidden sm:flex items-center ml-4 lg:ml-6">
              {NAV_ITEMS.map((item) => {
                const active = isItemActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`text-sm lg:text-base px-4 py-1 border-s border-slate-200 transition-colors ${
                      active
                        ? "font-semibold text-blue-600"
                        : "font-medium text-slate-600 hover:text-blue-600"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <span className="text-[11px] sm:text-xs font-medium px-2.5 sm:px-3 py-1 rounded-full bg-blue-50 text-blue-600 border border-blue-100 whitespace-nowrap">
            Inventory v1.0
          </span>

          {/* Mobile Nav */}
          <nav className="flex sm:hidden w-full items-center gap-2 pt-2.5 border-t border-slate-100">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex-1 text-center text-xs py-1.5 rounded-lg transition-colors ${
                    active
                      ? "font-semibold bg-blue-50 text-blue-600"
                      : "font-medium text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
}

export default Navbar;
