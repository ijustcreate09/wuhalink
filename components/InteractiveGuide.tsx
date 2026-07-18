import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Info, X, Shield, Building2, Truck, User, ArrowRight, Download, Video, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserType, Language } from '../types';

export const InteractiveGuide: React.FC = () => {
  const { user, language, setLanguage } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);

  if (!user) return null;

  const roleConfigs = {
    [UserType.STANDARD]: {
      icon: User,
      title: language === Language.AMHARIC ? 'የተጠቃሚ መመሪያ' : 'Consumer Guide',
      color: "text-blue-500",
      bg: "bg-blue-50 dark:bg-blue-900/20",
      steps: [
        { 
          title: language === Language.AMHARIC ? 'ዳሽቦርድ' : 'Dashboard', 
          desc: language === Language.AMHARIC ? 'የአሁኑን ትዕዛዞችዎን፣ የኪስ ቦርሳ ቀሪ ሂሳብዎን እና የማህበረሰብ ሪሳይክል ነጥቦችን ይመልከቱ።' : 'View your active orders, wallet balance, and community recycling scores.' 
        },
        { 
          title: language === Language.AMHARIC ? 'ውሃ ይዘዙ' : 'Order Water', 
          desc: language === Language.AMHARIC ? 'የማስረከቢያ ቀናትን ይምረጡ። ታንከሮች ለትልቅ ክምችት፣ ወይም የታሸጉ ውሃዎች ለዝግጅቶች።' : 'Select delivery dates. Tankers for large storage, or bottled packs for events.' 
        },
        { 
          title: language === Language.AMHARIC ? 'ቆሻሻ ይዘዙ' : 'Order Waste', 
          desc: language === Language.AMHARIC ? 'ደረቅ ወይም ፈሳሽ ቆሻሻን በአስተማማኝ ሁኔታ ያስወግዱ። ፈጣን ቀጠሮ እንደ ማዘጋጃ ቤቱ አቅርቦት።' : 'Dispose of solid or liquid waste securely. Fast scheduling based on municipal availability.' 
        }
      ]
    },
    [UserType.DRIVER]: {
      icon: Truck,
      title: language === Language.AMHARIC ? 'የአሽከርካሪ መመሪያ' : 'Driver Guide',
      color: "text-emerald-500",
      bg: "bg-emerald-50 dark:bg-emerald-900/20",
      steps: [
        { 
          title: language === Language.AMHARIC ? 'የስራ ካርዶች' : 'Job Cards', 
          desc: language === Language.AMHARIC ? 'ወደ እርስዎ የሚመጡ ስራዎችን ወዲያውኑ ይቀበሉ። አስቸኳይ ስራዎች በቀይ ጎልተው ይታያሉ።' : 'Accept incoming dispatches instantly. Emergency tasks are highlighted in red.' 
        },
        { 
          title: language === Language.AMHARIC ? 'ከመስመር ውጭ ማመሳሰል' : 'Offline Sync', 
          desc: language === Language.AMHARIC ? 'ኢንተርኔት የለም? መስራትዎን ይቀጥሉ። መስመር ላይ ሲመለሱ የስራዎ ሁኔታ በራስ-ሰር ይዘምናል።' : 'Network down? Keep working. Your job status updates automatically when back online.' 
        },
        { 
          title: language === Language.AMHARIC ? 'ገቢዎች' : 'Earnings', 
          desc: language === Language.AMHARIC ? 'በዳሽቦርዱ ላይ የክፍያ ደረጃዎችን እና የእለታዊ ርክክብ ቅልጥፍናን ይከታተሉ።' : 'Track payout milestones and daily delivery efficiency right on the dashboard.' 
        }
      ]
    },
    [UserType.INSTITUTION]: {
      icon: Building2,
      title: language === Language.AMHARIC ? 'የተቋም መመሪያ' : 'Institution Guide',
      color: "text-purple-500",
      bg: "bg-purple-50 dark:bg-purple-900/20",
      steps: [
        { 
          title: language === Language.AMHARIC ? 'ብዙ ቅርንጫፍ' : 'Multi-Branch', 
          desc: language === Language.AMHARIC ? 'በሁሉም አካላዊ ቅርንጫፎች ውስጥ የጅምላ ስራዎችን ያስተዳድሩ።' : 'Manage bulk dispatches across all physical branch locations.' 
        },
        { 
          title: language === Language.AMHARIC ? 'የድርጅት ቦርሳ' : 'Corporate Wallet', 
          desc: language === Language.AMHARIC ? 'ከሙሉ ወደ ውጪ መላክ ከሚችል የሂሳብ መዝገብ ጋር የተዋሃደ የክፍያ ስርዓት።' : 'Unified payment system with full exportable ledger access.' 
        },
        { 
          title: language === Language.AMHARIC ? 'የቅድሚያ ድጋፍ' : 'Priority Support', 
          desc: language === Language.AMHARIC ? 'ለዝግጅት ውሃ እና የጅምላ መርሃ ግብር ሎጂስቲክስ የተሰጡ የድጋፍ መስመሮች አሏቸው።' : 'Event bottles and bulk scheduled logistics have dedicated support lines.' 
        }
      ]
    },
    [UserType.ADMIN]: {
      icon: Shield,
      title: language === Language.AMHARIC ? 'የአስተዳዳሪ መመሪያ' : 'Admin Guide',
      color: "text-rose-500",
      bg: "bg-rose-50 dark:bg-rose-900/20",
      steps: [
        { 
          title: language === Language.AMHARIC ? 'የርክክብ ማዕከል' : 'Platform Command Central', 
          desc: language === Language.AMHARIC ? 'መደበኛ ትዕዛዞችን በቡድን ማስተዳደር እና የርክክብ ሂደት መከታተል ትችላለህ።' : 'Welcome to the Platform Administrative Suite. Monitor Addis Ababa\'s utility framework with real-time telemetry.' 
        },
        { 
          title: language === Language.AMHARIC ? 'የተጠቃሚ አስተዳደር' : 'User Ops', 
          desc: language === Language.AMHARIC ? 'ተቋማትን ያጽድቁ፣ የአሽከርካሪ ሰነዶችን ያስተዳድሩ እና አጠራጣሪ መለያዎችን ያግዱ።' : 'Approve institutions, manage driver documentation, and ban malicious accounts.' 
        },
        { 
          title: language === Language.AMHARIC ? 'ትንታኔዎች' : 'Analytics', 
          desc: language === Language.AMHARIC ? 'ጥልቅ የፋይናንስ ጤና መረጃዎች፣ የወረዳ መሪ ሰሌዳዎች፣ እና የስርዓት ኦፕሬሽን መለኪያዎች።' : 'Deep financial health insights, Woreda leaderboards, and system operational metrics.' 
        }
      ]
    }
  };

  // Add the initial overview step
  const getSteps = () => {
    const baseSteps = roleConfigs[user.type] || roleConfigs[UserType.STANDARD];
    
    const overviewStep = {
      title: baseSteps.title,
      desc: language === Language.AMHARIC 
        ? "የስርዓቱን አጠቃቀም መመሪያዎችን ለማየት እዚህ ጋር ያግኙ።"
        : baseSteps.steps[0].desc,
      isOverview: true
    };
    
    return [overviewStep, ...baseSteps.steps];
  };

  const config = roleConfigs[user.type] || roleConfigs[UserType.STANDARD];
  const Icon = config.icon;
  const currentSteps = getSteps();

  const activeStepData = currentSteps[step];

  return (
    <>
      <button
        onClick={() => { setIsOpen(true); setStep(0); }}
        className="fixed bottom-24 right-4 z-[90] w-12 h-12 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full shadow-lg flex items-center justify-center text-slate-500 hover:text-blue-500 hover:border-blue-300 dark:hover:border-blue-800 transition-all cursor-pointer group"
      >
        <Info size={22} className="group-hover:scale-110 transition-transform" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-slate-900/70 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative z-10 border border-slate-200/50 dark:border-slate-800/80 flex flex-col"
            >
              <div className="flex justify-between items-center p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${config.bg}`}>
                    <Icon size={16} className={config.color} />
                  </div>
                  <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-wider text-sm flex items-center gap-2">
                    {language === Language.AMHARIC ? 'አሳታፊ መመሪያ' : 'Interactive Guide'}
                    <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">
                      STEP {step + 1} OF {currentSteps.length}
                    </span>
                  </h3>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
                    <button
                      onClick={() => setLanguage(Language.ENGLISH)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-md transition-colors ${language === Language.ENGLISH ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                    >
                      EN
                    </button>
                    <button
                      onClick={() => setLanguage(Language.AMHARIC)}
                      className={`px-2 py-1 text-[10px] font-bold rounded-md transition-colors ${language === Language.AMHARIC ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
                    >
                      አማ
                    </button>
                  </div>
                  <button 
                    onClick={() => setIsOpen(false)}
                    className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div className="p-8 flex-1 min-h-[300px] flex flex-col justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="w-full max-w-xl mx-auto"
                  >
                    {activeStepData.isOverview ? (
                      <div className="space-y-6">
                        <div className="flex gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${config.bg} ${config.color}`}>
                            <Icon size={24} />
                          </div>
                          <div>
                            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">{activeStepData.title}</h2>
                            <p className="text-sm text-slate-600 dark:text-slate-400">{activeStepData.desc}</p>
                          </div>
                        </div>

                        <div className="space-y-3 mt-8">
                          {config.steps.map((s, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                              <CheckCircle2 size={16} className="text-blue-500 mt-0.5 shrink-0" />
                              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                                <span className="font-bold text-slate-900 dark:text-white mr-1">{s.title}:</span>
                                {s.desc}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
                          <button 
                            onClick={() => window.open('https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf', '_blank')}
                            className="flex items-center justify-center gap-2 p-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold transition-colors cursor-pointer"
                          >
                            <Download size={16} className="text-blue-500" /> 
                            {language === Language.AMHARIC ? 'የተጠቃሚ መመሪያ ፒዲኤፍ' : 'User PDF Manual'}
                          </button>
                          <button 
                            onClick={() => window.open('https://www.youtube.com/watch?v=dQw4w9WgXcQ', '_blank')}
                            className="flex items-center justify-center gap-2 p-3 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/30 dark:hover:bg-orange-900/50 border border-orange-200 dark:border-orange-900/50 text-orange-700 dark:text-orange-400 rounded-xl text-sm font-bold transition-colors cursor-pointer"
                          >
                            <Video size={16} className="text-orange-500" /> 
                            {language === Language.AMHARIC ? 'የቪዲዮ መመሪያ' : 'Video Walk-through'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <div className={`w-16 h-16 mx-auto rounded-3xl flex items-center justify-center mb-6 ${config.bg} ${config.color}`}>
                          <Icon size={32} />
                        </div>
                        <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
                          {activeStepData.title}
                        </h4>
                        <p className="text-base text-slate-600 dark:text-slate-400 font-medium leading-relaxed max-w-lg mx-auto">
                          {activeStepData.desc}
                        </p>
                        
                        <div className="mt-8 inline-block bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 text-xs font-bold px-4 py-2 rounded-lg border border-blue-100 dark:border-blue-900/50">
                          💡 {language === Language.AMHARIC ? 'ጠቃሚ ምክር: ማብራሪያዎችን በቀላሉ ለመረዳት ይህን ይጠቀሙ' : 'Pro Tip: Explore this feature directly in the dashboard.'}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="p-5 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 uppercase tracking-widest"
                >
                  {language === Language.AMHARIC ? 'አቋርጥ' : 'Skip Tour'}
                </button>
                
                <div className="flex gap-2">
                  {currentSteps.map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-blue-500' : 'w-2 bg-slate-300 dark:bg-slate-700'}`}
                    />
                  ))}
                </div>
                
                <button
                  onClick={() => {
                    if (step < currentSteps.length - 1) {
                      setStep(step + 1);
                    } else {
                      setIsOpen(false);
                    }
                  }}
                  className="px-6 py-2.5 bg-blue-600 text-white text-xs font-black rounded-xl hover:bg-blue-700 transition-colors shadow-md flex items-center gap-2"
                >
                  {step < currentSteps.length - 1 ? (
                    <>{language === Language.AMHARIC ? 'ቀጣይ' : 'Continue'} <ArrowRight size={14} /></>
                  ) : (
                    language === Language.AMHARIC ? 'ጨርሻለሁ' : 'Finish Tour'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
