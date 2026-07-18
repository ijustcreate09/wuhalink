import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { ArrowLeft, Award, TrendingUp, Users, User, Gift, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';

const WoredaLeaderboard: React.FC = () => {
  const { woredaScores, userScores, user, language } = useApp();
  const navigate = useNavigate();
  const t = TRANSLATIONS[language];

  React.useEffect(() => {
    if (user?.type === 'INSTITUTION') {
      navigate('/');
    }
  }, [user, navigate]);
  
  const [tab, setTab] = useState<'woreda' | 'user'>('woreda');
  const myWoreda = user?.woreda || ""; 

  const sortedWoredas = [...woredaScores].sort((a,b) => b.points - a.points);
  const myIndexW = sortedWoredas.findIndex(w => w.woreda === myWoreda);
  const myScoreW = myIndexW >= 0 ? sortedWoredas[myIndexW] : null;

  const sortedUsers = [...userScores].sort((a,b) => b.points - a.points);
  const myIndexU = sortedUsers.findIndex(u => u.userId === user?.id);
  const myScoreU = myIndexU >= 0 ? sortedUsers[myIndexU] : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col pb-24 transition-colors duration-300">
      {/* Sticky Header with Glassmorphism */}
      <header className="bg-white/75 dark:bg-slate-950/75 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 p-4 sticky top-0 z-50 flex items-center gap-4 transition-colors">
        <button 
          onClick={() => navigate(-1)}
          className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="text-slate-700 dark:text-slate-300" size={18} />
        </button>
        <h1 className="font-bold text-lg font-display tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
           <Award className="text-blue-500 animate-pulse" size={20} />
           {t.leaderboards || "Leaderboards"}
        </h1>
      </header>

      <main className="flex-1 p-4 max-w-md mx-auto w-full space-y-6 animate-fade-in relative">
        {/* Modern Tab Selector with sliding layout background */}
        <div className="flex bg-slate-100/80 dark:bg-slate-900/60 rounded-xl p-1 shadow-inner relative border border-slate-200/30 dark:border-slate-800/20">
            <button 
              onClick={() => setTab('woreda')}
              className={`flex-1 py-3.5 font-bold text-xs rounded-lg transition-colors relative cursor-pointer z-10 ${
                tab === 'woreda' ? 'text-green-700 dark:text-green-300' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {tab === 'woreda' && (
                <motion.div 
                  layoutId="leaderboardTab"
                  className="absolute inset-0 bg-white dark:bg-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] rounded-lg -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              {t.neighborhoods || "Neighborhoods (Woredas)"}
            </button>
            <button 
              onClick={() => setTab('user')}
              className={`flex-1 py-3.5 font-bold text-xs rounded-lg transition-colors relative cursor-pointer z-10 ${
                tab === 'user' ? 'text-blue-750 dark:text-blue-350' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {tab === 'user' && (
                <motion.div 
                  layoutId="leaderboardTab"
                  className="absolute inset-0 bg-white dark:bg-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] rounded-lg -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              {t.topCitizens || "Top Citizens"}
            </button>
        </div>

        <AnimatePresence mode="wait">
          {tab === 'woreda' ? (
            <motion.div
              key="woreda-panel"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Personal Stats Hero */}
              <div className="bg-gradient-to-br from-green-600 to-emerald-700 dark:from-green-700 dark:to-emerald-850 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute -right-6 -bottom-6 opacity-15 transform rotate-12 text-white">
                      <Trophy size={140} />
                  </div>
                  
                  <p className="text-green-100 font-bold text-xs uppercase tracking-wider mb-1">{t.myNeighborhood || "My Neighborhood"}</p>
                  <h2 className="text-lg font-black font-display mb-3">Woreda {myWoreda}</h2>
                  
                  <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-5xl font-black font-display tracking-tight">{myScoreW ? myScoreW.points : 0}</span>
                      <span className="text-green-200 text-xs font-bold uppercase tracking-widest">{t.pts || "pts"}</span>
                  </div>
                  
                  <div className="flex gap-4 pt-4 border-t border-white/20">
                      <div className="flex-1">
                          <p className="text-green-200 text-[10px] uppercase tracking-wider font-semibold mb-1">{t.currentRank || "Current Rank"}</p>
                          <p className="font-extrabold text-2xl font-display">#{myIndexW >= 0 ? myIndexW + 1 : 'Unranked'}</p>
                      </div>
                      <div className="flex-1">
                          <p className="text-green-200 text-[10px] uppercase tracking-wider font-semibold mb-1">Status</p>
                          <p className="font-extrabold text-base">
                            {myIndexW >= 0 && myIndexW < Math.ceil(sortedWoredas.length * 0.1) ? '🔥 Top 10% Team' : 'Active Contributor'}
                          </p>
                      </div>
                  </div>
              </div>

              {/* Charity Water Prizes Card */}
              <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl p-5 border border-slate-200/50 dark:border-slate-800/60 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                  <div className="p-1.5 bg-blue-50 dark:bg-blue-950/50 rounded-lg text-blue-600 dark:text-blue-400">
                    <Gift size={16} />
                  </div>
                  <h3 className="font-extrabold text-sm font-display">{t.charityWaterRewards || "Charity Water Rewards"}</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                  {t.charityWaterRewardsDesc || "Top winning Woredas each cycle get bulk fresh water supplied directly to local community centers and charities:"}
                </p>
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 rounded-2xl border border-amber-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-amber-600 dark:text-amber-400 font-extrabold uppercase tracking-wider mb-1">1st Place</p>
                    <p className="text-lg font-black text-amber-700 dark:text-amber-300 font-display">3k L</p>
                    <p className="text-[8px] text-slate-400 font-semibold uppercase">Community</p>
                  </div>
                  <div className="p-3 bg-slate-50/50 dark:bg-slate-800/40 rounded-2xl border border-slate-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-wider mb-1">2nd Place</p>
                    <p className="text-lg font-black text-slate-700 dark:text-slate-300 font-display">2k L</p>
                    <p className="text-[8px] text-slate-400 font-semibold uppercase">Community</p>
                  </div>
                  <div className="p-3 bg-orange-50/50 dark:bg-orange-950/20 rounded-2xl border border-orange-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-orange-600 dark:text-orange-400 font-extrabold uppercase tracking-wider mb-1">3rd Place</p>
                    <p className="text-lg font-black text-orange-700 dark:text-orange-300 font-display">1k L</p>
                    <p className="text-[8px] text-slate-400 font-semibold uppercase">Community</p>
                  </div>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-[10px] text-slate-400 dark:text-slate-500 leading-normal flex items-start gap-1">
                  <span className="shrink-0">ℹ️</span>
                  <p className="italic">Only regular customer waste collection orders are eligible. Commercial and water orders are excluded.</p>
                </div>
              </div>

              {/* Global Leaderboard list */}
              <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                      <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2 font-display">
                          <TrendingUp className="text-green-500" size={18} />
                          {t.woredaRankings || "Neighborhood Rankings"}
                      </h2>
                      <span className="text-xs bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded-md text-slate-500 font-bold">{sortedWoredas.length} Teams</span>
                  </div>

                  <div className="space-y-2.5">
                      {sortedWoredas.length === 0 ? (
                          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center text-slate-500 border border-slate-200/50 dark:border-slate-800/60 shadow-sm font-medium">
                              {t.noPoints || "No points awarded this month yet. Be the first to recycle!"}
                          </div>
                      ) : (
                        sortedWoredas.map((w, idx) => (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                key={`${w.woreda}-${idx}`} 
                                className={`flex items-center gap-4 bg-white/80 dark:bg-slate-900/85 p-4 rounded-2xl border transition-all shadow-sm ${
                                  w.woreda === myWoreda 
                                    ? 'border-green-500 ring-2 ring-green-500/10' 
                                    : 'border-slate-200/50 dark:border-slate-800/60'
                                }`}
                            >
                                <div className={`w-10 h-10 flex flex-shrink-0 items-center justify-center rounded-full font-black text-sm ${
                                    idx === 0 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' : 
                                    idx === 1 ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-350' :
                                    idx === 2 ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400' :
                                    'bg-slate-100 text-slate-500 dark:bg-slate-950 dark:text-slate-500'
                                }`}>
                                    {idx + 1}
                                </div>
                                
                                <div className="flex-1">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                        Woreda {w.woreda}
                                        {w.woreda === myWoreda && (
                                          <span className="bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                                            You
                                          </span>
                                        )}
                                    </h3>
                                </div>
                                
                                <div className="text-right">
                                    <span className="font-black text-lg text-green-600 dark:text-green-400">{w.points}</span>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider">{t.pts || "pts"}</p>
                                </div>
                            </motion.div>
                        ))
                      )}
                  </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="user-panel"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Personal Stats Hero */}
              <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-850 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute -right-6 -bottom-6 opacity-15 transform rotate-12 text-white">
                      <User size={140} />
                  </div>
                  
                  <p className="text-blue-100 font-bold text-xs uppercase tracking-wider mb-1">{t.myIndividualStats || "My Individual Stats"}</p>
                  <h2 className="text-lg font-black font-display mb-3">{user?.name || 'Guest Citizen'}</h2>
                  
                  <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-5xl font-black font-display tracking-tight">{myScoreU ? myScoreU.points : 0}</span>
                      <span className="text-blue-200 text-xs font-bold uppercase tracking-widest">{t.pts || "pts"}</span>
                  </div>
                  
                  <div className="flex gap-4 pt-4 border-t border-white/20">
                      <div className="flex-1">
                          <p className="text-blue-200 text-[10px] uppercase tracking-wider font-semibold mb-1">{t.globalRank || "Global Rank"}</p>
                          <p className="font-extrabold text-2xl font-display">#{myIndexU >= 0 ? myIndexU + 1 : 'Unranked'}</p>
                      </div>
                      <div className="flex-1">
                          <p className="text-blue-200 text-[10px] uppercase tracking-wider font-semibold mb-1">{t.nextTier || "Next Tier"}</p>
                          <p className="font-extrabold text-base">Eco Champion 🌟</p>
                      </div>
                  </div>
              </div>

              {/* Citizens Money Prizes Card */}
              <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl p-5 border border-slate-200/50 dark:border-slate-800/60 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <div className="p-1.5 bg-green-50 dark:bg-green-950/50 rounded-lg text-green-600 dark:text-green-400">
                    <Gift size={16} />
                  </div>
                  <h3 className="font-extrabold text-sm font-display">{t.ecoCitizenCashPrizes || "Eco Citizen Cash Prizes"}</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                  {t.ecoCitizenCashPrizesDesc || "On monthly cycle termination, the top 5 citizens on the rankings are automatically awarded direct cash wallet balances:"}
                </p>
                <div className="grid grid-cols-5 gap-2 pt-1 font-mono">
                  <div className="p-2 bg-amber-50/50 dark:bg-amber-950/20 rounded-xl border border-amber-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-amber-600 dark:text-amber-400 font-extrabold uppercase">1st</p>
                    <p className="text-sm font-black text-amber-700 dark:text-amber-300 font-display mt-0.5">1k</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">ETB</p>
                  </div>
                  <div className="p-2 bg-slate-50/50 dark:bg-slate-800/40 rounded-xl border border-slate-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-slate-500 font-extrabold">2nd</p>
                    <p className="text-sm font-black text-slate-700 dark:text-slate-300 font-display mt-0.5">500</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">ETB</p>
                  </div>
                  <div className="p-2 bg-orange-50/50 dark:bg-orange-950/20 rounded-xl border border-orange-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-orange-500 font-extrabold">3rd</p>
                    <p className="text-sm font-black text-orange-700 dark:text-orange-300 font-display mt-0.5">300</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">ETB</p>
                  </div>
                  <div className="p-2 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-emerald-500 font-extrabold">4th</p>
                    <p className="text-sm font-black text-emerald-700 dark:text-emerald-300 font-display mt-0.5">200</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">ETB</p>
                  </div>
                  <div className="p-2 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl border border-blue-200/30 text-center shadow-inner">
                    <p className="text-[9px] text-blue-500 font-extrabold">5th</p>
                    <p className="text-sm font-black text-blue-700 dark:text-blue-300 font-display mt-0.5">100</p>
                    <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">ETB</p>
                  </div>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3.5 text-[10px] text-slate-400 dark:text-slate-500 leading-normal flex items-start gap-1">
                  <span className="shrink-0">ℹ️</span>
                  <p className="italic">Every regular waste collection scores 10 points. Commercial/institutional orders do not participate in individual awards.</p>
                </div>
              </div>

              {/* Global Leaderboard */}
              <div className="space-y-4">
                  <div className="flex items-center justify-between px-1">
                      <h2 className="text-base font-extrabold text-slate-950 dark:text-white flex items-center gap-2 font-display">
                          <TrendingUp className="text-blue-500" size={18} />
                          {t.topCitizens || "Top Citizens"}
                      </h2>
                      <span className="text-xs bg-slate-100 dark:bg-slate-900 px-2 py-1 rounded-md text-slate-500 font-bold">{sortedUsers.length} Citizens</span>
                  </div>

                  <div className="space-y-2.5">
                      {sortedUsers.length === 0 ? (
                          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center text-slate-500 border border-slate-200/50 dark:border-slate-800/60 shadow-sm font-medium">
                              {t.noPoints || "No points awarded yet. Be the first!"}
                          </div>
                      ) : (
                        sortedUsers.map((u, idx) => (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: idx * 0.05 }}
                                key={`${u.userId}-${idx}`} 
                                className={`flex items-center gap-4 bg-white/80 dark:bg-slate-900/85 p-4 rounded-2xl border transition-all shadow-sm ${
                                  u.userId === user?.id 
                                    ? 'border-blue-500 ring-2 ring-blue-500/10' 
                                    : 'border-slate-200/50 dark:border-slate-800/60'
                                }`}
                            >
                                <div className={`w-10 h-10 flex flex-shrink-0 items-center justify-center rounded-full font-black text-sm ${
                                    idx === 0 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400' : 
                                    idx === 1 ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-350' :
                                    idx === 2 ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400' :
                                    'bg-slate-100 text-slate-500 dark:bg-slate-950 dark:text-slate-500'
                                }`}>
                                    {idx + 1}
                                    
                                </div>
                                
                                <div className="flex-1">
                                    <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                                        {u.name}
                                        {u.userId === user?.id && (
                                          <span className="bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
                                            You
                                          </span>
                                        )}
                                    </h3>
                                </div>
                                
                                <div className="text-right">
                                    <span className="font-black text-lg text-blue-600 dark:text-blue-400">{u.points}</span>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider">{t.pts || "pts"}</p>
                                </div>
                            </motion.div>
                        ))
                      )}
                  </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default WoredaLeaderboard;
