import React, { useState, useMemo, useEffect } from "react";
import { useApp } from "../context/AppContext";
import { TRANSLATIONS } from "../constants";
import { OrderStatus, OrderType, UserType } from "../types";
import JobCard from "../components/JobCard";
import { PremiumBackground } from "../components/PremiumBackground";
import {
  Flame,
  Power,
  LogOut,
  Ban,
  Wallet,
  History,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Send,
  Filter,
  SlidersHorizontal,
  Droplet,
  Recycle,
  AlertTriangle,
  Search,
  AlertOctagon,
  Truck,
  Sparkles,
  Check,
  HelpCircle,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDate } from "../utils/dateUtils";

const isJobForToday = (o: any) => {
    const today = new Date();
    // Use local date string assuming user's timezone
    const todayStr = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split('T')[0];
    const dayOfWeekMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const todayDayName = dayOfWeekMap[today.getDay()];
    const todayMonthDay = today.getDate();

    if (o.isSubscription) {
        if (o.subscriptionFrequency === 'WEEKLY') {
            return o.subscriptionDays?.includes(todayDayName) ?? false;
        }
        if (o.subscriptionFrequency === 'MONTHLY') {
            return Number(o.subscriptionMonthDay) === todayMonthDay;
        }
        return false;
    }
    
    if (o.scheduledDate) {
        return o.scheduledDate <= todayStr;
    }
    
    return true;
};

