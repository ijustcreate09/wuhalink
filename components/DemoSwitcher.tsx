import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { UserType } from "../types";
import { Key, Shield, Building, Truck, User, ChevronUp, ChevronDown } from "lucide-react";

export const DemoSwitcher: React.FC = () => {
  const { login, logout, user, showToast } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const demoAccounts = [
    {
      role: "System Admin",
      type: UserType.ADMIN,
      phone: "0000",
      pass: "admin",
      icon: Shield,
      color: "from-rose-500 to-red-600 text-rose-500",
      desc: "Order ledger, user hub, verification center, monthly analytics"
    },
    {
      role: "B2B Institution (City Hospital)",
      type: UserType.INSTITUTION,
      phone: "0911000002",
      pass: "1234",
      icon: Building,
      color: "from-purple-500 to-indigo-600 text-purple-500",
      desc: "Multi-branch dispatch, statements ledger, custom billing"
    },
    {
      role: "Active Driver",
      type: UserType.DRIVER,
      phone: "0911000001",
      pass: "1234",
      icon: Truck,
      color: "from-emerald-500 to-teal-600 text-emerald-500",
      desc: "Job cards, active branch maps, offline sync, earnings logs"
    },
    {
      role: "Standard User",
      type: UserType.STANDARD,
      phone: "0911000003",
      pass: "1234",
      icon: User,
      color: "from-blue-500 to-cyan-600 text-blue-500",
      desc: "Water/waste order wizard, basic dashboard, track dispatches"
    }
  ];

  const handleQuickLogin = async (phone: string, pass: string, type: UserType, roleName: string) => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    showToast(`Switching to ${roleName}...`, "info");
    
    try {
      // Clean previous session completely
      logout();
      
      // Delay slightly for session cleanup
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Authenticate
      const result = await login(phone, pass, type);
      if (result.success) {
        showToast(`Successfully logged in as ${roleName}!`, "success");
        // Force the hash to reset to / to ensure clean layout loading
        window.location.hash = "/";
        window.location.reload();
      } else {
        showToast(`Login failed: ${result.error}`, "error");
      }
    } catch (err) {
      console.error(err);
      showToast("An error occurred during fast role switching.", "error");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] font-sans" id="demo-role-switcher">
      <div className={`bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md border border-slate-800/80 rounded-2xl shadow-2xl transition-all duration-300 overflow-hidden ${isOpen ? 'w-80 max-h-[460px] p-4' : 'w-48 p-1.5'}`}>
        
        {/* Header / Toggle Button */}
        <button 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-slate-200 hover:text-white font-extrabold text-xs tracking-wider uppercase transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5">
            <Key size={14} className="text-amber-500 animate-pulse" />
            <span>Demo Roles</span>
          </div>
          {isOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>

        {isOpen && (
          <div className="mt-3 space-y-2.5 animate-fadeIn">
            <div className="text-[10px] text-slate-400 font-medium pb-1.5 border-b border-slate-800">
              Select any profile to log in instantly and inspect specific dashboard features:
            </div>

            <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
              {demoAccounts.map((account) => {
                const Icon = account.icon;
                const isActive = user?.phoneNumber === account.phone || (account.phone === "0000" && user?.type === UserType.ADMIN);
                
                return (
                  <button
                    key={account.phone}
                    disabled={isLoggingIn}
                    onClick={() => handleQuickLogin(account.phone, account.pass, account.type, account.role)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all flex gap-2.5 items-start cursor-pointer ${
                      isActive 
                        ? 'bg-slate-800 border-amber-500/50 shadow-md shadow-amber-500/5' 
                        : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800/70 hover:border-slate-700/60'
                    }`}
                  >
                    <div className={`p-1.5 bg-slate-900/80 rounded-lg shrink-0 mt-0.5 ${isActive ? 'border border-amber-500/30' : ''}`}>
                      <Icon size={14} className={account.color} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-black text-slate-100 truncate block">
                          {account.role}
                        </span>
                        {isActive && (
                          <span className="text-[8px] font-black text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded-md uppercase tracking-widest shrink-0">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] text-slate-400 font-semibold leading-relaxed mt-0.5">
                        {account.desc}
                      </p>
                      <div className="font-mono text-[8px] text-slate-500 mt-1">
                        Phone: {account.phone} • Pass: {account.pass}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {user && (
              <button
                onClick={() => {
                  logout();
                  window.location.hash = "/";
                  window.location.reload();
                }}
                className="w-full py-1.5 bg-slate-800/80 hover:bg-rose-950/20 text-rose-400 hover:text-rose-300 border border-slate-800 hover:border-rose-900/30 text-[10px] font-black rounded-lg transition-all cursor-pointer text-center uppercase tracking-wider"
              >
                Log Out Current Session
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default DemoSwitcher;
