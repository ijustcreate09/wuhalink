import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { Language, UserType } from '../types';
import { 
  Globe, 
  Moon, 
  LogOut, 
  Info, 
  ChevronDown, 
  ChevronUp, 
  HelpCircle, 
  Bell, 
  MapPin, 
  Building2, 
  User, 
  ShieldCheck, 
  Settings as SettingsIcon,
  BookOpen,
  Briefcase,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';

const FAQItem = ({ question, answer }: { question: string, answer: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm transition-all hover:border-slate-200">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)} 
        className="w-full flex items-center justify-between p-4 text-left focus:outline-none cursor-pointer"
      >
        <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">{question}</span>
        {isOpen ? <ChevronUp className="text-slate-500" size={18} /> : <ChevronDown className="text-slate-500" size={18} />}
      </button>
      {isOpen && (
        <div className="p-4 pt-0 text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
          {answer}
        </div>
      )}
    </div>
  );
};

const Settings: React.FC = () => {
  const { 
    user,
    language, setLanguage, 
    theme, toggleTheme, 
    logout,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<'settings' | 'faq'>('settings');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const t = TRANSLATIONS[language];

  const SettingRow = ({ icon: Icon, label, desc, children }: any) => (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/50 dark:border-slate-850/80 shadow-sm">
      <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
        <div className="p-2.5 bg-slate-50 dark:bg-slate-850 text-slate-500 dark:text-slate-400 rounded-xl">
          <Icon size={18} />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">{label}</span>
          {desc && <span className="text-[10px] text-slate-400 font-semibold">{desc}</span>}
        </div>
      </div>
      <div>{children}</div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-xl mx-auto pb-20 animate-fade-in" id="settings-page">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-slate-600 dark:bg-slate-500/10 flex items-center justify-center text-white dark:text-slate-400 shadow-lg">
           <SettingsIcon size={24} className="stroke-[2.5]" />
        </div>
        <div>
          <h2 className="text-2xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            {t.settings}
          </h2>
          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Control Preferences & Info</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex w-full mb-6 rounded-2xl border border-slate-200 dark:border-slate-850 overflow-hidden bg-slate-50 dark:bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex-1 py-3 text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer rounded-xl ${
            activeTab === 'settings' 
              ? 'bg-blue-600 text-white shadow-md' 
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <SettingsIcon size={16} />
          Options
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('faq')}
          className={`flex-1 py-3 text-xs font-black uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer rounded-xl ${
            activeTab === 'faq' 
              ? 'bg-blue-600 text-white shadow-md' 
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          <HelpCircle size={16} />
          FAQ Help
        </button>
      </div>

      <div className="space-y-6">
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-fade-in">
            
            {/* Category 1: Account Settings */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1.5 px-1">
                <User size={14} /> Account Profile
              </h3>
              
              <div className="p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-850/80 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-slate-100 dark:bg-slate-850 rounded-2xl flex items-center justify-center font-black text-slate-800 dark:text-slate-200 font-display text-base border border-slate-200/50 dark:border-slate-800/80">
                    {user?.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">{user?.name}</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">{user?.phoneNumber} • {user?.type}</p>
                  </div>
                </div>
                <Link 
                  to="/profile" 
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Edit Profile
                </Link>
              </div>
            </div>

            {/* Category 2: Application Settings */}
            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1.5 px-1">
                <SettingsIcon size={14} /> Application settings
              </h3>
              
              {/* Language Selector */}
              <SettingRow icon={Globe} label={t.language} desc="Configure app regional translation language">
                <div className="flex bg-slate-50 dark:bg-slate-850 rounded-xl p-1 border border-slate-200/30 dark:border-slate-800/50">
                  <button
                    onClick={() => setLanguage(Language.ENGLISH)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      language === Language.ENGLISH 
                        ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-white font-black' 
                        : 'text-slate-400'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    onClick={() => setLanguage(Language.AMHARIC)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      language === Language.AMHARIC 
                        ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-white font-black' 
                        : 'text-slate-400'
                    }`}
                  >
                    አማ
                  </button>
                </div>
              </SettingRow>

              {/* Dark Mode toggle */}
              <SettingRow icon={Moon} label={t.darkMode} desc="Toggle light/dark layout presentation theme">
                <button
                  onClick={toggleTheme}
                  className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 focus:outline-none cursor-pointer ${
                    theme === 'dark' ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-300 ${
                      theme === 'dark' ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </SettingRow>

              {/* Push notifications */}
              <SettingRow icon={Bell} label="Push notifications" desc="Alert on accept, arrival & completions">
                <button
                  onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                  className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 focus:outline-none cursor-pointer ${
                    notificationsEnabled ? 'bg-green-600' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-300 ${
                      notificationsEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </SettingRow>

              {/* PWA Install */}
              <SettingRow 
                icon={Download} 
                label={language === "en" ? "Install App" : "መተግበሪያውን ጫን"} 
                desc={language === "en" ? "Install to Home Screen for instant launch and offline access" : "ወደ መነሻ ገጽ በመጫን በቀላሉ ይክፈቱት"}
              >
                <button
                  type="button"
                  onClick={async () => {
                    const isIframe = window.self !== window.top;
                    if (isIframe) {
                      showToast?.(language === "en" 
                        ? "App is in a preview frame! Click the 'Open in new tab' arrow in the top-right to install directly." 
                        : "መተግበሪያው በቅድመ-ዕይታ ውስጥ ነው። በቀጥታ ለመጫን በቀኝ በኩል ያለውን 'በአዲስ ታብ ክፈት' ምልክት ይጫኑ።", 
                        "info"
                      );
                      return;
                    }
                    if ((window as any).triggerPWAInstall) {
                      const triggered = await (window as any).triggerPWAInstall();
                      if (triggered) {
                        showToast?.(language === "en" ? "PWA Installation initiated!" : "መተግበሪያውን መጫን ተጀምሯል!", "success");
                      } else {
                        showToast?.(language === "en" ? "Install prompt unavailable. Please use browser Share -> Add to Home Screen." : "የመጫኛ ጥያቄው አልተገኘም። እባክዎ በአሳሽ ማውጫ ውስጥ 'ወደ መነሻ ማያ ገጽ አክል' ይጫኑ።", "info");
                      }
                    } else {
                      showToast?.(language === "en" ? "PWA features currently loading. If on iOS/Safari, use Share -> Add to Home Screen." : "የመጫኛ ባህሪው አሁን አይገኝም። እባክዎ በአሳሽ ማውጫ ውስጥ 'ወደ መነሻ ማያ ገጽ አክል' ይጫኑ።", "info");
                    }
                  }}
                  className="px-4.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer shadow-md shadow-blue-500/10 active:scale-95 transition-all"
                >
                  {language === "en" ? "Install" : "ጫን"}
                </button>
              </SettingRow>
            </div>

            {/* Category 3: Business/Corporate settings */}
            {user?.type === UserType.INSTITUTION && (
              <div className="space-y-3">
                <h3 className="text-xs font-extrabold uppercase text-slate-400 dark:text-slate-500 tracking-wider flex items-center gap-1.5 px-1">
                  <Building2 size={14} /> Corporate billing options
                </h3>
                
                <div className="p-5 bg-purple-50/50 dark:bg-purple-950/10 border border-purple-200/50 dark:border-purple-900/30 rounded-3xl space-y-4">
                  <div className="flex items-center gap-2">
                    <Briefcase className="text-purple-600 dark:text-purple-400" size={18} />
                    <h4 className="font-extrabold text-sm text-purple-900 dark:text-white uppercase tracking-tight">TIN & Credit Status</h4>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-purple-100/60 dark:border-purple-900/40">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">TIN Identifier</span>
                      <span className="font-mono font-black text-slate-800 dark:text-slate-200">{user.tinNumber || 'No TIN configured'}</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-purple-100/60 dark:border-purple-900/40">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">Credit Line</span>
                      <span className="font-mono font-black text-slate-850 dark:text-slate-250">{(user.creditLimit || 50000).toLocaleString()} ETB</span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal font-semibold">
                    As an institutional member, you receive automated commercial VAT invoice generations on active orders. Contact admin to adjust limits.
                  </p>
                </div>
              </div>
            )}

            {/* Log Out */}
            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 p-4 text-red-600 bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-2xl font-black transition-all active:scale-98 border border-red-200/10 cursor-pointer text-sm uppercase tracking-wider"
            >
              <LogOut size={18} />
              {t.logout}
            </button>
            
          </div>
        )}

        {/* FAQs */}
        {activeTab === 'faq' && (
          <div className="space-y-3 animate-fade-in">
            <FAQItem 
                question={t.faq1Q} 
                answer={t.faq1A} 
            />
            <FAQItem 
                question={t.faq2Q} 
                answer={t.faq2A} 
            />
            <FAQItem 
                question={t.faq3Q} 
                answer={t.faq3A} 
            />
            <FAQItem 
                question={t.faq4Q} 
                answer={t.faq4A} 
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
