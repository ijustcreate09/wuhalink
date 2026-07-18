import React from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { ShieldCheck } from 'lucide-react';

const TermsModal: React.FC = () => {
  const { language, setHasAgreedToTerms } = useApp();
  const t = TRANSLATIONS[language];

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-bounce-in">
        <div className="flex flex-col items-center text-center">
          <div className="bg-blue-100 dark:bg-blue-900 p-4 rounded-full mb-4">
            <ShieldCheck className="w-10 h-10 text-blue-600 dark:text-blue-300" />
          </div>
          <h2 className="text-2xl font-bold mb-2 dark:text-white">{t.terms}</h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
            By using WuhaLink, you agree to reliable service usage. False orders may result in account suspension.
            Payment is settled directly with drivers.
          </p>
          <button
            onClick={() => setHasAgreedToTerms(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl transition-all active:scale-95"
          >
            {t.agree}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TermsModal;
