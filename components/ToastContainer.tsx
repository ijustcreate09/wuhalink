import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle, AlertCircle, Info } from 'lucide-react';

const ToastContainer: React.FC = () => {
  const { toasts } = useApp();

  return (
    <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-[100] space-y-2 w-full max-w-sm px-4 pointer-events-none">
      {toasts.map(toast => (
        <div 
          key={toast.id}
          className={`flex items-center gap-3 p-4 rounded-xl shadow-2xl border animate-bounce-in pointer-events-auto backdrop-blur-md ${
            toast.type === 'success' ? 'bg-green-900/90 border-green-500 text-white' :
            toast.type === 'error' ? 'bg-red-900/90 border-red-500 text-white' :
            'bg-slate-800/90 border-slate-600 text-white'
          }`}
        >
          {toast.type === 'success' && <CheckCircle size={20} className="text-green-400 shrink-0" />}
          {toast.type === 'error' && <AlertCircle size={20} className="text-red-400 shrink-0" />}
          {toast.type === 'info' && <Info size={20} className="text-blue-400 shrink-0" />}
          <p className="text-sm font-medium">{toast.message}</p>
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;