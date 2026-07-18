import React from 'react';
import { useApp } from '../../context/AppContext';
import { OrderStatus } from '../../types';
import { Zap, Play, CheckCircle, Database, AlertOctagon, Truck } from 'lucide-react';

const DemoControls: React.FC = () => {
  const { orders, adminForceStatus, adminGenerateDummyData } = useApp();

  // Get the most recent pending order to manipulate
  const recentOrder = orders.length > 0 ? orders[0] : null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-yellow-500/30 dark:border-yellow-600/50 shadow-[0_0_15px_rgba(234,179,8,0.1)] relative overflow-hidden">
      <div className="absolute top-0 right-0 bg-yellow-600 text-black text-xs font-bold px-2 py-1 rounded-bl-lg">
        DEMO GOD MODE
      </div>
      
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
        <Zap className="text-yellow-500" />
        Simulation Controls
      </h2>
      <p className="text-slate-400 dark:text-slate-500 dark:text-slate-400 text-sm mb-6">
        Use these controls to force system states during the defense if internet lags or demos stall.
      </p>

      <div className="space-y-6">
        
        {/* Data Generation */}
        <div>
           <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2">Data Seeding</h3>
           <button 
             onClick={adminGenerateDummyData}
             className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-900 dark:text-white py-3 rounded-xl border border-slate-600 transition-all active:scale-95"
           >
             <Database size={18} />
             Generate Dummy Orders (Busy Look)
           </button>
        </div>

        {/* Live Order Manipulation */}
        <div>
           <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase mb-2">
             Target: {recentOrder ? recentOrder.id.slice(-6) : 'None'}
           </h3>
           <div className="grid grid-cols-2 gap-3">
             <button 
               onClick={() => recentOrder && adminForceStatus(recentOrder.id, OrderStatus.ACCEPTED)}
               disabled={!recentOrder}
               className="flex items-center justify-center gap-2 bg-blue-900/50 hover:bg-blue-800 text-blue-200 py-3 rounded-xl border border-blue-700 transition-all disabled:opacity-50"
             >
               <Play size={18} />
               Force Accept
             </button>
             <button 
               onClick={() => recentOrder && adminForceStatus(recentOrder.id, OrderStatus.ARRIVING)}
               disabled={!recentOrder}
               className="flex items-center justify-center gap-2 bg-orange-900/50 hover:bg-orange-800 text-orange-200 py-3 rounded-xl border border-orange-700 transition-all disabled:opacity-50"
             >
               <Truck size={18} />
               Force Arrive
             </button>
             <button 
               onClick={() => recentOrder && adminForceStatus(recentOrder.id, OrderStatus.COMPLETED)}
               disabled={!recentOrder}
               className="col-span-2 flex items-center justify-center gap-2 bg-green-900/50 hover:bg-green-800 text-green-200 py-3 rounded-xl border border-green-700 transition-all disabled:opacity-50"
             >
               <CheckCircle size={18} />
               Force Complete
             </button>
           </div>
        </div>

        <div className="p-3 bg-red-900/20 border border-red-800 rounded-lg text-xs text-red-300 flex items-center gap-2">
          <AlertOctagon size={16} />
          Warning: These actions bypass all verification logic.
        </div>

      </div>
    </div>
  );
};

export default DemoControls;