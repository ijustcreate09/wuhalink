import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface BreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const BreakdownModal: React.FC<BreakdownModalProps> = ({ isOpen, onClose, onConfirm }) => {
  const [reason, setReason] = useState('Traffic');
  const reasons = ['Engine Failure', 'Flat Tire', 'Traffic Jam', 'No Water at Source', 'Personal Emergency'];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <AlertTriangle className="text-yellow-500" />
            Report Issue
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>

        <p className="text-slate-400 mb-4 text-sm">
          Select a reason to cancel/re-assign this job. This will be logged in the system.
        </p>

        <div className="space-y-3 mb-6">
          {reasons.map(r => (
            <button
              key={r}
              onClick={() => setReason(r)}
              className={`w-full text-left p-3 rounded-lg border transition-all ${
                reason === r 
                  ? 'bg-red-900/50 border-red-500 text-white' 
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <button
          onClick={() => onConfirm(reason)}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl"
        >
          Confirm Cancellation
        </button>
      </div>
    </div>
  );
};

export default BreakdownModal;
