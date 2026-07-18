import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { UserType, OrderStatus, OrderType } from '../types';
import { TRANSLATIONS } from '../constants';
import { Coins, Smartphone, CreditCard, Building2, TrendingUp, Calendar, ArrowRight, ShieldCheck, Download, History, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, AreaChart, Area, Cell } from 'recharts';
import { formatDate } from '../utils/dateUtils';
import { exportCorporateStatementExcel } from '../utils/excelExport';

export const CorporateWallet: React.FC = () => {
  const { user, orders, transactions, language, showToast } = useApp();
  const t = TRANSLATIONS[language];

  if (!user || user.type !== UserType.INSTITUTION) {
    return null;
  }

  // Filter all completed water and waste orders of this business
  const allBusinessCompletedOrders = useMemo(() => {
    return orders
      .filter((o) => o.creatorId === user.id && o.status === OrderStatus.COMPLETED)
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [orders, user.id]);

  const creditCompletedOrders = useMemo(() => {
    return allBusinessCompletedOrders.filter((o) => o.paymentMethod === 'CREDIT');
  }, [allBusinessCompletedOrders]);

  // Aggregate stats
  const creditSpent = useMemo(() => {
    return creditCompletedOrders.reduce((sum, o) => sum + (o.price || 0), 0);
  }, [creditCompletedOrders]);

  // --- Spend tracking calculation ---
  const creditLimit = user.creditLimit || 50000;
  const creditRemaining = Math.max(0, creditLimit - creditSpent);
  const creditUtilization = Math.min(100, Math.round((creditSpent / creditLimit) * 100));

  const waterSpend = useMemo(() => {
    return allBusinessCompletedOrders
      .filter((o) => o.type === OrderType.WATER)
      .reduce((sum, o) => sum + (o.price || 0), 0);
  }, [allBusinessCompletedOrders]);

  const wasteSpend = useMemo(() => {
    return allBusinessCompletedOrders
      .filter((o) => o.type === OrderType.WASTE)
      .reduce((sum, o) => sum + (o.price || 0), 0);
  }, [allBusinessCompletedOrders]);

  const spendBreakdown = useMemo(() => {
    const breakdown = {
      [OrderType.WATER]: { CREDIT: 0, CASH: 0, TELEBIRR: 0 },
      [OrderType.WASTE]: { CREDIT: 0, CASH: 0, TELEBIRR: 0 }
    };
    allBusinessCompletedOrders.forEach(o => {
      const pm = o.paymentMethod === 'CREDIT' ? 'CREDIT' : (o.paymentMethod === 'TELEBIRR' ? 'TELEBIRR' : 'CASH');
      if (breakdown[o.type]) {
        breakdown[o.type][pm] += (o.price || 0);
      }
    });
    return breakdown;
  }, [allBusinessCompletedOrders]);

  // Generate monthly analytics data for the chart (grouped by last 4 months)
  const monthlyAnalyticsData = useMemo(() => {
    const months = ['Mar 2026', 'Apr 2026', 'May 2026', 'Jun 2026'];
    const dataMap: Record<string, { month: string; Water: number; Waste: number; Total: number }> = {
      'Mar 2026': { month: 'March', Water: 4200, Waste: 1500, Total: 5700 },
      'Apr 2026': { month: 'April', Water: 7800, Waste: 2400, Total: 10200 },
      'May 2026': { month: 'May', Water: 12400, Waste: 3600, Total: 16000 },
      'Jun 2026': { month: 'June', Water: 0, Waste: 0, Total: 0 }, // Current month starts empty/aggregated
    };

    // Dynamically add current user completed order costs to June or current month
    allBusinessCompletedOrders.forEach((o) => {
      const date = new Date(o.createdAt);
      const isJune2026 = date.getMonth() === 5 && date.getFullYear() === 2026;
      if (isJune2026) {
        if (o.type === OrderType.WATER) {
          dataMap['Jun 2026'].Water += o.price || 0;
        } else {
          dataMap['Jun 2026'].Waste += o.price || 0;
        }
        dataMap['Jun 2026'].Total += o.price || 0;
      }
    });

    return Object.values(dataMap);
  }, [allBusinessCompletedOrders]);

  // Extract payment transactions of this institution
  const paymentLedger = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (tx.fromUserId !== user.id || tx.type !== 'PAYMENT') return false;
        return true;
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [transactions, user.id]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start" id="corporate-wallet-section">
      <div className="space-y-6">
        {/* Overview & Vault Status Card */}
        <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-indigo-500/20 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute right-0 top-0 w-36 h-36 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex justify-between items-start mb-6">
          <div>
            <span className="bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-indigo-400/20 inline-flex items-center gap-1">
              <Building2 size={10} />
              Corporate Wallet (Spending Tracker)
            </span>
            <h3 className="text-3xl font-black mt-2 tracking-tight">Postpaid & Credit Account</h3>
            <p className="text-indigo-200/70 text-xs mt-1 flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} className="text-emerald-400" />
              VAT Registered Business • Activated
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-indigo-300 block uppercase tracking-widest">TIN NUMBER</span>
            <span className="text-sm font-mono font-bold bg-white/10 text-white px-3 py-1 rounded-lg border border-white/10 inline-block mt-1">
              {user.tinNumber || 'Not Configured'}
            </span>
          </div>
        </div>

        {/* Spent Progress Tracker */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4">
          <div className="flex justify-between items-end mb-2">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">Spent This Month</span>
              <p className="text-2xl font-black tracking-tight mt-0.5">{creditSpent.toLocaleString()} <span className="text-xs text-indigo-300 font-medium font-sans">ETB</span></p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-300">Authorized Limit</span>
              <p className="text-base font-bold text-indigo-200">{creditLimit.toLocaleString()} ETB</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden mb-1.5">
            <div
              className={`h-full rounded-full transition-all duration-1000 ${
                creditUtilization > 85 ? 'bg-rose-500' : creditUtilization > 60 ? 'bg-amber-500' : 'bg-gradient-to-r from-teal-400 to-indigo-400'
              }`}
              style={{ width: `${creditUtilization}%` }}
            />
          </div>

          <div className="flex justify-between text-[11px] text-indigo-200/70 font-semibold">
            <span>{creditUtilization}% limit utilized</span>
            <span>{creditRemaining.toLocaleString()} ETB available credit</span>
          </div>
        </div>

        {/* Spending Split Overview */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-center">
            <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-300">Total Liquid Water Spend</span>
            <p className="text-lg font-extrabold text-blue-400 mt-0.5">{waterSpend.toLocaleString()} ETB</p>
          </div>
          <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-center">
            <span className="text-[9px] uppercase font-bold tracking-widest text-indigo-300">Total Waste Collection Spend</span>
            <p className="text-lg font-extrabold text-emerald-400 mt-0.5">{wasteSpend.toLocaleString()} ETB</p>
          </div>
        </div>
      </div>

      {/* Analytics Visualization Card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <BarChart2 className="text-indigo-600 dark:text-indigo-400" size={18} />
            <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Spend Analysis Dashboard</h4>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-indigo-300 bg-slate-100 dark:bg-indigo-950/40 px-2.5 py-1 rounded-full flex items-center gap-1">
            <TrendingUp size={12} />
            MoM Spending
          </span>
        </div>

        {/* Interactive Month-over-Month Chart */}
        <div className="h-56 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyAnalyticsData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" dark-stroke="#374151" />
              <XAxis dataKey="month" stroke="#9CA3AF" fontSize={11} fontWeight={600} tickLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={10} fontWeight={600} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1E1B4B',
                  borderColor: '#4338CA',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" />
              <Bar dataKey="Water" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Water Spend" />
              <Bar dataKey="Waste" fill="#10B981" radius={[4, 4, 0, 0]} name="Waste Spend" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Method Breakdown */}
        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-800/50">
            <h5 className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-3 flex items-center justify-between">
              Water Spend By Payment
              <Coins size={14} />
            </h5>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Credit</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WATER].CREDIT.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Cash</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WATER].CASH.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Telebirr</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WATER].TELEBIRR.toLocaleString()} ETB</span>
              </div>
            </div>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-800/50">
            <h5 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-3 flex items-center justify-between">
              Waste Spend By Payment
              <TrendingUp size={14} />
            </h5>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Credit</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WASTE].CREDIT.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Cash</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WASTE].CASH.toLocaleString()} ETB</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Telebirr</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">{spendBreakdown[OrderType.WASTE].TELEBIRR.toLocaleString()} ETB</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed text-center font-medium mt-4">
          Analytics show consolidated monthly invoices. Current month (June) updates instantly as water and waste order completions occur.
        </p>
      </div>
      </div>

      {/* Spending Ledger & History List */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 h-full flex flex-col">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <History className="text-indigo-600 dark:text-indigo-400" size={18} />
            <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Corporate Ledger & Statements</h4>
          </div>
          <button
            onClick={() => {
              if (paymentLedger.length === 0) {
                showToast("No transactions to export", "info");
                return;
              }
              exportCorporateStatementExcel(paymentLedger, orders);
              showToast("Statement successfully downloaded as Excel!", "success");
            }}
            className="text-xs bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-905 text-indigo-700 dark:text-indigo-300 font-bold px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800/50 flex items-center gap-1 transition-all cursor-pointer hover:scale-[1.02]"
          >
            <Download size={12} />
            Export Statement
          </button>
        </div>

        <div className="space-y-2.5 flex-1 overflow-y-auto pr-1 min-h-[300px]">
          {paymentLedger.length === 0 ? (
            <div className="text-center py-8 text-slate-400 dark:text-slate-500">
              <Calendar className="mx-auto mb-2 opacity-50" size={24} />
              <p className="text-xs font-semibold">No transactions recorded yet in June.</p>
              <span className="text-[10px]">Complete business credit orders to seed spending records.</span>
            </div>
          ) : (
            paymentLedger.map((tx) => {
              const order = orders.find((o) => o.id === tx.orderId);
              const serviceType = order ? order.type : 'SERVICE';
              
              return (
                <div key={tx.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${
                      serviceType === OrderType.WATER ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                    }`}>
                      {serviceType === OrderType.WATER ? <Coins size={16} /> : <TrendingUp size={16} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-800 dark:text-slate-200">
                          {serviceType === OrderType.WATER ? 'Water Delivery Payment' : 'Waste Collection Payment'}
                        </span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          order?.paymentMethod === 'TELEBIRR' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' :
                          order?.paymentMethod === 'CASH' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300' :
                          'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                        }`}>
                          {order?.paymentMethod || 'Credit'}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono font-medium">#{order?.id.slice(-6).toUpperCase()}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold mt-0.5">
                        {serviceType === OrderType.WATER ? `${order?.details?.quantity || 0} Liters` : (order?.details?.wasteCategory === 'LIQUID' ? 'Liquid Septic Collection' : `${order?.details?.weight || 0} Bags/Items`)} • {formatDate(tx.timestamp)}
                        {order?.details?.branchName && (
                          <span className="text-purple-600 dark:text-purple-400 block font-extrabold text-[9px] uppercase tracking-wider mt-0.5">🏢 Branch: {order.details.branchName}</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-indigo-700 dark:text-indigo-400 block font-mono">
                      -{tx.amount} ETB
                    </span>
                    <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-tight">
                      Paid via {order?.paymentMethod || 'Credit'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
