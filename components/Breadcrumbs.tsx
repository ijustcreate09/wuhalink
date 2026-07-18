import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

const Breadcrumbs: React.FC = () => {
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter((x) => x);

  // Don't show breadcrumbs on root path
  if (location.pathname === "/" || pathnames.length === 0) {
    return null;
  }

  return (
    <nav className="mb-5 flex" aria-label="Breadcrumb" id="dynamic-breadcrumbs">
      <ol className="inline-flex items-center space-x-1.5 md:space-x-2 text-[11px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500">
        <li className="inline-flex items-center">
          <Link
            to="/"
            className="inline-flex items-center text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400 transition-colors"
          >
            <Home size={12} className="mr-1.5 text-blue-500" />
            Home
          </Link>
        </li>
        {pathnames.map((value, index) => {
          const to = `/${pathnames.slice(0, index + 1).join("/")}`;
          const isLast = index === pathnames.length - 1;

          // Standardize path labels nicely
          let label = value
            .replace(/-/g, " ")
            .split(" ")
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(" ");

          // Special mappings
          if (value.toLowerCase() === "admin") label = "Admin Portal";
          if (value.toLowerCase() === "driver") label = "Driver Dispatch";
          if (value.toLowerCase() === "order-water") label = "Order Fresh Water";
          if (value.toLowerCase() === "order-waste") label = "Waste Dispatch";
          if (value.toLowerCase() === "woreda-leaderboard") label = "Woreda Cup Leaderboard";

          return (
            <li key={to} className="flex items-center">
              <ChevronRight size={12} className="text-slate-300 dark:text-slate-700 mx-1 shrink-0" />
              {isLast ? (
                <span className="text-slate-800 dark:text-slate-200 font-extrabold truncate max-w-[150px] sm:max-w-xs">
                  {label}
                </span>
              ) : (
                <Link
                  to={to}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate max-w-[100px] sm:max-w-xs"
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
