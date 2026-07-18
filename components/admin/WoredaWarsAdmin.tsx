import React, { useState } from "react";
import { useApp } from "../../context/AppContext";
import { Trophy, RefreshCw, Archive, Medal, Award, ChevronDown, ChevronUp, User, Activity } from "lucide-react";

const WoredaWarsAdmin: React.FC = () => {
  const { woredaScores, woredaArchive, closeWoredaCycle } = useApp();
  const [expandedArchiveStamp, setExpandedArchiveStamp] = useState<number | null>(null);

  const sortedScores = [...woredaScores].sort((a, b) => b.points - a.points);
  
  const toggleArchive = (timestamp: number) => {
    if (expandedArchiveStamp === timestamp) setExpandedArchiveStamp(null);
    else setExpandedArchiveStamp(timestamp);
  };
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Trophy className="text-yellow-500" /> Woreda Wars
        </h2>
        <button
          onClick={closeWoredaCycle}
          disabled={woredaScores.length === 0}
          className="bg-red-900/30 text-red-500 border border-red-500/50 hover:bg-red-900/50 hover:border-red-500 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw size={18} /> Close Monthly Cycle
        </button>
      </div>

      {/* Cycle Rules and Prizes Callout */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-yellow-500">
          <Trophy size={18} />
          <h4 className="text-sm font-bold uppercase tracking-wider">
            Active Woreda Wars Rules &amp; Cycle Payouts
          </h4>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Woreda Wars ranks standard/household recycling participation. On termination, the system automatically awards the top 5 citizens with cash balances and allocates water charity liters to top 3 woredas:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800/50">
            <p className="text-xs font-bold text-green-400 mb-1 flex items-center gap-1">💸 Citizen Cash Prizes (Top 5 Leaderboard)</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              1st: <span className="text-slate-900 dark:text-white font-mono font-bold">1,000 Birr</span> | 2nd: <span className="text-slate-900 dark:text-white font-mono font-bold">500 Birr</span> | 3rd: <span className="text-slate-900 dark:text-white font-mono font-bold">300 Birr</span> | 4th: <span className="text-slate-900 dark:text-white font-mono font-bold">200 Birr</span> | 5th: <span className="text-slate-900 dark:text-white font-mono font-bold">100 Birr</span>
            </p>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800/50">
            <p className="text-xs font-bold text-blue-400 mb-1 flex items-center gap-1">💧 Water Charity Rewards (Top 3 Woredas)</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              1st: <span className="text-slate-900 dark:text-white font-mono font-bold">3,000 Litres</span> | 2nd: <span className="text-slate-900 dark:text-white font-mono font-bold">2,000 Litres</span> | 3rd: <span className="text-slate-900 dark:text-white font-mono font-bold">1,000 Litres</span>
            </p>
          </div>
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800/40 pt-2 italic">
          ℹ️ Rules check: Point collection is restricted to standard/regular household waste orders. Institutions and water orders are completely excluded from scoring.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="text-green-500" size={18} /> Current Leaderboard
            </h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto min-h-[300px]">
            {sortedScores.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <Trophy size={48} className="mb-4 opacity-20" />
                <p>No woreda points recorded for this cycle yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {sortedScores.map((score, idx) => (
                  <div key={score.woreda} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${idx === 0 ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' : idx === 1 ? 'bg-slate-300/20 text-slate-600 dark:text-slate-300 border border-slate-300/30' : idx === 2 ? 'bg-orange-500/20 text-orange-500 border border-orange-500/30' : 'bg-slate-800 text-slate-500'}`}>
                        {idx + 1}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Woreda {score.woreda}</p>
                        <p className="text-sm text-slate-500 text-xs">Administrative Zone</p>
                      </div>
                    </div>
                    <div className="text-right">
                       <p className="text-xl font-black text-green-500">{score.points}</p>
                       <p className="text-xs text-slate-500 tracking-wider uppercase">Points</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Archive className="text-blue-500" size={18} /> Permanent Archive
            </h3>
          </div>
          <div className="p-4 flex-1 overflow-y-auto max-h-[500px]">
              {woredaArchive.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 min-h-[300px]">
                  <Archive size={48} className="mb-4 opacity-20" />
                  <p>No past monthly cycles archived yet.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {woredaArchive.sort((a, b) => b.timestamp - a.timestamp).map((record) => {
                    const topWoreda = [...record.woredaScores].sort((a, b) => b.points - a.points)[0];
                    return (
                      <div key={record.timestamp} className="bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
                        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3 cursor-pointer" onClick={() => toggleArchive(record.timestamp)}>
                           <div className="flex items-center gap-2">
                             <h4 className="font-bold text-slate-600 dark:text-slate-300">{record.monthYear}</h4>
                             {expandedArchiveStamp === record.timestamp ? <ChevronUp size={16} className="text-slate-500"/> : <ChevronDown size={16} className="text-slate-500"/>}
                           </div>
                           <span className="text-xs text-slate-500">{new Date(record.timestamp).toLocaleDateString()}</span>
                        </div>
                        
                        {!expandedArchiveStamp || expandedArchiveStamp !== record.timestamp ? (
                          topWoreda ? (
                            <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleArchive(record.timestamp)}>
                               <div className="p-3 bg-yellow-500/10 rounded-xl text-yellow-500">
                                  <Medal size={24} />
                               </div>
                               <div>
                                  <p className="text-sm text-slate-500 dark:text-slate-400">Winning Neighborhood</p>
                                  <p className="text-lg font-bold text-slate-900 dark:text-white">Woreda {topWoreda.woreda}</p>
                               </div>
                               <div className="ml-auto text-right">
                                  <p className="font-black text-green-500">{topWoreda.points} pts</p>
                               </div>
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500 italic">No score data for this cycle</p>
                          )
                        ) : (
                          <div className="space-y-6 mt-2 animate-in fade-in slide-in-from-top-2 duration-300">
                             <div>
                               <h5 className="text-xs font-bold text-blue-400 mb-3 flex items-center gap-2 uppercase tracking-wider">
                                 <Trophy size={14} /> Top 3 Woredas
                               </h5>
                               <div className="space-y-2">
                                 {[...record.woredaScores].sort((a, b) => b.points - a.points).slice(0, 3).map((w, idx) => (
                                   <div key={w.woreda} className="flex justify-between items-center bg-slate-800/50 p-2 rounded-lg border border-slate-200 dark:border-slate-800/50">
                                     <div className="flex items-center gap-3">
                                       <span className={`font-bold w-5 text-center ${idx === 0 ? 'text-yellow-500' : idx === 1 ? 'text-slate-600 dark:text-slate-300' : 'text-orange-500'}`}>
                                         #{idx + 1}
                                       </span>
                                       <span className="text-slate-200 font-medium text-sm">Woreda {w.woreda}</span>
                                     </div>
                                     <span className="text-green-400 font-bold text-sm">{w.points} pts</span>
                                   </div>
                                 ))}
                               </div>
                             </div>

                             <div>
                               <h5 className="text-xs font-bold text-green-400 mb-3 flex items-center gap-2 uppercase tracking-wider">
                                 <User size={14} /> Top 5 Contributing Citizens
                               </h5>
                               {record.customerScores && record.customerScores.length > 0 ? (
                                 <div className="space-y-2">
                                   {[...record.customerScores].sort((a, b) => b.points - a.points).slice(0, 5).filter(c => c.points > 0).map((c, idx) => {
                                     const prizes = [1000, 500, 300, 200, 100];
                                     return (
                                       <div key={c.userId} className="flex justify-between items-center bg-slate-800/50 p-2 rounded-lg border border-slate-200 dark:border-slate-800/50">
                                         <div className="flex items-center gap-3">
                                           <span className={`font-bold w-5 text-center text-slate-500 text-xs`}>
                                             #{idx + 1}
                                           </span>
                                           <div>
                                             <span className="text-slate-200 font-medium text-sm block">{c.name}</span>
                                             <span className="text-[10px] text-slate-500 font-mono">ID: {c.userId.slice(-4).toUpperCase()}</span>
                                           </div>
                                         </div>
                                         <div className="text-right">
                                           <span className="text-green-400 font-bold text-sm block">{c.points} pts</span>
                                           <span className="text-yellow-500 font-bold text-[10px]">+{prizes[idx]} ETB</span>
                                         </div>
                                       </div>
                                     );
                                   })}
                                 </div>
                               ) : (
                                 <p className="text-xs text-slate-500 italic px-2">No citizen records found for this cycle.</p>
                               )}
                             </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};


export default WoredaWarsAdmin;
