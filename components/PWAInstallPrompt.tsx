import React, { useState, useEffect } from 'react';
import { X, Share } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    // Check if it's iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    
    // Check if already in standalone mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    
    if (isIosDevice && !isStandalone) {
      setIsIos(true);
      // We can show iOS prompt with a slight delay
      const hasDismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!hasDismissed) {
         setTimeout(() => setShowPrompt(true), 3000);
      }
    }

    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      (window as any).deferredInstallPrompt = e;
      setDeferredPrompt(e);
      
      const hasDismissed = localStorage.getItem('pwa_prompt_dismissed');
      if (!hasDismissed) {
        setTimeout(() => setShowPrompt(true), 3000);
      }
    };

    // Global trigger for manual install buttons
    (window as any).triggerPWAInstall = async () => {
      const activePrompt = (window as any).deferredInstallPrompt || deferredPrompt;
      if (activePrompt) {
        activePrompt.prompt();
        const { outcome } = await activePrompt.userChoice;
        if (outcome === 'accepted') {
          console.log('User accepted the manual install prompt');
          (window as any).deferredInstallPrompt = null;
          setDeferredPrompt(null);
        }
        setShowPrompt(false);
        return true;
      }
      return false;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [deferredPrompt]);

  const handleInstallClick = async () => {
    const activePrompt = (window as any).deferredInstallPrompt || deferredPrompt;
    if (activePrompt) {
      activePrompt.prompt();
      const { outcome } = await activePrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('User accepted the install prompt');
        (window as any).deferredInstallPrompt = null;
        setDeferredPrompt(null);
      } else {
        console.log('User dismissed the install prompt');
      }
      setShowPrompt(false);
    }
  };

  const dismissPrompt = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ y: 150, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 150, opacity: 0 }}
          className="fixed bottom-4 left-4 right-4 z-[9999] p-4 bg-white dark:bg-slate-800 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4 max-w-md mx-auto"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 shrink-0 bg-blue-50 dark:bg-slate-700 rounded-xl flex items-center justify-center p-1 border border-slate-100 dark:border-slate-600">
              <img src="/icon-512.jpg" alt="WuhaLink App" className="w-full h-full rounded-lg object-cover" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Don't miss your delivery!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {isIos ? "Tap share and 'Add to Home Screen' to track drivers instantly." : "Install now to get live alerts and track your water tanker."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isIos && (
              <button
                onClick={handleInstallClick}
                className="bg-blue-600 hover:bg-blue-700 text-white p-2 px-4 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shadow-md shadow-blue-500/20"
              >
                Install
              </button>
            )}
            {isIos && (
              <div className="bg-slate-100 dark:bg-slate-700 p-2 rounded-xl text-blue-600 dark:text-blue-400 flex flex-col items-center">
                 <Share size={16} />
              </div>
            )}
            <button
              onClick={dismissPrompt}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
