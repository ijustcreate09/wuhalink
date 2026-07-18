import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { Link, useLocation } from 'react-router-dom';
import { Home, Droplet, Truck, Settings } from 'lucide-react';
import { motion } from 'motion/react';
import Breadcrumbs from './Breadcrumbs';
import { PremiumBackground } from './PremiumBackground';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isOnline, language, user } = useApp();
  const location = useLocation();
  const t = TRANSLATIONS[language];

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const navItems = [
    { path: '/', label: t.dashboard, icon: Home },
    { path: '/order-water', label: t.water, icon: Droplet },
    { path: '/order-waste', label: t.waste, icon: Truck },
    { path: '/settings', label: t.settings, icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col pb-28 bg-transparent relative">
      {/* Premium Glassmorphic Background */}
      <PremiumBackground />

      {/* Header with glassmorphism */}
      <header className="fixed top-0 w-full z-50 bg-white/60 dark:bg-slate-950/60 backdrop-blur-md border-b border-slate-200/40 dark:border-slate-800/40 px-4 py-3.5 flex justify-between items-center transition-colors">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md shadow-blue-500/20">
            <Droplet className="text-white animate-pulse" size={20} />
          </div>
          <h1 className="text-xl font-black font-display tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-400 dark:to-indigo-300">
            WuhaLink
          </h1>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Connection Monitor with dynamic badge styling */}
          <div className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition-all duration-300 ${
            isOnline 
              ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30' 
              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30'
          }`}>
             <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'} animate-pulse`} />
             <span className="hidden sm:inline">
               {isOnline ? 'Online' : 'Offline'}
             </span>
          </div>

          <Link to="/profile" className="relative group transition-transform active:scale-95">
             <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full blur opacity-30 group-hover:opacity-65 transition-opacity" />
             <img src={user?.profilePicture || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user?.id || 'profile'}`} alt="Profile" className="relative w-9 h-9 rounded-full border border-white dark:border-slate-850 shadow-md object-cover" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mt-20 px-4 sm:px-6 lg:px-8 py-2 flex-grow max-w-[1600px] mx-auto w-full">
        <Breadcrumbs />
        {children}
      </main>

      {/* Floating Pill Bottom Navigation */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-50">
        <nav className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border border-slate-200/50 dark:border-slate-800/60 py-2.5 px-3 flex justify-around items-center rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.3)] transition-all">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            return (
              <Link 
                key={item.path} 
                to={item.path} 
                className="relative py-2 px-4 flex flex-col items-center justify-center transition-all"
              >
                {isActive && (
                  <motion.div 
                    layoutId="activeTabGlow"
                    className="absolute inset-0 bg-blue-500/10 dark:bg-blue-400/10 rounded-xl -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                
                <Icon 
                  size={22} 
                  className={`transition-transform duration-200 ${
                    isActive 
                      ? 'text-blue-600 dark:text-blue-400 scale-110' 
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`} 
                />
                <span className={`text-[10px] mt-1.5 font-semibold tracking-wide transition-all duration-200 ${
                  isActive 
                    ? 'text-blue-600 dark:text-blue-400 font-bold' 
                    : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default Layout;