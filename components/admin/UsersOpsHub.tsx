import React, { useState } from 'react';
import AccountManagement from './AccountManagement';
import DriverApproval from './DriverApproval';
import DisputeResolution from './DisputeResolution';
import { useApp } from '../../context/AppContext';
import { User, UserType } from '../../types';
import { CheckCircle, ShieldAlert, Users, Zap, TrendingUp, Wallet } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';

const UsersOpsHub: React.FC = () => {
  const { showToast, rechargeDriverWallet, userProfiles, transactions } = useApp();
  const [innerTab, setInnerTab] = useState<'accounts' | 'verification' | 'disputes' | 'wallet' | 'ledger'>('accounts');
  const [walletPhone, setWalletPhone] = useState("");
  const [walletAmount, setWalletAmount] = useState("");
  const [isDeductionMode, setIsDeductionMode] = useState(false);
  const [walletDateRange, setWalletDateRange] = useState<'all' | '7d' | '30d' | 'today'>('all');

  React.useEffect(() => {
    const prefill = localStorage.getItem("admin_search_prefill");
    if (prefill) {
      setWalletPhone(prefill);
      setInnerTab('wallet');
      localStorage.removeItem("admin_search_prefill");
    }
  }, [userProfiles]);

  const matchedDriver = React.useMemo(() => {
    if (!walletPhone.trim()) return null;
    const cleanQuery = walletPhone.trim().toLowerCase();
    
    const profiles = Object.values(userProfiles || {}) as User[];
    return profiles.find(p => 
      p.type === UserType.DRIVER && (
        p.id.toLowerCase() === cleanQuery || 
        p.phoneNumber?.toLowerCase() === cleanQuery ||
        p.name.toLowerCase().includes(cleanQuery)
      )
    );
  }, [walletPhone, userProfiles]);
  
  const { userStats, walletStats } = React.useMemo(() => {
    const profiles = Object.values(userProfiles || {}) as User[];
    const drivers = profiles.filter(p => p.type === UserType.DRIVER).length;
    const standard = profiles.filter(p => p.type === UserType.STANDARD).length;
    const inst = profiles.filter(p => p.type === UserType.INSTITUTION).length;

    const filteredTransactions = transactions.filter(t => {
      if (walletDateRange === 'all') return true;
      const tDate = new Date(t.timestamp || Date.now());
      const now = new Date("2026-07-05T09:22:46-07:00"); // current local time
      const diffTime = Math.abs(now.getTime() - tDate.getTime());
      const diffDays = diffTime / (1000 * 60 * 60 * 24);

      if (walletDateRange === 'today') return diffDays <= 1;
      if (walletDateRange === '7d') return diffDays <= 7;
      if (walletDateRange === '30d') return diffDays <= 30;
      return true;
    });

    const recharges = filteredTransactions.filter(t => t.type === 'WALLET_RECHARGE').reduce((sum, t) => sum + (t.amount || 0), 0);
    const deductions = filteredTransactions.filter(t => t.type === 'ADMIN_DEDUCTION' || t.type === 'DEAD_MILE_FEE').reduce((sum, t) => sum + (t.amount || 0), 0);
    const withdrawals = filteredTransactions.filter(t => t.type === 'WITHDRAWAL').reduce((sum, t) => sum + (t.amount || 0), 0);

    return {
      userStats: [
        { name: 'Drivers', value: drivers > 0 ? drivers : 5, color: '#f59e0b' },
        { name: 'Standard', value: standard > 0 ? standard : 12, color: '#3b82f6' },
        { name: 'Institutions', value: inst > 0 ? inst : 3, color: '#8b5cf6' }
      ],
      walletStats: [
        { name: 'Recharges', amount: recharges > 0 ? recharges : 15000 },
        { name: 'Deductions', amount: deductions > 0 ? deductions : 2500 },
        { name: 'Withdrawals', amount: withdrawals > 0 ? withdrawals : 8000 }
      ]
    };
  }, [userProfiles, transactions, walletDateRange]);

  const handleWalletRecharge = (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(walletAmount);
    if (!walletPhone.trim()) {
      showToast("Please enter driver phone or ID.", "error");
      return;
    }
    if (isNaN(amountVal) || amountVal <= 0) {
      showToast("Please enter a valid amount.", "error");
      return;
    }

    const targetIdentifier = matchedDriver ? matchedDriver.phoneNumber : walletPhone;
    rechargeDriverWallet(targetIdentifier, amountVal, isDeductionMode);
    
    if (isDeductionMode) {
      showToast(`Successfully deducted ${amountVal} ETB from driver ${matchedDriver ? matchedDriver.name : walletPhone}.`, "success");
    } else {
      showToast(`Successfully recharged driver ${matchedDriver ? matchedDriver.name : walletPhone} with ${amountVal} ETB.`, "success");
    }
    
    setWalletPhone("");
    setWalletAmount("");
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-px overflow-x-auto hide-scrollbar">
        {[
          { id: 'accounts', label: 'Account Management', icon: Users },
          { id: 'verification', label: 'Verification Center', icon: CheckCircle },
          { id: 'disputes', label: 'Dispute Resolution', icon: ShieldAlert },
          { id: 'wallet', label: 'Wallet Recharge', icon: Zap },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setInnerTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition-all border-b-2 whitespace-nowrap ${
                innerTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <Icon size={16} /> {tab.label}
            </button>
          )
        })}
      </div>

      <div className="pt-4 animate-in fade-in duration-300">
        
      {innerTab === 'accounts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-500 mb-4 uppercase tracking-wider">User Demographics</h3>
            <div className="h-48 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={userStats} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value" nameKey="name" stroke="none">
                    {userStats.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px', fontWeight: 'bold' }} itemStyle={{ color: '#fff' }}/>
                </PieChart>
              </ResponsiveContainer>
              <div className="ml-4 space-y-2">
                {userStats.map((stat, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: stat.color }}></span>
                    {stat.name} ({stat.value})
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Wallet Operations (ETB)</h3>
              <select
                value={walletDateRange}
                onChange={(e) => setWalletDateRange(e.target.value as any)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-black rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="7d">7 Days</option>
                <option value="30d">30 Days</option>
              </select>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={walletStats} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip cursor={{ fill: '#334155', opacity: 0.1 }} contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px', fontWeight: 'bold' }} itemStyle={{ color: '#fff' }} />
                  <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

        {innerTab === 'accounts' && <AccountManagement />}
        {innerTab === 'verification' && <DriverApproval />}
        {innerTab === 'disputes' && <DisputeResolution />}
        {innerTab === 'wallet' && (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
             <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Driver Wallet Management</h3>
             <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">Recharge offline deposit balances or apply system deductions.</p>
             
             <form onSubmit={handleWalletRecharge} className="space-y-5">
               <div>
                 <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Operation Type</label>
                 <div className="bg-slate-100 dark:bg-slate-950 p-1.5 rounded-xl flex gap-1 border border-slate-200/60 dark:border-slate-800/60">
                   <button
                     type="button"
                     onClick={() => setIsDeductionMode(false)}
                     className={`flex-1 py-3 px-4 rounded-lg font-black text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                       !isDeductionMode
                         ? "bg-emerald-600 text-white shadow-md scale-[1.01]"
                         : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-900/50"
                     }`}
                   >
                     Recharge / Deposit (+)
                   </button>
                   <button
                     type="button"
                     onClick={() => setIsDeductionMode(true)}
                     className={`flex-1 py-3 px-4 rounded-lg font-black text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
                       isDeductionMode
                         ? "bg-red-600 text-white shadow-md scale-[1.01]"
                         : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-900/50"
                     }`}
                   >
                     Deduct Funds (-)
                   </button>
                 </div>
               </div>
               
               <div>
                 <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Driver Phone / ID</label>
                 <input
                   required
                   type="text"
                   value={walletPhone}
                   onChange={(e) => setWalletPhone(e.target.value)}
                   className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500 transition-colors"
                   placeholder="e.g. +251 911... or driver-demo-01"
                 />
               </div>
               
               {matchedDriver ? (
                 <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl p-4 flex justify-between items-center animate-in fade-in duration-200">
                   <div>
                     <p className="text-[10px] font-extrabold uppercase text-blue-500 dark:text-blue-400">Driver Account Verified</p>
                     <p className="font-bold text-slate-900 dark:text-white text-base">{matchedDriver.name}</p>
                     <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">ID: {matchedDriver.id}</p>
                   </div>
                   <div className="text-right">
                     <p className="text-[10px] font-extrabold uppercase text-slate-400 dark:text-slate-500">Current Balance</p>
                     <p className="font-mono font-black text-lg text-emerald-600 dark:text-emerald-400">
                       {((matchedDriver.walletBalance !== undefined ? matchedDriver.walletBalance : (matchedDriver.balance ?? 0))).toLocaleString()} ETB
                     </p>
                   </div>
                 </div>
               ) : walletPhone.trim().length > 2 ? (
                 <div className="bg-amber-50 dark:bg-amber-950/10 border border-amber-200 dark:border-amber-900/30 rounded-xl p-3 text-xs text-amber-700 dark:text-amber-400 flex items-center gap-2 animate-in fade-in duration-150">
                   <ShieldAlert size={14} className="shrink-0 text-amber-500" />
                   <span>Driver not found in database. Entering a generic lookup will register balance offline.</span>
                 </div>
               ) : null}
               
               <div>
                 <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
                   {isDeductionMode ? "Amount to Deduct (ETB)" : "Cash Received / Credit Amount (ETB)"}
                 </label>
                 <input
                   required
                   type="number"
                   value={walletAmount}
                   onChange={(e) => setWalletAmount(e.target.value)}
                   className="w-full bg-slate-50 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-blue-500 transition-colors"
                   placeholder="Amount in ETB"
                 />
               </div>
               
               <button
                 type="submit"
                 className={`w-full font-black py-4 rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-sm text-lg ${
                   isDeductionMode
                     ? "bg-red-500 hover:bg-red-600 text-white"
                     : "bg-emerald-500 hover:bg-emerald-600 text-white"
                 }`}
               >
                 <CheckCircle size={20} className="stroke-[3]" /> {isDeductionMode ? "Apply Wallet Deduction" : "Process Wallet Recharge"}
               </button>
             </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default UsersOpsHub;