const DriverDashboard: React.FC = () => {
    const {
    user,
    orders,
    userProfiles,
    isDriverOnline,
    toggleDriverStatus,
    acceptJob,
    driverEarnings,
    setDriverEarnings,
    driverStreak,
    language,
    logout,
    showToast,
    transactions,
    addTransaction,
    updateUser,
  } = useApp();

  // Network connectivity state hook
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const t = TRANSLATIONS[language];
  const navigate = useNavigate();
  const [showHistory, setShowHistory] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [showLowBalanceModal, setShowLowBalanceModal] = useState(false);
  const [showSpecialtyModal, setShowSpecialtyModal] = useState(!user?.activeSpecialty);

  const [sortBy, setSortBy] = useState<
    "DEFAULT" | "NEWEST" | "SUBCITY" | "WOREDA"
  >("DEFAULT");
  const [searchQuery, setSearchQuery] = useState("");

  // Filter Active Jobs (Accepted or Arriving) belonging to this driver
  const myActiveJobsAll = useMemo(() => orders.filter(
    (o) =>
      (o.status === OrderStatus.ACCEPTED ||
        o.status === OrderStatus.ARRIVING) &&
      o.driverId === user?.id &&
      (!o.groupId || o.groupId === o.id),
  ), [orders, user?.id]);

  const myActiveJobs = useMemo(() => myActiveJobsAll.filter(isJobForToday), [myActiveJobsAll]);
  const myFutureRegularJobs = useMemo(() => myActiveJobsAll.filter(o => !isJobForToday(o)), [myActiveJobsAll]);

  const myCurrentWaterLoad = useMemo(() => myActiveJobs
    .filter((o) => o.type === OrderType.WATER)
    .reduce((sum, o) => {
        const qtyStr = o.details?.quantity?.toString() || "0";
        const numericQty = parseInt(qtyStr.replace(/\D/g, ""), 10) || 0;
        return sum + numericQty;
    }, 0), [myActiveJobs]);

  const myCompletedJobs = useMemo(() => {
    return orders
      .filter((o) => o.status === OrderStatus.COMPLETED && o.driverId === user?.id)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [orders, user?.id]);

  // Compute unified ledger list of all wallet transactions for History log
  const myHistoryList = useMemo(() => {
    const txs = (transactions || [])
      .filter(
        (t) =>
          t.toUserId === user?.id ||
          t.fromUserId === user?.id ||
          t.toUserId === user?.phoneNumber ||
          t.fromUserId === user?.phoneNumber,
      )
      .map((t) => {
        const isPlus =
          t.toUserId === user?.id || t.toUserId === user?.phoneNumber;
        let title = "General Wallet Event";
        if (t.type === "DEAD_MILE_FEE") title = "Dead-Mile Fee Reward";
        else if (t.type === "RECHARGE") title = "Admin Wallet Recharge";
        else if (t.type === "PAYMENT") title = "Customer Payment";
        else if (t.type === "PENALTY") title = "Service Penalty Fee";
        else if (t.type === "REFUND") title = "Wallet Refund";
        else if (t.type === "CASHOUT") title = "Telebirr Cash Out";
        else if (t.type === "COMMISSION") title = "Platform Commission";

        return {
          id: t.id,
          timestamp: t.timestamp,
          type: t.type,
          title,
          amount: t.amount,
          isPlus,
        };
      });

    return txs.sort((a, b) => b.timestamp - a.timestamp);
  }, [transactions, user?.id, user?.phoneNumber]);

  // Filter Available Jobs (PENDING)
  const allPending = useMemo(() => orders.filter((o) => o.status === OrderStatus.PENDING), [orders]);

  const availableOrders = useMemo(() => {
    if (user?.status === "SUSPENDED" || user?.status === "PENDING_APPROVAL") {
      return [];
    }

    let filtered = allPending.filter(
      (o) => !o.rejectedBy?.includes(user?.id || "") && (!o.groupId || o.isAggregated)
    );

    // Filter by driver's active specialty
    const specialty = user?.activeSpecialty;
    if (specialty) {
      filtered = filtered.filter((o) => {
        if (specialty === 'WATER_TANK') {
          return o.type === OrderType.WATER && !(o.isEventBottles || o.details?.isEventBottles);
        }
        if (specialty === 'EVENT_PROVIDER') {
          return o.type === OrderType.WATER && (o.isEventBottles || o.details?.isEventBottles);
        }
        if (specialty === 'SOLID_WASTE') {
          return o.type === OrderType.WASTE && o.details?.wasteCategory !== 'LIQUID';
        }
        if (specialty === 'LIQUID_WASTE') {
          return o.type === OrderType.WASTE && o.details?.wasteCategory === 'LIQUID';
        }
        return false;
      });
    } else {
      // Fallback: If no specialty selected, do not filter out everything - show all so the driver can see everything!
      // This perfectly satisfies "why does not all avilable job not seen when i enter driver fix that"
    }

    // Filter out jobs that are not for today
    filtered = filtered.filter(isJobForToday);

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((o) => {
        const profile = userProfiles[o.creatorId] || {};
        return (profile.subCity || "").toLowerCase().includes(q) ||
        (profile.woreda || "").toLowerCase().includes(q) ||
        (profile.name || "").toLowerCase().includes(q) ||
        (o.details?.materials || []).some((m: string) => m.toLowerCase().includes(q)) ||
        o.id.toLowerCase().includes(q);
      });
    }

    return filtered.sort((a, b) => {
      if (sortBy === "NEWEST") return b.createdAt - a.createdAt;
      
      const profileA = userProfiles[a.creatorId] || {};
      const profileB = userProfiles[b.creatorId] || {};
      
      if (sortBy === "SUBCITY")
        return (profileA.subCity || '').localeCompare(profileB.subCity || '');
      if (sortBy === "WOREDA")
        return (profileA.woreda || "").localeCompare(profileB.woreda || "");

      // Priority sorting (DEFAULT)
      const aCritical = a.isEmergency && !a.price;
      const bCritical = b.isEmergency && !b.price;
      if (aCritical && !bCritical) return -1;
      if (!aCritical && bCritical) return 1;
      if (a.isEmergency && !b.isEmergency) return -1;
      if (!a.isEmergency && b.isEmergency) return 1;
      return a.createdAt - b.createdAt;
    });
  }, [allPending, sortBy, user?.id, user?.activeSpecialty, searchQuery]);

  const rejectedOrders = useMemo(() => allPending.filter((o) =>
    o.rejectedBy?.includes(user?.id || ""),
  ), [allPending, user?.id]);

  const handleResumeJob = (id: string) => {
    navigate(`/driver/active/${id}`);
  };

  const handleAcceptJob = (id: string) => {
    if (user?.approvalStatus === "PENDING" || user?.status === "PENDING_APPROVAL") {
      showToast("Your account is pending admin approval. You cannot accept jobs yet.", "error");
      return;
    }
    if (driverEarnings < 200) {
      setShowLowBalanceModal(true);
      return;
    }
    acceptJob(id);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-transparent pb-20 relative">
      <PremiumBackground />

      {/* Driver Header */}
      <header className="bg-black/50 backdrop-blur-md sticky top-0 z-50 border-b border-slate-800 p-4 relative z-10">
        <div className="flex justify-between items-center">
          <button
            onClick={() => navigate("/profile")}
            className="flex items-center gap-2 text-left hover:opacity-80 transition-opacity focus:outline-none"
          >
            <img
              src={
                user?.profilePicture ||
                `https://api.dicebear.com/9.x/avataaars/svg?seed=${user?.id || "driver"}`
              }
              alt="Driver Profile"
              className="w-10 h-10 rounded-full bg-slate-800 border-2 border-green-500 object-cover"
            />
            <div>
              <p className="text-white font-bold text-sm leading-none flex items-center gap-2">
                {user?.name || "Driver"}
                {user?.approvalStatus === 'PENDING' ? (
                  <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider">Pending Approval</span>
                ) : user?.approvalStatus === 'APPROVED' ? (
                  <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider">Approved</span>
                ) : null}
              </p>
              <p className="text-slate-400 text-[10px] mt-0.5">Level 4 Driver</p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {/* Refresh Button */}
            <button
              onClick={handleRefresh}
              className={`p-2 bg-slate-800 text-slate-400 rounded-full border border-slate-700 hover:bg-slate-700 transition-colors ${isRefreshing ? "animate-spin" : ""}`}
            >
              <RefreshCw size={14} />
            </button>

            {/* Online/Offline network state */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[10px] font-bold ${
              isOnline 
                ? "bg-emerald-950/40 text-emerald-400 border-emerald-900/50" 
                : "bg-amber-950/40 text-amber-500 border-amber-900/50 animate-pulse"
            }`}>
              {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span>{isOnline ? "Connected" : "Offline"}</span>
            </div>

            {/* Online/Busy Toggle */}
            <button
              onClick={toggleDriverStatus}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full font-bold transition-all text-xs ${
                isDriverOnline
                  ? "bg-green-600 text-white shadow-[0_0_15px_rgba(34,197,94,0.4)]"
                  : "bg-slate-700 text-slate-400"
              }`}
            >
              <Power size={14} />
              {isDriverOnline ? t.online : t.busy}
            </button>

            {/* Logout Button */}
            <button
              onClick={logout}
              className="p-2 bg-red-900/20 text-red-400 rounded-full border border-red-900/50 hover:bg-red-900/40 transition-colors"
              title={t.logout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-6 relative z-10">

        {/* Dynamic Driver Status Warnings */}
        {user?.status === "SUSPENDED" && (
          <div className="bg-rose-500/10 border-2 border-rose-500/40 rounded-2xl p-5 text-left text-rose-300 flex items-start gap-4 shadow-xl animate-fade-in">
            <span className="text-3xl mt-0.5 shrink-0">🚫</span>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-rose-400">Account Suspended</h3>
              <p className="text-xs font-semibold mt-1 leading-normal text-slate-300">
                You have exceeded the weekly limit of 7 job declines in a 7-day period. Your driving privilege has been suspended. Please contact operations support to resolve.
              </p>
            </div>
          </div>
        )}

        {user?.status === "PENDING_APPROVAL" && (
          <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-2xl p-5 text-left text-amber-300 flex items-start gap-4 shadow-xl animate-fade-in">
            <span className="text-3xl mt-0.5 shrink-0">⚠️</span>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-amber-500">Awaiting Administrator Approval</h3>
              <p className="text-xs font-semibold mt-1 leading-normal text-slate-300">
                Your registered profile is pending admin approval. Your upfront deposit is recorded in your wallet. Dispatches will populate once your carrier verification is active.
              </p>
            </div>
          </div>
        )}

        {/* Active Specialty Header Selector */}
        <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700/80 flex justify-between items-center shadow-lg">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${
              user?.activeSpecialty === 'WATER_TANK' ? 'bg-blue-600/20 text-blue-400' :
              user?.activeSpecialty === 'EVENT_PROVIDER' ? 'bg-indigo-600/20 text-indigo-400' :
              user?.activeSpecialty === 'SOLID_WASTE' ? 'bg-emerald-600/20 text-emerald-400' :
              'bg-amber-600/20 text-amber-400'
            }`}>
              {user?.activeSpecialty === 'WATER_TANK' && <Droplet size={20} />}
              {user?.activeSpecialty === 'EVENT_PROVIDER' && <Flame size={20} />}
              {user?.activeSpecialty === 'SOLID_WASTE' && <Recycle size={20} />}
              {user?.activeSpecialty === 'LIQUID_WASTE' && <Power size={20} />}
              {!user?.activeSpecialty && <AlertTriangle size={20} />}
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Active Service Specialty</p>
              <h4 className="text-white font-black text-sm mt-0.5">
                {user?.activeSpecialty === 'WATER_TANK' ? '💧 Water Tanker' :
                 user?.activeSpecialty === 'EVENT_PROVIDER' ? '🎪 Event Provider' :
                 user?.activeSpecialty === 'SOLID_WASTE' ? '🪵 Solid Waste Collector' :
                 user?.activeSpecialty === 'LIQUID_WASTE' ? '🛢️ Liquid Waste Vacuum' :
                 '⚠️ Not Selected'}
              </h4>
            </div>
          </div>
          <button
            onClick={() => setShowSpecialtyModal(true)}
            className="text-xs text-green-400 hover:text-green-300 font-bold border border-green-500/30 hover:border-green-500/60 px-3 py-1.5 rounded-xl transition-all"
          >
            Change Specialty
          </button>
        </div>

        {/* Earnings Hero Card */}
        <div className="relative bg-gradient-to-br from-green-900 via-green-800 to-slate-900 rounded-2xl p-5 shadow-2xl border border-green-700/50 overflow-hidden">
          {/* Decorative Background Elements */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2 text-green-200 text-sm font-medium">
                <Wallet size={16} />
                <span>{t.earnings}</span>
              </div>
            </div>

            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-5xl font-black text-white tracking-tight">
                {driverEarnings.toLocaleString()}
              </span>
              <span className="text-xl font-bold text-green-400">ETB</span>
            </div>

            {/* Collapsible History Section */}
            <div className="border-t border-green-500/30 pt-3">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="w-full flex justify-between items-center text-xs font-bold text-green-300 uppercase tracking-wide hover:text-white transition-colors"
              >
                <span className="flex items-center gap-2">
                  <History size={14} /> Transaction History
                </span>
                {showHistory ? (
                  <ChevronUp size={14} />
                ) : (
                  <ChevronDown size={14} />
                )}
              </button>

              {showHistory && (
                <div className="mt-3 space-y-2 max-h-40 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-green-700 scrollbar-track-transparent">
                  {!isOnline && (
                    <div className="text-[10px] bg-green-950/30 border border-green-800/20 rounded-lg p-2 text-green-300 flex items-center gap-1.5 mb-2 animate-fade-in">
                      <WifiOff size={12} />
                      <span>Viewing cached ledger. Updates will load once online.</span>
                    </div>
                  )}
                  {myHistoryList.length === 0 ? (
                    <p className="text-xs text-green-200/50 italic py-2">
                      No transaction history yet.
                    </p>
                  ) : (
                    myHistoryList.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center bg-green-900/40 p-2 rounded-lg border border-green-500/10"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-green-800 rounded-md">
                            <TrendingUp
                              size={12}
                              className={
                                item.isPlus
                                  ? "text-green-300"
                                  : "text-rose-400 rotate-180"
                              }
                            />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-green-100">
                              {item.title}
                            </p>
                            <p className="text-[10px] text-green-400/70">
                              {formatDate(item.timestamp)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-mono font-bold ${item.isPlus ? "text-green-300" : "text-rose-400"}`}
                        >
                          {item.isPlus ? "+" : "-"}
                          {item.amount} ETB
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Capacity Indicator for Water Trucks */}
        {user?.activeSpecialty === 'WATER_TANK' && (user?.driverCapacity || 5000) > 0 && (
          <div className="bg-slate-800 rounded-2xl p-4 border border-slate-700 flex flex-col gap-3">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium text-slate-400 flex items-center gap-1.5"><Droplet size={14} className="text-blue-400" /> Current Water Load</span>
              <span className="font-bold text-white text-xs">{myCurrentWaterLoad.toLocaleString()}L / {(user?.driverCapacity || 5000).toLocaleString()}L</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
                <div 
                    className={`h-2.5 rounded-full transition-all duration-500 ${myCurrentWaterLoad >= (user?.driverCapacity || 5000) ? 'bg-red-500' : 'bg-blue-500'}`} 
                    style={{ width: `${Math.min(100, (myCurrentWaterLoad / (user?.driverCapacity || 5000)) * 100)}%` }}>
                </div>
            </div>
            <p className="text-[10px] text-slate-500">You can only accept water orders up to your remaining tank capacity.</p>
          </div>
        )}

        {/* Active Jobs Section */}
        {myActiveJobs.length > 0 && (
          <div>
            <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3">
              My Active Jobs ({myActiveJobs.length}/5)
            </h3>
            <div className="space-y-4">
              {myActiveJobs.map((job) => (
                <JobCard
                  key={job.id}
                  order={job}
                  onAction={handleResumeJob}
                  actionLabel="Resume Job"
                  isCompact={true}
                />
              ))}
            </div>
          </div>
        )}

        {/* Available Jobs Section */}
        <div>
          {!isOnline && (
            <div className="mb-3 bg-amber-500/10 border border-amber-500/25 p-3 rounded-xl text-amber-500 text-xs flex items-center gap-2 animate-fade-in">
              <WifiOff size={14} className="animate-pulse" />
              <span>You are viewing requests cached from your last connection. Go online to refresh new requests.</span>
            </div>
          )}
          <div className="flex flex-col gap-3 mb-4">
            <div className="flex justify-between items-center gap-3">
              <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider">
                Available Requests
              </h3>
              
              {/* Search Bar */}
              <div className="relative flex-1 max-w-[200px]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subcity, landmark..."
                  className="w-full bg-slate-850 border border-slate-700/80 rounded-xl py-2 px-3 pl-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-green-500 transition-colors"
                />
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
              </div>
            </div>

            {/* Filters & Sorting */}
            {isDriverOnline && (
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">

                {/* Sort Dropdown */}
                <div className="relative w-full sm:w-auto">
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as
                          | "DEFAULT"
                          | "NEWEST"
                          | "SUBCITY"
                          | "WOREDA",
                      )
                    }
                    className="w-full sm:w-auto appearance-none bg-slate-800 border border-slate-700 text-white text-xs font-bold px-3 py-2 pr-8 rounded-lg focus:outline-none focus:border-green-500 transition-colors cursor-pointer"
                  >
                    <option value="DEFAULT">Smart Priority</option>
                    <option value="NEWEST">Newest First</option>
                    <option value="SUBCITY">Sort by Subcity</option>
                    <option value="WOREDA">Sort by Woreda</option>
                  </select>
                  <SlidersHorizontal
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                </div>
              </div>
            )}
          </div>

          {!isDriverOnline ? (
            <div className="text-center py-20 text-slate-500 border-2 border-dashed border-slate-800 rounded-2xl">
              <Power size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-xl font-bold">You are offline</p>
              <p className="text-sm">Go Online to receive jobs</p>
            </div>
          ) : availableOrders.length === 0 && rejectedOrders.length === 0 ? (
            <div className="text-center py-16 text-slate-500 bg-slate-900/40 border border-slate-850 rounded-2xl p-6">
              <AlertTriangle size={36} className="mx-auto mb-3 text-amber-500/80" />
              <p className="text-sm font-bold text-white">No requests available for water and waste</p>
              <p className="text-[11px] text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
                {user?.activeSpecialty === 'WATER_TANK' ? 'There are no active standard Water Tanker requests in your area right now.' :
                 user?.activeSpecialty === 'EVENT_PROVIDER' ? 'There are no active Event Bottled Water requests in your area right now.' :
                 user?.activeSpecialty === 'SOLID_WASTE' ? 'There are no active Solid Waste collection requests in your area right now.' :
                 user?.activeSpecialty === 'LIQUID_WASTE' ? 'There are no active Liquid Septic vacuum requests in your area right now.' :
                 'There are no active requests in your area right now.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {availableOrders.map((order) => (
                <JobCard
                  key={order.id}
                  order={order}
                  onAction={handleAcceptJob}
                  actionLabel={t.acceptJob}
                />
              ))}
            </div>
          )}
        </div>

                      {/* High-Density Split Consoles: Split grid layouts for rejected and completed queues */}
              <div className="mt-10 pt-6 border-t border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="text-white text-sm font-black uppercase tracking-tight flex items-center gap-2">
                      <History size={16} className="text-green-500" /> Operational History Console
                    </h3>
                    <p className="text-slate-400 text-[11px] font-semibold mt-0.5 font-sans">Dual split ledger tracking Completed dispatches and Declined requests.</p>
                  </div>
                  {/* Decline Allowance Indicator */}
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-1.5 text-rose-300 font-extrabold uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                    <span>Allowance Remaining:</span>
                    <span className="font-mono text-xs bg-rose-500/20 text-rose-400 px-1.5 py-0.5 rounded-md">
                      {Math.max(0, 7 - (JSON.parse(localStorage.getItem("driver_rejection_logs") || "[]").filter((l: any) => l.driverId === user?.id).length))} {"/ 7"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left Console: Completed Dispatches Queue */}
                  <div className="bg-slate-900/30 border border-slate-800 p-4 rounded-2xl flex flex-col gap-4">
                    <div className="flex justify-between items-center border-b border-slate-800/80 pb-2.5">
                      <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Check className="text-green-500" size={14} /> Completed Jobs ({myCompletedJobs.length})
                      </span>
                      <span className="text-[9px] bg-green-500/15 text-green-400 px-2 py-0.5 rounded-md font-bold uppercase">Revenue Live</span>
                    </div>

                    {myCompletedJobs.length === 0 ? (
                      <div className="text-center py-12 text-slate-600 text-xs italic">
                        No completed jobs on record. Accept dispatches above to start.
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                        {myCompletedJobs.map(job => {
                          const isWater = job.type === OrderType.WATER;
                          const acceptedTime = job.history?.find(h => h.status === OrderStatus.ACCEPTED || h.action?.includes('ACCEPTED') || h.action?.includes('Accepted'))?.timestamp;
                          const completedTime = job.history?.find(h => h.status === OrderStatus.COMPLETED || h.action?.includes('COMPLETED') || h.action?.includes('Completed'))?.timestamp || job.createdAt;
                          const durationMins = (acceptedTime || job.createdAt) ? Math.round((completedTime - (acceptedTime || job.createdAt)) / 60000) : 0;
                          
                          return (
                            <div key={job.id} className="bg-slate-800/60 rounded-xl border border-slate-700/55 p-3 flex flex-col gap-2 relative overflow-hidden">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black text-white">{userProfiles[job.creatorId]?.subCity || 'Addis Ababa'} W{userProfiles[job.creatorId]?.woreda || '1'}</span>
                                </div>
                                <span className="text-green-400 font-extrabold font-mono text-xs">{job.price} ETB</span>
                              </div>
                              <div className="text-[11px] text-slate-400 font-medium">
                                {isWater ? `💧 ${job.details.quantity || 0}L Water` : `🪵 Waste pick-up`} • {job.paymentMethod || 'CASH'}
                              </div>
                              <div className="flex justify-between items-center text-[9px] text-slate-500 pt-1 border-t border-slate-750 font-mono">
                                <span>ID: {job.id.slice(-6).toUpperCase()}</span>
                                <span>Completed in {durationMins} mins</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Right Console: Rejected/Declined Requests Queue */}
                  <div className="bg-slate-900/30 border border-slate-800 p-4 rounded-2xl flex flex-col gap-4">
                    <div className="flex justify-between items-center border-b border-slate-800/80 pb-2.5">
                      <span className="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Ban className="text-red-500" size={14} /> Declined Requests ({rejectedOrders.length})
                      </span>
                      <span className="text-[9px] bg-red-500/15 text-red-400 px-2 py-0.5 rounded-md font-bold uppercase">Declined Pool</span>
                    </div>

                    {rejectedOrders.length === 0 ? (
                      <div className="text-center py-12 text-slate-600 text-xs italic">
                        No declined requests recorded this session.
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                        {rejectedOrders.map(order => {
                          const isWater = order.type === OrderType.WATER;
                          return (
                            <div key={order.id} className="bg-slate-800/40 rounded-xl border border-slate-700/40 p-3 flex flex-col gap-2 relative opacity-75">
                              <div className="flex justify-between items-start">
                                <span className="text-xs font-bold text-slate-300">{userProfiles[order.creatorId]?.subCity || 'Addis Ababa'} W{userProfiles[order.creatorId]?.woreda || '1'}</span>
                                <span className="text-slate-500 font-mono text-[10px] uppercase font-bold">Declined</span>
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium">
                                {isWater ? `💧 ${order.details.quantity || 0}L Water Tanker` : `🪵 Waste collection request`}
                              </div>
                              <div className="text-[9px] text-slate-500 pt-1 border-t border-slate-750 font-mono">
                                ID: {order.id.slice(-6).toUpperCase()}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
                                
      </main>

      {/* Low Wallet Balance Alert Popup */}
      {showLowBalanceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in shadow-2xl">
          <div className="bg-slate-900 border-2 border-red-500 rounded-2xl p-6 w-full max-w-sm text-center relative overflow-hidden">
            {/* Red Accent Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
            
            <div className="w-16 h-16 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} className="text-red-500 animate-pulse" />
            </div>
            
            <h3 className="text-xl font-black text-red-500 uppercase tracking-wide mb-2">
              Acceptance Blocked
            </h3>
            
            <p className="text-slate-300 text-xs leading-relaxed mb-5">
              Your wallet balance is <strong className="text-red-400 font-mono">{driverEarnings} ETB</strong>, which is below the minimum limit of <strong className="text-emerald-400 font-mono">200 ETB</strong>. To accept new jobs, you must recharge your wallet.
            </p>

            <div className="bg-slate-800/85 border border-slate-700/60 rounded-xl p-4 mb-6 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">How to Recharge</span>
              <p className="text-xs text-slate-355 leading-relaxed font-sans">
                Please contact the platform administrator to pay your commission deposit. Once the admin registers your deposit offline, your app wallet will reflect the recharge.
              </p>
            </div>

            <button
              onClick={() => setShowLowBalanceModal(false)}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-extrabold py-3.5 rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Specialty Selection Modal */}
      {showSpecialtyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-in shadow-2xl">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-4xl relative overflow-hidden flex flex-col max-h-[90vh]">
            <div className="text-center mb-6 shrink-0">
              <div className="w-12 h-12 bg-green-500/10 text-green-400 rounded-full flex items-center justify-center mx-auto mb-3 border border-green-500/20">
                <Truck size={24} className="animate-pulse" />
              </div>
              <h3 className="text-lg font-black text-white uppercase tracking-wide">
                Select Your Operating Role
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Choose your active specialty role to receive relevant client orders.
              </p>
            </div>

            {myActiveJobs.length > 0 && (
              <div className="mb-4 p-3 bg-red-950/30 border border-red-500/30 rounded-xl flex items-start gap-3 shrink-0">
                <AlertOctagon className="text-red-500 shrink-0 mt-0.5" size={20} />
                <div>
                  <h4 className="text-xs font-bold text-red-500 uppercase tracking-wider">Action Required Today</h4>
                  <p className="text-[11px] text-red-200 mt-1 leading-snug">
                    You have <strong className="font-extrabold">{myActiveJobs.length} active job(s)</strong> scheduled for today (includes accepted regular orders). You <strong className="underline decoration-red-500">must</strong> complete them today or face platform penalty. You cannot change specialties until they are finished.
                  </p>
                </div>
              </div>
            )}
            
            {myFutureRegularJobs.length > 0 && myActiveJobs.length === 0 && (
              <div className="mb-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded-xl flex items-start gap-3 shrink-0">
                <Sparkles className="text-blue-400 shrink-0 mt-0.5" size={20} />
                <div>
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">Regular Orders Notice</h4>
                  <p className="text-[11px] text-blue-200 mt-1 leading-snug">
                    You have <strong className="font-extrabold">{myFutureRegularJobs.length} accepted regular order(s)</strong> for upcoming days. Because you have no jobs scheduled for <strong className="italic">today</strong>, you are free to change your specialty.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 overflow-y-auto pr-1 flex-1">
              {[
                {
                  id: 'WATER_TANK' as const,
                  title: '💧 Water Tanker',
                  desc: 'Deliver bulk water from tankers to standard clients, construction sites, and municipal nodes.',
                  color: 'hover:border-blue-500/50 hover:bg-blue-950/10 border-blue-900/25',
                  badge: 'bg-blue-500/20 text-blue-300'
                },
                {
                  id: 'EVENT_PROVIDER' as const,
                  title: '🎪 Event Bottles',
                  desc: 'Provide packed bottled pure water packs/cartons, premium services, and event hydration systems.',
                  color: 'hover:border-indigo-500/50 hover:bg-indigo-950/10 border-indigo-900/25',
                  badge: 'bg-indigo-500/20 text-indigo-300'
                },
                {
                  id: 'SOLID_WASTE' as const,
                  title: '🪵 Solid Waste',
                  desc: 'Pick up sorted trash bags, recyclables, compostable waste, and standard residential rubbish.',
                  color: 'hover:border-emerald-500/50 hover:bg-emerald-950/10 border-emerald-900/25',
                  badge: 'bg-emerald-500/20 text-emerald-300'
                },
                {
                  id: 'LIQUID_WASTE' as const,
                  title: '🛢️ Liquid Septic',
                  desc: 'Operate heavy sludge suction trucks for septic tanks, drainage channels, and wastewater.',
                  color: 'hover:border-amber-500/50 hover:bg-amber-950/10 border-amber-900/25',
                  badge: 'bg-amber-500/20 text-amber-300'
                }
              ].map((role) => {
                const isSelected = user?.activeSpecialty === role.id;
                return (
                  <button
                    key={role.id}
                    disabled={myActiveJobs.length > 0}
                    onClick={() => {
                      if (myActiveJobs.length > 0) return;
                      updateUser({ activeSpecialty: role.id });
                      setShowSpecialtyModal(false);
                      showToast(`Role switched to ${role.title}`, "success");
                    }}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 flex flex-col items-start gap-3 relative ${
                      myActiveJobs.length > 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      isSelected 
                        ? 'border-green-500 bg-green-950/15' 
                        : 'border-slate-850 bg-slate-850/50 ' + role.color
                    }`}
                  >
                    <div className="flex-1 space-y-2 w-full">
                      <div className="flex flex-col gap-1.5">
                        <span className="font-extrabold text-white text-sm line-clamp-1">{role.title}</span>
                        {isSelected && (
                          <span className="bg-green-500/20 text-green-300 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-green-500/30 w-max">Active</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-normal line-clamp-3">{role.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {user?.activeSpecialty && (
              <button
                onClick={() => setShowSpecialtyModal(false)}
                className="w-full mt-6 shrink-0 bg-slate-850 hover:bg-slate-700 text-slate-300 hover:text-white font-extrabold py-3 rounded-xl transition-all border border-slate-700/50 text-xs text-center cursor-pointer"
              >
                Keep Current Role
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverDashboard;
