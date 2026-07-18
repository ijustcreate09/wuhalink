import React from 'react';
import { useApp } from '../../context/AppContext';
import { LayoutDashboard, Users, Map, FileText, Zap, LogOut, Shield, Activity, Bell, AlertTriangle, CheckSquare, Search, Wifi, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PremiumBackground } from '../PremiumBackground';

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { logout, user, orders, userProfiles } = useApp();
  const [globalQuery, setGlobalQuery] = React.useState('');

  const [isOnline, setIsOnline] = React.useState(navigator.onLine);
  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const searchMatches = React.useMemo(() => {
    if (!globalQuery.trim()) return [];
    const q = globalQuery.trim().toLowerCase();
    const results: any[] = [];

    // Search in orders
    const matchedOrders = (orders || []).filter(o => 
      o.id.toLowerCase().includes(q) ||
      (o.clientName && o.clientName.toLowerCase().includes(q)) ||
      (o.driverId && o.driverId.toLowerCase().includes(q)) ||
      (o.creatorId && o.creatorId.toLowerCase().includes(q))
    );

    matchedOrders.slice(0, 4).forEach(o => {
      results.push({
        uniqueId: `order-${o.id}`,
        category: 'Order',
        title: `${o.clientName || 'Abebe Household'} (${o.type})`,
        id: `Order ID: ${o.id}`,
        subtext: o.status,
        rawId: o.id,
        targetTab: 'orders'
      });
    });

    // Search in profiles / accounts
    const profiles = Object.values(userProfiles || {});
    const matchedProfiles = profiles.filter((p: any) => 
      p.id?.toLowerCase().includes(q) ||
      p.name?.toLowerCase().includes(q) ||
      p.phoneNumber?.toLowerCase().includes(q)
    );

    matchedProfiles.slice(0, 4).forEach((p: any) => {
      results.push({
        uniqueId: `user-${p.id}`,
        category: p.type === 'DRIVER' ? 'Driver Account' : 'Consumer Account',
        title: p.name,
        id: `Phone: ${p.phoneNumber || 'N/A'} | ID: ${p.id}`,
        subtext: p.type || 'STANDARD',
        rawId: p.phoneNumber || p.id,
        targetTab: 'users-ops'
      });
    });

    return results;
  }, [globalQuery, orders, userProfiles]);

  const handleMatchClick = (match: any) => {
    localStorage.setItem('admin_search_prefill', match.rawId);
    setActiveTab(match.targetTab);
    setGlobalQuery('');
  };
  const [showNotifications, setShowNotifications] = React.useState(false);
  const [notifications, setNotifications] = React.useState([
    {
      id: 1,
      title: "SLA Breach Alert",
      message: "Order #4E9A22 has been pending for over 15 mins",
      type: "sla",
      targetTab: "orders",
      time: "2 mins ago",
      read: false
    },
    {
      id: 2,
      title: "New Driver Registration",
      message: "Demo Driver applied for verification clearance",
      type: "driver",
      targetTab: "users-ops",
      time: "12 mins ago",
      read: false
    },
    {
      id: 3,
      title: "Active Dispute Raised",
      message: "Client raised dispute on water logistics #12A9B8",
      type: "dispute",
      targetTab: "users-ops",
      time: "45 mins ago",
      read: false
    },
    {
      id: 4,
      title: "PWA System Healthy",
      message: "Node and Firestore synchronization active",
      type: "system",
      targetTab: "dashboard",
      time: "1 hour ago",
      read: true
    }
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleNotificationClick = (n: typeof notifications[0]) => {
    setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, read: true } : item));
    setActiveTab(n.targetTab);
    setShowNotifications(false);
  };

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard & Analytics', icon: LayoutDashboard },
    { id: 'users-ops', label: 'Users & Operations', icon: Users },
    { id: 'orders', label: 'Order Ledger', icon: FileText },
    { id: 'woreda-wars', label: 'Woreda Wars', icon: Activity },
    { id: 'audit', label: 'System Audit Logs', icon: FileText },
    { id: 'blackout', label: 'Blackout Map', icon: Map },
    { id: 'demo', label: 'Simulation', icon: Zap, color: 'text-yellow-400' },
  ];

  return (
    <div className="min-h-screen bg-transparent text-slate-900 dark:text-white flex flex-col font-sans relative overflow-x-hidden">
      <PremiumBackground />
      {/* Header & Horizontal Tab Navigation */}
      <header className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 shadow-sm flex flex-col w-full relative z-10">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 py-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-900 dark:bg-white rounded-xl flex items-center justify-center shadow-sm">
              <Shield className="text-white dark:text-slate-900" size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white leading-none">WuhaLink<span className="text-blue-500">.</span></h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Command Center</p>
            </div>
          </div>

          {/* Universal Global Search Bar */}
          <div className="flex-1 max-w-sm mx-6 hidden md:block relative">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Search Order ID, Driver ID, or Phone..."
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder:text-slate-400"
              />
              {globalQuery && (
                <button 
                  onClick={() => setGlobalQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Search Matches Overlay */}
            {globalQuery.trim() && (
              <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl z-50 overflow-hidden max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in duration-100">
                {searchMatches.length > 0 ? (
                  searchMatches.map((match: any) => (
                    <button
                      key={match.uniqueId}
                      onClick={() => handleMatchClick(match)}
                      className="w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 flex flex-col transition-colors cursor-pointer"
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded tracking-wide ${
                          match.category === 'Order'
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50'
                            : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50'
                        }`}>
                          {match.category}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{match.subtext}</span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white mt-1.5">{match.title}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">{match.id}</p>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-slate-400 font-bold">No matches found</div>
                )}
              </div>
            )}
          </div>

          {/* User & Logout */}
          <div className="flex items-center gap-4">
            {/* Connection Status Pill */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10px] font-black tracking-wide ${
              isOnline 
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
                : "bg-amber-500/10 text-amber-600 dark:text-amber-500 border-amber-500/20 animate-pulse"
            }`}>
              {isOnline ? <Wifi size={13} strokeWidth={2.5} /> : <WifiOff size={13} strokeWidth={2.5} />}
              <span>{isOnline ? "Cloud Connected" : "Local Cached"}</span>
            </div>

            {/* Global Notification Center */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 p-2.5 rounded-xl transition-all duration-200"
                title="Notifications"
              >
                <Bell size={18} strokeWidth={2.5} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-[10px] font-black text-white rounded-full flex items-center justify-center animate-bounce shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3.5 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
                  <div className="px-4 py-2 border-b border-slate-150 dark:border-slate-850 flex justify-between items-center">
                    <p className="font-bold text-slate-900 dark:text-white text-sm">Logistics Alerts</p>
                    <button 
                      onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                      className="text-[10px] font-bold text-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer transition-colors flex gap-2.5 ${!n.read ? 'bg-blue-50/40 dark:bg-blue-950/10' : ''}`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {n.type === 'sla' && <AlertTriangle size={15} className="text-red-500" />}
                          {n.type === 'driver' && <Users size={15} className="text-emerald-500" />}
                          {n.type === 'dispute' && <Shield size={15} className="text-amber-500" />}
                          {n.type === 'system' && <CheckSquare size={15} className="text-blue-500" />}
                        </div>
                        <div className="flex-1 text-left">
                          <p className={`text-xs ${!n.read ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-500 dark:text-slate-400'}`}>
                            {n.title}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                          <span className="text-[9px] text-slate-400 font-mono mt-1 block">
                            {n.time}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-3 mr-2">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900 dark:text-white leading-none">{user?.name}</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">Super Admin</p>
              </div>
              <Link to="/profile">
                <img 
                     src={user?.profilePicture || `https://api.dicebear.com/9.x/avataaars/svg?seed=${user?.id || 'profile'}`} 
                     alt="Profile" 
                     className="w-10 h-10 rounded-full border-2 border-slate-200 dark:border-slate-700 bg-slate-100 object-cover"
                />
              </Link>
            </div>
            <button 
              onClick={logout}
              className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 dark:bg-slate-800 dark:hover:bg-red-900/30 dark:text-slate-400 dark:hover:text-red-400 p-2.5 sm:px-4 rounded-xl transition-colors font-bold text-sm"
              title="Logout"
            >
              <LogOut size={16} strokeWidth={2.5} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Horizontal Tab Navigation */}
        <div className="w-full px-2 sm:px-4 lg:px-6 pb-2 pt-2 border-t border-slate-100 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/50">
          <nav className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
            {menuItems.map(item => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex-1 sm:flex-none flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl transition-all duration-200 font-bold text-xs sm:text-sm relative group overflow-hidden ${
                    isActive 
                       ? 'text-slate-900 dark:text-white bg-white dark:bg-slate-800 shadow-sm border border-slate-200/50 dark:border-slate-700/50' 
                       : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-white border border-transparent'
                  }`}
                  style={{ minWidth: 'max-content' }}
                >
                  <Icon size={16} className={`${isActive ? (item.color || 'text-blue-500') : 'text-slate-400 group-hover:text-slate-500 dark:group-hover:text-slate-300'}`} strokeWidth={isActive ? 2.5 : 2} />
                  <span className="hidden md:inline whitespace-nowrap z-10">{item.label}</span>
                  <span className="inline md:hidden whitespace-nowrap z-10 text-[10px]">{item.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 flex flex-col items-center relative z-10">
        <div className="w-full animate-in fade-in duration-300">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;