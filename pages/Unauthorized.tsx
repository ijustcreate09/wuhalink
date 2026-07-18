import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { UserType } from "../types";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import { motion } from "motion/react";

const Unauthorized: React.FC = () => {
  const { user } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const handleReturn = () => {
    if (!user) {
      navigate("/");
      return;
    }

    switch (user.type) {
      case UserType.ADMIN:
        navigate("/admin");
        break;
      case UserType.DRIVER:
        navigate("/driver");
        break;
      default:
        navigate("/");
        break;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center px-4 py-12" id="unauthorized-page">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xl text-center relative overflow-hidden"
      >
        {/* Decorative alert background ring */}
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-rose-500 to-amber-500"></div>

        <div className="flex justify-center mb-6">
          <div className="p-4 bg-rose-50 dark:bg-rose-950/30 rounded-full text-rose-500 dark:text-rose-400 border border-rose-100 dark:border-rose-900/40">
            <ShieldAlert size={48} className="animate-pulse" />
          </div>
        </div>

        <h1 className="text-2xl font-black text-slate-900 dark:text-white font-display tracking-tight mb-2">
          Access Restricted
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed mb-6">
          You don't have sufficient administrative or logistic credentials to view this area.
          If this is an error, please log out and re-verify your secure credentials.
        </p>

        {location.state?.from && (
          <div className="bg-slate-50 dark:bg-slate-950/40 rounded-xl p-3 border border-slate-200/50 dark:border-slate-800/80 mb-6 font-mono text-[10px] text-slate-400 truncate text-left">
            <span className="font-bold uppercase text-slate-500">Target path:</span> {location.state.from.pathname}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={handleReturn}
            className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blue-500/15 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Home size={14} />
            Back to Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default Unauthorized;
