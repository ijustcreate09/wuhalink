import React from 'react';
import { Order, OrderType, UserType } from '../types';
import { MapPin, Droplet, Truck, AlertTriangle, Building2, User, Ban, Phone, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';

interface JobCardProps {
  order: Order;
  onAction: (id: string) => void;
  actionLabel?: string;
  isCompact?: boolean;
  isRejected?: boolean;
}

const JobCard: React.FC<JobCardProps> = ({ order, onAction, actionLabel, isCompact, isRejected }) => {
  const { language, userProfiles, orders } = useApp();
  const t = TRANSLATIONS[language];
  
  const [customerProfile, setCustomerProfile] = React.useState<any>(null);
  React.useEffect(() => {
    const profiles = userProfiles;
    if (profiles[order.creatorId]) {
      setCustomerProfile(profiles[order.creatorId]);
    }
  }, [order.creatorId, userProfiles]);

  const childOrders = React.useMemo(() => {
    if (order.isAggregated) {
      return orders.filter(o => o.groupId === order.id);
    }
    return [];
  }, [order.isAggregated, order.id, orders]);

  // Logic for styling based on prompt requirements
  const isHospital = false; // Hospital priority (free) removed as requested

  if (order.isAggregated) {
    const hasAudio = childOrders.some(c => c.hasAudioNote);
    const audioUrl = childOrders.find(c => c.hasAudioNote)?.audioUrl;
    const isAnyEmergency = childOrders.some(c => c.isEmergency);
    
    let borderCol = "border-purple-500";
    if (isAnyEmergency) borderCol = "border-red-500";
    
    return (
      <div className={`relative mb-6 rounded-3xl border-l-[6px] ${borderCol} bg-slate-800 p-5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1`}>
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-purple-500/10 text-purple-400">
              <Truck size={24} strokeWidth={2.5} />
            </div>
            <div>
              <span className="bg-purple-500/20 text-purple-300 text-[9px] font-black uppercase px-2 py-0.5 rounded-full border border-purple-500/20 tracking-wider">
                Combined Batch
              </span>
              <h3 className="text-xl font-black font-display text-white uppercase tracking-tight mt-0.5">
                {childOrders[0]?.details?.subCity || 'Addis'} <span className="text-purple-400 font-bold ml-1">W{childOrders[0]?.details?.woreda || '1'}</span>
              </h3>
            </div>
          </div>

          {/* Audio notes speaker */}
          {hasAudio && (
            <button 
              type="button"
              onClick={(e) => { 
                  e.stopPropagation(); 
                  const url = audioUrl || 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';
                  const audio = new Audio(url); 
                  audio.play().catch(err => console.error(err)); 
              }}
              className="p-3 flex-shrink-0 bg-purple-500/10 rounded-2xl hover:bg-purple-500/20 transition-colors text-purple-400 shadow-sm animate-pulse"
              title="Play Voice Directions"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
            </button>
          )}
        </div>

        {/* Side-by-Side Child Cards */}
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-3 mb-5 px-0.5">
          {childOrders.map((child, idx) => {
            const childProfile = userProfiles[child.creatorId] || {};
            const isInst = child.creatorType === UserType.INSTITUTION || childProfile.type === UserType.INSTITUTION;
            
            return (
              <div 
                key={child.id} 
                className="min-w-[280px] max-w-[320px] bg-slate-900/60 dark:bg-black/30 border border-slate-700/50 rounded-2xl p-4 flex flex-col justify-between relative shadow-sm hover:border-purple-500/40 transition-colors"
              >
                {child.isEmergency && (
                  <div className="absolute top-3 right-3 bg-red-500/15 border border-red-500/30 text-red-500 text-[9px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider">
                    Critical
                  </div>
                )}
                
                <div className="mb-3">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                      isInst 
                        ? 'bg-purple-500/15 text-purple-400 border border-purple-500/25' 
                        : 'bg-blue-500/15 text-blue-400 border border-blue-500/25'
                    }`}>
                      {isInst ? '🏢 Corporate' : '🏠 Household'}
                    </span>
                    <span className="text-slate-500 text-xs font-bold">Stop {idx + 1}</span>
                  </div>
                  
                  <h4 className="font-extrabold text-white text-base leading-snug line-clamp-1">
                    {childProfile.name || child.clientName || 'Customer'}
                  </h4>
                  <p className="text-slate-400 text-xs mt-0.5 flex items-center gap-1">
                    <MapPin size={12} className="text-slate-500" />
                    {child.details?.landmark || 'Addis Ababa'}
                  </p>
                </div>

                <div className="flex gap-2 flex-wrap">
                  <span className="bg-blue-500/10 text-blue-400 px-2 py-1 rounded-xl font-mono font-black text-[10px] border border-blue-500/20 uppercase tracking-wider">
                    {parseInt(child.details?.quantity?.toString().replace(/\D/g, "") || "1000", 10)}L
                  </span>
                  {child.details?.hoseLength && (
                    <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-xl font-mono font-bold text-[10px] border border-slate-700/50">
                      Hose: {child.details.hoseLength}m
                    </span>
                  )}
                  {child.details?.floorLevel && (
                    <span className="bg-slate-800 text-slate-300 px-2 py-1 rounded-xl font-mono font-bold text-[10px] border border-slate-700/50">
                      Floor: {child.details.floorLevel}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Outer Accept Button */}
        <button 
          type="button"
          onClick={() => onAction(order.id)}
          className="w-full font-black font-display uppercase tracking-wider text-sm py-4 bg-white hover:bg-slate-100 text-slate-950 rounded-2xl transition-all shadow-[0_4px_14px_rgba(255,255,255,0.15)] active:scale-95 cursor-pointer"
        >
          {actionLabel || t.acceptJob}
        </button>
      </div>
    );
  }

  let borderColor = "border-blue-500";
  let bgColor = "bg-slate-800";
  let pulse = "";
  let accentColor = "text-blue-400";
  let textColor = "text-white";
  
  if (isRejected) {
    borderColor = "border-slate-700";
    bgColor = "bg-slate-900";
    accentColor = "text-slate-600";
    textColor = "text-slate-500";
  } else if (isHospital) {
    borderColor = "border-red-600";
    bgColor = "bg-red-900/40"; 
    pulse = "animate-pulse";
    accentColor = "text-red-400";
  } else if (order.isEmergency) {
    borderColor = "border-red-500";
    accentColor = "text-red-400";
  }

  return (
    <div className={`relative mb-4 rounded-3xl border-l-[6px] ${borderColor} ${bgColor} ${isCompact ? 'p-4' : 'p-5'} shadow-sm transition-all duration-300 ${isRejected ? 'opacity-50 grayscale' : 'hover:shadow-md hover:-translate-y-1'}`}>
      {/* Rejected Overlay Icon */}
      {isRejected && (
        <div className="absolute top-4 right-4 text-slate-500/30">
            <Ban size={28} strokeWidth={2.5} />
        </div>
      )}

      {/* Pulse Effect for New/Critical */}
      {!isRejected && (isHospital || order.isEmergency) && (
        <div className={`absolute top-0 right-4 px-3 py-1 bg-red-500/10 border-x border-b border-red-500/20 text-red-500 rounded-b-xl text-[10px] font-black uppercase tracking-widest ${pulse}`}>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span> Critical</span>
        </div>
      )}

      {/* Header: Sub-City + Woreda */}
      <div className={`flex justify-between items-start mb-4 ${(!isRejected && (isHospital || order.isEmergency)) ? 'pt-4' : ''}`}>
        <div className="flex items-center gap-3.5">
          <div className={`p-3 rounded-2xl ${
            isHospital || order.isEmergency 
              ? 'bg-red-50 dark:bg-red-500/10 text-red-500' 
              : isRejected
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                : 'bg-blue-50 dark:bg-blue-500/10 text-blue-500'
          }`}>
            {order.type === OrderType.WATER ? <Droplet size={isCompact ? 20 : 24} strokeWidth={2.5} /> : <Truck size={isCompact ? 20 : 24} strokeWidth={2.5} />}
          </div>
          <div>
             <h3 className={`${isCompact ? 'text-lg' : 'text-xl'} font-black font-display text-slate-900 dark:text-white uppercase tracking-tight`}>
               {order.details.subCity || customerProfile?.subCity || 'Addis Ababa'} <span className="text-slate-400 dark:text-slate-500 font-bold ml-1">W{order.details.woreda || customerProfile?.woreda || '1'}</span>
             </h3>
             <p className={`${isRejected ? 'text-slate-500' : 'text-slate-500 dark:text-slate-400'} text-xs font-semibold flex items-center gap-1.5 mt-0.5`}>
               <MapPin size={14} className={isRejected ? 'text-slate-400' : 'text-slate-400'} />
               {customerProfile?.name || 'Customer location'}
             </p>
             {order.details.branchName && (
               <p className="text-purple-600 dark:text-purple-400 text-[10px] font-black flex items-center gap-1 mt-1 uppercase tracking-widest bg-purple-500/10 dark:bg-purple-500/5 px-2 py-1 rounded-lg w-max border border-purple-500/10">
                 🏢 Branch: {order.details.branchName}
               </p>
             )}
          </div>
        </div>
        
        {/* Play Sound Button */}
        {order.hasAudioNote && !isRejected && (
          <button 
            onClick={(e) => { 
                e.stopPropagation(); 
                const url = order.audioUrl || 'https://actions.google.com/sounds/v1/alarms/beep_short.ogg';
                const audio = new Audio(url); 
                audio.play().catch(err => console.error(err)); 
            }}
            className="p-3 flex-shrink-0 bg-blue-50 dark:bg-blue-500/10 rounded-2xl hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors text-blue-600 dark:text-blue-400 shadow-sm"
            title="Play Audio Directions"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>
          </button>
        )}
      </div>

      {/* Details Badges */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {order.type === OrderType.WATER ? (
           <>
              {order.isEventBottles || order.details.isEventBottles ? (
                <div className="w-full space-y-2.5 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap gap-2">
                    <span className="bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-100 dark:border-teal-500/20 px-2.5 py-1.5 rounded-xl font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="text-sm">🎈</span> Event: {order.details.eventType || 'Special Occasion'}
                    </span>
                    <span className="bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-100 dark:border-blue-500/20 px-2.5 py-1.5 rounded-xl font-mono font-bold text-[10px] uppercase tracking-wider">
                      {order.details.bottleType || 'ARKI'} ({order.details.bottleSize || '500ML'})
                    </span>
                    <span className="bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-100 dark:border-purple-500/20 px-2.5 py-1.5 rounded-xl font-mono font-bold text-[10px] uppercase tracking-wider">
                      {order.details.packsCount || 10} packs ({order.details.totalBottlesCount || 240} pcs)
                    </span>
                  </div>
                  {(order.details.coolerBoxes || order.details.customLabels) && (
                    <div className="flex flex-wrap gap-2 text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400 tracking-wider">
                      {order.details.coolerBoxes && <span className="flex items-center gap-1.5">❄️ Cooler boxes leased</span>}
                      {order.details.customLabels && <span className="flex items-center gap-1.5">🏷️ Personalized labels</span>}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <span className={`${isRejected ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400 border-blue-100 dark:border-blue-500/20'} px-3 py-1.5 rounded-xl font-mono font-black text-xs border tracking-wider`}>
                    {parseInt(order.details.quantity?.toString().replace(/\D/g, "") || "5000", 10)}L
                  </span>
                  {order.details.hoseLength && (
                      <span className={`${isRejected ? 'bg-slate-100' : 'bg-slate-50 dark:bg-slate-900'} text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl font-mono font-bold text-xs border border-slate-200 dark:border-slate-800 tracking-wider`}>
                        Hose: {order.details.hoseLength}m
                      </span>
                  )}
                  {order.details.floorLevel && (
                      <span className={`${isRejected ? 'bg-slate-100' : 'bg-slate-50 dark:bg-slate-900'} text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-xl font-mono font-bold text-xs border border-slate-200 dark:border-slate-800 tracking-wider`}>
                        Floor: {order.details.floorLevel}
                      </span>
                  )}
                </>
              )}
           </>
         ) : (
            <span className={`${isRejected ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20'} px-3 py-1.5 rounded-xl font-mono font-black text-xs border tracking-wider`}>
              {order.details.wasteCategory === 'LIQUID' 
                ? `Liquid Septic • Suction/Vacuum`
                : `${order.details.weight} Bags/Madaberia • ${order.details.materials?.join(', ') || 'Recyclables'}`
              }
            </span>
         )}
        {!isRejected && order.isEmergency && !isHospital && (
           <span className="bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 px-3 py-1.5 rounded-xl font-mono font-black text-xs border border-amber-100 dark:border-amber-500/20 tracking-wider">
             +200 Birr
           </span>
        )}
        {order.isSubscription && (
           <span className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 px-3 py-1.5 rounded-xl font-mono font-bold text-[10px] border border-indigo-100 dark:border-indigo-500/20 uppercase tracking-wider flex items-center gap-1.5">
             <RefreshCw size={12} className="animate-spin-slow" /> Sub: {order.subscriptionFrequency || 'Recurring'}
           </span>
        )}
      </div>

      {/* Customer Photo Attachment Preview */}
      {order.details.photoUrl && (
        <div className="mb-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 max-h-32 shadow-sm">
          <img src={order.details.photoUrl} alt="Customer site visit" className="w-full h-32 object-cover opacity-90 hover:opacity-100 transition-opacity" />
        </div>
      )}

      {/* Contact Details (if accepted/arriving) */}
      {(order.status === 'ACCEPTED' || order.status === 'ARRIVING') && (
        <div className="mb-5 px-4 py-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <div>
            <span className="text-slate-400 dark:text-slate-500 font-bold block uppercase text-[9px] tracking-widest mb-0.5">Contact Person</span>
            <span className="font-black text-slate-900 dark:text-white text-sm">{order.clientName || 'Abebe Kebede'}</span>
          </div>
          <div className="flex items-center gap-3">
             <a 
               href={`tel:${order.clientPhone || '0911000003'}`}
               className="font-mono text-blue-600 dark:text-blue-400 hover:underline font-bold text-sm flex items-center gap-2 py-1.5 px-3 rounded-xl bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
               onClick={(e) => e.stopPropagation()}
             >
                <Phone size={14} strokeWidth={2.5} />
                {order.clientPhone || '0911000003'}
             </a>
          </div>
        </div>
      )}

      {/* Thumb-Zone Action Button */}
      <button 
        onClick={() => !isRejected && onAction(order.id)}
        disabled={isRejected || (order.status === 'ACCEPTED' && order.price === undefined && order.creatorType !== UserType.INSTITUTION && order.priceProposalStatus === 'PENDING')}
        className={`w-full font-black font-display uppercase tracking-wider ${isCompact ? 'text-sm py-3' : 'text-sm py-3.5'} rounded-xl transition-all ${
            isRejected 
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none' 
                : order.status === 'ACCEPTED' && order.price === undefined && order.creatorType !== UserType.INSTITUTION 
                  ? (order.priceProposalStatus === 'PENDING' 
                      ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 cursor-not-allowed border border-amber-200 dark:border-amber-500/20' 
                      : 'bg-amber-500 hover:bg-amber-600 text-white shadow-[0_4px_14px_0_rgba(245,158,11,0.39)]')
                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 shadow-[0_4px_14px_0_rgba(0,0,0,0.1)] active:scale-95'
        }`}
      >
        {isRejected 
          ? 'Job Rejected' 
          : (order.status === 'ACCEPTED' && order.price === undefined && order.creatorType !== UserType.INSTITUTION) 
            ? (order.priceProposalStatus === 'PENDING' ? '⏳ Handshake Pending' : '💬 Negotiate Custom Price')
            : (actionLabel || t.acceptJob)
        }
      </button>
    </div>
  );
};

export default JobCard;