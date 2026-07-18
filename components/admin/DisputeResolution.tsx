import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, AlertCircle, Search, Filter } from 'lucide-react';
import { OrderStatus } from '../../types';
import { formatDate, getRelativeTime } from '../../utils/dateUtils';

const DisputeResolution: React.FC = () => {
  const { orders, logAdminAction, cancelOrder, showToast, userProfiles, rechargeDriverWallet } = useApp();
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [outcome, setOutcome] = useState('REFUND');
  const [adminNotes, setAdminNotes] = useState('');
  
  const [customerProfile, setCustomerProfile] = useState<any>(null);
  
  React.useEffect(() => {
      const selectedOrderDetails = orders.find(o => o.id === selectedOrder);
      if (selectedOrderDetails) {
          const profiles = userProfiles;
          setCustomerProfile(profiles[selectedOrderDetails.creatorId] || {});
      } else {
          setCustomerProfile(null);
      }
  }, [selectedOrder, orders]);

  // Just show all orders that might be disputed (for demo we just show recent ones)
  const disputedOrders = orders.filter(o => 
      o.history?.some(h => h.action.toLowerCase().includes('reject') || h.action.toLowerCase().includes('cancel') || h.action.toLowerCase().includes('force'))
  ).slice(0, 5);

  const handleResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    
    const order = orders.find(o => o.id === selectedOrder);
    if (!order) {
      showToast("Order details not found.", "error");
      return;
    }

    // Log the action
    logAdminAction(
        'resolve_dispute',
        order.creatorId,
        selectedOrder,
        `Outcome: ${outcome}. Notes: ${adminNotes}`
    );
    
    // Apply real, functional operational changes
    if (outcome === 'REFUND') {
        const refundAmt = order.price || 300;
        rechargeDriverWallet(order.creatorId, refundAmt, false);
        showToast(`Refund of ${refundAmt} ETB applied successfully for customer ${order.creatorId}.`, "success");
    } else if (outcome === 'PENALTY') {
        if (order.driverId) {
            rechargeDriverWallet(order.driverId, 150, true);
            showToast(`Penalty of 150 ETB deducted successfully from driver ${order.driverId}.`, "success");
        } else {
            showToast("Cannot apply penalty: No driver assigned to this order.", "error");
            return;
        }
    } else if (outcome === 'CANCEL_ORDER') {
        cancelOrder(selectedOrder);
        showToast("Order has been forced to CANCELLED.", "info");
    } else if (outcome === 'DISMISS') {
        showToast("Dispute dismissed with no action.", "info");
    }
    
    setSelectedOrder(null);
    setAdminNotes('');
  };

  const selectedOrderDetails = orders.find(o => o.id === selectedOrder);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
      {/* Dispute Queue */}
      <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
         <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
            <Shield className="text-blue-500" />
            Disputed Orders
         </h2>

         <div className="relative mb-4">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
              <input 
                  type="text" 
                  placeholder="Search Reference..." 
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white font-medium"
              />
         </div>

         <div className="space-y-3">
              {disputedOrders.length > 0 ? disputedOrders.map(order => (
                  <div
                     key={order.id}
                     onClick={() => setSelectedOrder(order.id)}
                     className={`p-3 rounded-xl border cursor-pointer transition-all ${
                         selectedOrder === order.id 
                           ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-500 shadow shadow-blue-900/30 text-blue-900 dark:text-blue-200' 
                           : 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                     }`}
                  >
                      <div className="flex justify-between items-center mb-1">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">#{order.id.slice(-6).toUpperCase()}</span>
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50 px-2 py-0.5 rounded font-bold uppercase">{order.type}</span>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-300 font-medium truncate">{order.details.landmark}</p>
                      <p className="text-xs text-slate-400 mt-1">{getRelativeTime(order.createdAt)}</p>
                  </div>
              )) : (
                  <div className="p-6 text-center text-slate-400">
                      <AlertCircle size={32} className="mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No active disputes.</p>
                  </div>
              )}
         </div>
      </div>

      {/* Resolution Panel */}
      <div className="lg:col-span-2">
          {selectedOrderDetails ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col h-full shadow-sm">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Dispute #{selectedOrderDetails.id.slice(-6).toUpperCase()}</h2>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Created: {formatDate(selectedOrderDetails.createdAt)}</p>
                    </div>
                    <div className="flex gap-4 items-center">
                      <div className="text-right">
                          <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500 block mb-1">Dispute Lifecycle</span>
                          <span className="bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900 px-2.5 py-1 rounded-md font-black text-xs uppercase tracking-wide">
                              Under Review
                          </span>
                      </div>
                      <div className="text-right border-l border-slate-200 dark:border-slate-800 pl-4">
                          <span className="text-[10px] uppercase font-extrabold text-slate-400 dark:text-slate-500 block mb-1">Order Logistics State</span>
                          <span className="bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900 px-2.5 py-1 rounded-md font-black text-xs uppercase tracking-wide">
                              {selectedOrderDetails.status}
                          </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Buttons Bar */}
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 mb-6">
                    <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Dispute Actions (One-click Pre-fill)</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      <button 
                        type="button"
                        onClick={() => { setOutcome('REFUND'); setAdminNotes('Customer refunded after review.'); showToast("Pre-filled: Refund Consumer", "info"); }}
                        className={`py-2 px-2 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-900 transition-colors flex items-center justify-center gap-1 ${outcome === 'REFUND' ? 'ring-2 ring-emerald-500' : ''}`}
                      >
                        Refund Customer
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setOutcome('PENALTY'); setAdminNotes('Penalty applied to driver for non-compliance.'); showToast("Pre-filled: Apply Penalty", "info"); }}
                        className={`py-2 px-2 rounded-lg text-xs font-bold text-red-700 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/40 border border-red-200 dark:border-red-900 transition-colors flex items-center justify-center gap-1 ${outcome === 'PENALTY' ? 'ring-2 ring-red-500' : ''}`}
                      >
                        Penalize Driver
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setOutcome('DISMISS'); setAdminNotes('Dispute dismissed, driver followed instructions.'); showToast("Pre-filled: Dismiss Dispute", "info"); }}
                        className={`py-2 px-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 transition-colors flex items-center justify-center gap-1 ${outcome === 'DISMISS' ? 'ring-2 ring-slate-400' : ''}`}
                      >
                        Dismiss Dispute
                      </button>
                      <button 
                        type="button"
                        onClick={() => { setOutcome('CANCEL_ORDER'); setAdminNotes('Admin force cancelled order to clear queue.'); showToast("Pre-filled: Force Cancel", "info"); }}
                        className={`py-2 px-2 rounded-lg text-xs font-bold text-amber-700 dark:text-amber-400 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900 transition-colors flex items-center justify-center gap-1 ${outcome === 'CANCEL_ORDER' ? 'ring-2 ring-amber-500' : ''}`}
                      >
                        Force Cancel
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Client Information</p>
                          <div className="space-y-1">
                              <p className="text-sm font-extrabold text-slate-900 dark:text-white">{customerProfile?.name || selectedOrderDetails.clientName || 'Abebe Household'}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">ID: {selectedOrderDetails.creatorId}</p>
                              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Location: {customerProfile?.subCity || selectedOrderDetails.details.subCity || 'Bole'} • Woreda {customerProfile?.woreda || selectedOrderDetails.details.woreda || '02'}</p>
                          </div>
                      </div>
                      <div className="border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700 pt-3 md:pt-0 md:pl-4">
                          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">Driver & Vehicle</p>
                          <div className="space-y-1">
                              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {selectedOrderDetails.driverId ? `Driver (${selectedOrderDetails.driverId.slice(-6).toUpperCase()})` : 'No Driver Assigned'}
                              </p>
                              {selectedOrderDetails.driverId && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">Driver ID: {selectedOrderDetails.driverId}</p>
                              )}
                              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                                Service Type: <span className="font-bold text-blue-600 dark:text-blue-400">{selectedOrderDetails.type}</span>
                              </p>
                          </div>
                      </div>
                  </div>

                  <div className="mb-6 flex-grow">
                      <p className="text-sm font-bold text-slate-900 dark:text-white mb-2">Audit History</p>
                      <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 h-40 overflow-y-auto">
                          {selectedOrderDetails.history?.map((h, i) => (
                              <div key={i} className="mb-3 border-l-2 border-slate-300 dark:border-slate-700 pl-3">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-blue-600 dark:text-blue-400 font-bold">{h.actor}</span>
                                    <span className="text-[10px] text-slate-400">{new Date(h.timestamp).toLocaleTimeString()}</span>
                                  </div>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 font-medium">{h.action}</p>
                              </div>
                          ))}
                      </div>
                  </div>

                  {/* Action Form */}
                  <form onSubmit={handleResolve} className="bg-slate-50 dark:bg-slate-950 p-5 rounded-xl border border-slate-200 dark:border-slate-800">
                      <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                          <Filter size={16} /> Resolve Outcome
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                              <label className="block text-xs font-bold text-slate-400 mb-2">Select Action</label>
                              <select 
                                value={outcome}
                                onChange={(e) => setOutcome(e.target.value)}
                                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-bold text-sm"
                              >
                                  <option value="REFUND">Refund Consumer</option>
                                  <option value="PENALTY">Apply Penalty to Driver</option>
                                  <option value="DISMISS">Dismiss Dispute</option>
                                  <option value="CANCEL_ORDER">Force Cancel Order</option>
                              </select>
                          </div>
                          <div>
                              <label className="block text-xs font-bold text-slate-400 mb-2">Admin Remarks (Secure Log)</label>
                              <input 
                                type="text"
                                required
                                value={adminNotes}
                                onChange={e => setAdminNotes(e.target.value)}
                                placeholder="Reason for outcome..."
                                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 text-sm font-medium"
                              />
                          </div>
                      </div>
                      <button 
                        type="submit"
                        className="w-full bg-blue-600 hover:bg-blue-700 text-slate-900 dark:text-white font-bold py-3 rounded-lg mt-2 shadow-md transition-all active:scale-[0.98]"
                      >
                          Apply Resolution & Secure Log
                      </button>
                  </form>
              </div>
          ) : (
             <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center justify-center h-full text-slate-400 shadow-sm">
                 <Shield size={64} className="mb-4 opacity-20 text-slate-500" />
                 <p className="font-bold text-lg text-slate-700 dark:text-slate-300">Dispute Resolution Console</p>
                 <p className="text-sm mt-1 max-w-sm text-center">Select an order from the queue to review GPS history, timestamps, and communications before applying an outcome.</p>
             </div>
          )}
      </div>
    </div>
  );
};

export default DisputeResolution;
