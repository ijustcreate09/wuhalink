import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS, SUB_CITIES, WOREDAS, WASTE_MATERIALS, WATER_SCHEDULES, isWaterFlowingToday } from '../constants';
import { Order, OrderStatus, OrderType, UserType, Language } from '../types';
import { formatDate, getRelativeTime } from '../utils/dateUtils';
import { Clock, CheckCircle, Truck, MapPin, Recycle, Droplet, Check, Loader, Share2, Volume2, Star, RefreshCw, XCircle, Activity, Award, Edit2, Phone, Coins, Smartphone, CreditCard, CheckCircle2, Copy, ShieldCheck, Briefcase, Banknote, HelpCircle, AlertTriangle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CorporateWallet } from '../components/CorporateWallet';
import { motion, AnimatePresence } from 'motion/react';

const OrderTimeline: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const { language } = useApp();
  const effectiveStatus = status === OrderStatus.GROUPED ? OrderStatus.PENDING : status;
  
  const steps = [
    { 
      id: OrderStatus.PENDING, 
      label: status === OrderStatus.GROUPED 
        ? (language === Language.AMHARIC ? 'የተሰባሰበ' : 'Batched') 
        : (language === Language.AMHARIC ? 'በመጠባበቅ ላይ' : 'Pending'), 
      icon: Clock 
    },
    { 
      id: OrderStatus.ACCEPTED, 
      label: language === Language.AMHARIC ? 'ተቀባይነት አግኝቷል' : 'Accepted', 
      icon: CheckCircle 
    },
    { 
      id: OrderStatus.ARRIVING, 
      label: language === Language.AMHARIC ? 'እየመጣ ነው' : 'Arriving', 
      icon: Truck 
    },
    { 
      id: OrderStatus.COMPLETED, 
      label: language === Language.AMHARIC ? 'ተጠናቋል' : 'Done', 
      icon: Check 
    }
  ];

  // Map status to index for progress calculation
  const statusOrder = [OrderStatus.PENDING, OrderStatus.ACCEPTED, OrderStatus.ARRIVING, OrderStatus.COMPLETED];
  const currentIndex = statusOrder.indexOf(effectiveStatus);

  // If status is cancelled, show simple cancelled state
  if (status === OrderStatus.CANCELLED) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg text-center text-red-600 dark:text-red-400 font-bold mb-4 flex items-center justify-center gap-2">
        <XCircle size={16} />
        {language === Language.AMHARIC ? 'ትዕዛዙ ተሰርዟል' : 'Order Cancelled'}
      </div>
    );
  }

  return (
    <div className="mb-6 px-1">
      <div className="relative flex items-center justify-between">
        {/* Connecting Line background */}
        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1 bg-slate-200 dark:bg-slate-700 -z-0"></div>
        
        {/* Active Line Progress */}
        <div 
          className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1 bg-blue-500 transition-all duration-500 -z-0"
          style={{ width: `${(currentIndex / (steps.length - 1)) * 100}%` }}
        ></div>

        {steps.map((step, idx) => {
          const isActive = idx === currentIndex;
          const isCompleted = idx < currentIndex;
          const Icon = step.icon;

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center group">
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                  isActive 
                    ? 'bg-blue-600 border-blue-600 text-white scale-110 shadow-lg shadow-blue-500/30' 
                    : isCompleted 
                      ? 'bg-blue-600 border-blue-600 text-white' 
                      : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-400'
                }`}
              >
                <Icon size={14} />
              </div>
              <span className={`text-[10px] font-bold mt-1 absolute -bottom-5 w-max transition-colors ${
                isActive || isCompleted ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'
              }`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
      <div className="h-4"></div> {/* Spacer for labels */}
    </div>
  );
};

const StatusCard: React.FC<{ order: Order }> = ({ order }) => {
  const { user, orders, language, addOrder, showToast, cancelOrder, modifyOrder, selectPaymentMethod, userProfiles } = useApp();
  const t = TRANSLATIONS[language];
  const [isEditing, setIsEditing] = useState(false);
  const [editSubCity, setEditSubCity] = useState(user?.subCity || '');
  const [editWoreda, setEditWoreda] = useState(user?.woreda || '');
  const [editLandmark, setEditLandmark] = useState(user?.aliasName || '');
  const [editScheduledDate, setEditScheduledDate] = useState(order.scheduledDate || '');
  
  // Water specific
  const [editQuantity, setEditQuantity] = useState(order.details.quantity?.toString() || '5000');
  const [editHoseLength, setEditHoseLength] = useState(order.details.hoseLength?.toString() || '15');
  const [editFloorLevel, setEditFloorLevel] = useState(order.details.floorLevel || 'Ground');
  const [editHospitalPriority, setEditHospitalPriority] = useState(!!order.details.hospitalPriority);

  // Event Bottled Water specific
  const [editIsEventBottles] = useState(!!(order.isEventBottles || order.details?.isEventBottles));
  const [editEventType, setEditEventType] = useState<'Wedding' | 'Corporate Meeting' | 'General Event' | 'Private Party'>(order.details?.eventType || 'Wedding');
  const [editBottleType, setEditBottleType] = useState<'ARKI' | 'YES' | 'ONE'>(order.details?.bottleType || 'ARKI');
  const [editBottleSize, setEditBottleSize] = useState<'500ML' | '1L' | '2L'>(order.details?.bottleSize || '500ML');
  const [editPacksCount, setEditPacksCount] = useState<number>(order.details?.packsCount || 10);
  const [editCoolerBoxes, setEditCoolerBoxes] = useState<boolean>(!!order.details?.coolerBoxes);
  const [editCustomLabels, setEditCustomLabels] = useState<boolean>(!!order.details?.customLabels);

  // Waste specific
  const [editWeight, setEditWeight] = useState(order.details.weight?.toString() || '10');
  const [editMaterials, setEditMaterials] = useState<string[]>(order.details.materials || []);

  const [editIsEmergency, setEditIsEmergency] = useState(!!order.isEmergency);
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);

  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (order.status === OrderStatus.ACCEPTED && order.creatorType !== UserType.INSTITUTION && !order.priceProposal && order.acceptedAt) {
      setElapsed(Math.floor((Date.now() - order.acceptedAt) / 1000));
      const interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - order.acceptedAt!) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [order.status, order.priceProposal, order.acceptedAt, order.creatorType]);

  // Calculate available corporate credit
  const userCreditLimit = user?.creditLimit || 50000;
  const corporateCompletedOrdersOnCredit = useMemo(() => orders.filter(
    (o) => o.creatorId === user?.id && o.status === OrderStatus.COMPLETED && o.paymentMethod === 'CREDIT'
  ), [orders, user?.id]);
  const totalSpend = corporateCompletedOrdersOnCredit.reduce((sum, o) => sum + (o.price || 0), 0);
  const remainingCredit = userCreditLimit - totalSpend;
  const canUseCredit = order.price ? remainingCredit >= order.price : true;

  // Helper for TTS
  const speakStatus = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Helper for Sharing
  const handleShare = async () => {
    if (navigator.vibrate) navigator.vibrate(50);
    const text = `Tracking my WuhaLink Order: ${order.type} to ${user?.subCity}. Status: ${order.status}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'WuhaLink Order', text });
      } catch (err) { console.log('Share failed', err); }
    } else {
      navigator.clipboard.writeText(text);
      showToast('Copied to clipboard', 'info');
    }
  };

  // Helper for Reorder
  const handleReorder = () => {
    if (navigator.vibrate) navigator.vibrate(50);
    const newOrder = {
        ...order,
        id: Date.now().toString(),
        status: OrderStatus.PENDING,
        createdAt: Date.now(),
        history: [{ timestamp: Date.now(), action: 'Re-ordered', actor: 'User' }],
        verificationCode: Math.floor(1000 + Math.random() * 9000).toString(),
        // Reset dynamic fields
        driverId: undefined,
        price: undefined
    };
    addOrder(newOrder); 
  };
  
  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-3xl p-6 shadow-sm border border-slate-200/50 dark:border-slate-800/60 mb-5 transition-all hover:shadow-md duration-300 relative overflow-hidden">
      <div className="flex justify-between items-start mb-5">
        <div className="flex items-center gap-3.5">
          <div className={`p-3 rounded-2xl ${order.type === OrderType.WATER ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'}`}>
            {order.type === OrderType.WATER ? <Droplet size={20} className="stroke-[2.5]" /> : <Recycle size={20} className="stroke-[2.5]" />}
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2 font-display">
              {order.type === OrderType.WATER ? t.water : t.waste}
              {order.synced === false && (
                <span className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1.5 border border-amber-500/10">
                  <Activity size={10} className="animate-pulse" /> Queued
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider mt-0.5">
              {formatDate(order.createdAt)} • {getRelativeTime(order.createdAt)}
            </p>
          </div>
        </div>
        
        <div className="flex gap-1.5">
            <button 
                onClick={() => speakStatus(`Your order is ${order.status}`)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                title="Read Status"
            >
                <Volume2 size={18} />
            </button>
            <button 
                onClick={handleShare}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                title="Share Order"
            >
                <Share2 size={18} />
            </button>
        </div>
      </div>

      {/* Visual Timeline */}
      <OrderTimeline status={order.status} />

      {order.isSubscription && (
        <div className="mt-4 p-4 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 rounded-xl flex flex-col gap-1.5 text-xs animate-fade-in">
          <div className="flex items-center gap-1.5 text-indigo-800 dark:text-indigo-400 font-bold uppercase tracking-wider">
            <Clock size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>Regular Subscription Schedule</span>
          </div>
          <div className="text-slate-600 dark:text-slate-300 flex flex-wrap gap-2 items-center">
            <span className="bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-bold px-2 py-0.5 rounded">
              {order.subscriptionFrequency === 'WEEKLY' ? 'Weekly Delivery' : 'Monthly Delivery'}
            </span>
            {order.subscriptionFrequency === 'WEEKLY' && order.subscriptionDays && (
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Scheduled Days: {order.subscriptionDays.join(', ')}
              </span>
            )}
            {order.subscriptionFrequency === 'MONTHLY' && order.subscriptionMonthDay && (
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                Scheduled Day: #{order.subscriptionMonthDay} of Month
              </span>
            )}
          </div>
        </div>
      )}

      {/* Driver accepted but price proposal is not yet submitted */}
      {order.status === OrderStatus.ACCEPTED && order.creatorType !== UserType.INSTITUTION && !order.priceProposal && (
        <div className="mt-4 p-5 bg-blue-50/50 dark:bg-blue-950/10 rounded-2xl border-2 border-dashed border-blue-200 dark:border-blue-900/40 flex flex-col gap-3 text-slate-900 dark:text-slate-100">
           <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-950 rounded-xl text-blue-600 dark:text-blue-400 shrink-0">
                 <Loader size={18} className="animate-spin text-blue-600" />
              </div>
              <div className="space-y-1 w-full">
                 <div className="flex justify-between items-center">
                   <h4 className="font-extrabold text-sm text-blue-800 dark:text-blue-300 uppercase tracking-wide">
                     {order.creatorType === UserType.INSTITUTION ? 'Driver Assigned & Dispatching' : 'Driver Assigned & Preparing Price'}
                   </h4>
                   <span className="text-xs font-bold font-mono text-blue-600 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                     {Math.floor(elapsed / 60)}:{(elapsed % 60).toString().padStart(2, '0')}
                   </span>
                 </div>
                 <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {order.creatorType === UserType.INSTITUTION 
                      ? "A driver has accepted your request and is currently on their way. Institutional orders use standard fixed tariff prices which are automatically calculated." 
                      : "A driver has accepted your request and is currently setting up their custom price proposal. You will see the proposed price here shortly to Accept or Reject."}
                 </p>
                 
                 {elapsed >= 180 && (
                   <div className="mt-3 p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-2 text-red-800 dark:text-red-300 animate-pulse text-xs font-semibold">
                     <AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                     <span>
                       Driver response is delayed (over 3 mins). If they don't propose a price within 5 minutes, this order will be auto-reposted to other drivers! Time remaining: {Math.max(0, Math.ceil((300 - elapsed) / 60))}m {Math.max(0, (300 - elapsed) % 60)}s
                     </span>
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}



      {/* Driver Assigned & Traveling UI */}
      {order.status === OrderStatus.ACCEPTED && order.driverId && order.priceProposalStatus === 'ACCEPTED' && (
         <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-xl border border-blue-150 dark:border-blue-900/50 flex flex-col gap-2.5 animate-fade-in text-slate-900 dark:text-slate-100">
             <div className="flex justify-between items-center">
                 <p className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                     <Truck size={14} className="animate-pulse text-blue-600" />
                     Driver is on their way
                 </p>
                 <span className="text-xs bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 font-black px-2.5 py-1 rounded font-mono">
                     {order.price} ETB
                 </span>
             </div>
             
             {/* Real-time Customer-Facing Carrier Profile */}
              {order.driverId && (
                <div className="bg-white dark:bg-slate-900/40 rounded-xl p-3.5 border border-slate-200 dark:border-slate-800 text-left space-y-2">
                  <p className="text-[9px] text-slate-400 font-extrabold uppercase tracking-wider">🪪 Verified Carrier Partner Profile</p>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-black text-slate-800 dark:text-white">
                        {userProfiles[order.driverId]?.name || 'Amare Abebe'}
                      </p>
                      <p className="text-[11px] text-slate-500 font-bold mt-0.5">
                        ID Number: <span className="text-blue-600 dark:text-blue-400 font-mono">{userProfiles[order.driverId]?.nationalId || 'ETH-77291'}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 font-bold">
                        Vehicle Plate: <span className="text-orange-500 dark:text-orange-400 font-mono">{userProfiles[order.driverId]?.plateNumber || 'AA-3-A5582'}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 font-bold">
                        Phone: <span className="text-slate-700 dark:text-slate-300 font-mono">{userProfiles[order.driverId]?.phoneNumber || '0911000001'}</span>
                      </p>
                    </div>
                    <a 
                      href={`tel:${userProfiles[order.driverId]?.phoneNumber || '0911000001'}`}
                      className="p-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold inline-block active:scale-95 transition-all shadow-md"
                      title="Call Driver"
                    >
                      <Phone size={16} />
                    </a>
                  </div>
                </div>
              )}
                 
             <p className="text-[11px] text-slate-500 mt-0.5 text-center leading-relaxed">
                 The price has been lock-agreed at {order.price} ETB. Provide your payment verification code to the driver once they arrive.
             </p>
         </div>
      )}

      {/* Driver Arrived Special UI */}
      {order.status === OrderStatus.ARRIVING && (
         <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-100 dark:border-orange-800/50 flex flex-col items-center animate-fade-in text-slate-900 dark:text-white">
            <p className="text-sm font-bold text-orange-700 dark:text-orange-300 mb-2 flex items-center gap-2">
              <Truck size={16} className="animate-bounce" />
              {t.driverHere}
            </p>

            {order.price === undefined ? (
                <div className="w-full bg-white dark:bg-slate-900 p-4 rounded-lg border border-slate-200 dark:border-slate-700 text-center">
                    <div className="flex justify-center mb-2">
                        <Loader className="animate-spin text-blue-500" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {order.creatorType === UserType.INSTITUTION ? 'Standard Fixed Price Applied' : 'Negotiating Price...'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {order.creatorType === UserType.INSTITUTION 
                        ? 'The standard fixed tariff pricing applies automatically for this institutional order.' 
                        : 'Please agree on a final amount with the driver. He will send it to your phone.'}
                    </p>
                </div>
            ) : !order.paymentMethod ? (
                <div className="w-full bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-4">
                    <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 dark:text-slate-200 uppercase tracking-wide">Driver requests verification code</h4>
                        <p className="text-xs text-slate-500">Please choose your payment method first to unlock and generate your 4-digit code:</p>
                    </div>

                    <div className="bg-green-50 dark:bg-green-950/20 py-2.5 rounded-lg border border-green-150 dark:border-green-900/40 text-center">
                        <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Agreed Price</span>
                        <span className="text-xl font-black text-green-700 dark:text-green-400 font-mono">{order.price} ETB</span>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                        <button
                          onClick={() => selectPaymentMethod(order.id, 'CASH')}
                          className="w-full py-3 bg-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs rounded-lg transition-colors border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Coins size={14} className="text-yellow-600" />
                          Pay with Direct Cash
                        </button>
                        <button
                          onClick={() => selectPaymentMethod(order.id, 'TELEBIRR')}
                          className="w-full py-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs rounded-lg transition-colors border border-blue-200 dark:border-blue-800 cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Smartphone size={14} className="text-blue-500" />
                          Pay via Telebirr
                        </button>
                        {user?.type === UserType.INSTITUTION && (
                          <div className="flex flex-col gap-1 w-full relative group">
                            <button
                              onClick={() => {
                                if (canUseCredit) selectPaymentMethod(order.id, 'CREDIT');
                              }}
                              disabled={!canUseCredit}
                              className={`w-full py-3 font-extrabold text-xs rounded-lg transition-all border flex items-center justify-center gap-2 shadow-sm ${
                                canUseCredit 
                                  ? 'bg-purple-50 hover:bg-purple-100 dark:bg-purple-900/40 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800 cursor-pointer transform hover:scale-[1.01]' 
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700 cursor-not-allowed opacity-70'
                              }`}
                            >
                              <CreditCard size={14} className={canUseCredit ? "text-purple-500" : "text-slate-400 dark:text-slate-500"} />
                              Order on Credit (Postpaid)
                            </button>
                            {!canUseCredit && (
                              <p className="text-[10px] text-rose-500 dark:text-rose-400 text-center font-bold px-2">Credit limit exceeded. Pay with Cash or Telebirr.</p>
                            )}
                          </div>
                        )}
                    </div>
                </div>
            ) : (
                <div className="w-full">
                    <div className="bg-green-100 dark:bg-green-950/30 p-4 mb-3 rounded-2xl border border-green-200 dark:border-green-900/50 flex flex-col gap-2">
                        <div className="flex justify-between items-center border-b border-green-200/50 dark:border-green-900/50 pb-2">
                           <span className="text-xs text-green-700 dark:text-green-400 uppercase font-black tracking-wider">Total Delivery Fee</span>
                           <span className="text-2xl font-black text-green-850 dark:text-green-200 font-mono">{order.price} ETB</span>
                        </div>
                        {order.type === 'WATER' && order.details?.distanceKm !== undefined ? (
                           <div className="space-y-1 text-left text-[11px] text-slate-600 dark:text-slate-400 font-medium font-sans">
                              <div className="flex justify-between">
                                 <span>Water Vol. Cost ({parseInt(order.details.quantity?.toString().replace(/\D/g, "") || "5000", 10)}L):</span>
                                 <span className="font-mono font-bold">{order.details.waterCost || 0} ETB</span>
                              </div>
                              <div className="flex justify-between">
                                 <span>Route Distance ({order.details.distanceKm} km @ 50 ETB/km):</span>
                                 <span className="font-mono font-bold">{order.details.distanceCost || 0} ETB</span>
                              </div>
                              {order.isEmergency && (
                                 <div className="flex justify-between text-red-600 dark:text-red-400">
                                    <span>Emergency Priority Surcharge:</span>
                                    <span className="font-mono font-bold">+200 ETB</span>
                                 </div>
                              )}
                           </div>
                        ) : (
                           <p className="text-[10px] text-slate-500 italic text-center">Standard flat fee for waste collection.</p>
                        )}
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-950 p-2.5 mb-3 rounded-lg border border-slate-200 dark:border-slate-800 text-center">
                        <p className="text-[10px] text-slate-400 uppercase font-extrabold tracking-wider">Payment Method Selected</p>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5 animate-pulse">
                            {order.paymentMethod === 'TELEBIRR' ? '📱 Telebirr' : order.paymentMethod === 'CREDIT' ? '💳 Corporate Credit / Postpaid' : '💰 Direct Cash'}
                        </p>
                    </div>
                    
                    <div className="flex justify-between items-center bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50 mb-3 shadow-inner">
                        <div>
                            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-extrabold tracking-wider">Total Price to Pay</p>
                            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 flex items-baseline gap-1 mt-1">
                                {order.price?.toLocaleString()} <span className="text-xs font-bold">ETB</span>
                            </span>
                        </div>
                        <div className="text-right">
                             {order.depositCharged ? (
                                <div className="text-[10px] text-slate-500 font-bold">Includes {order.depositCharged} ETB Deposit</div>
                             ) : null}
                        </div>
                    </div>

                    <div className="flex justify-center bg-white dark:bg-slate-950 py-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-800 shadow-inner">
                        <span className="text-4xl font-mono font-bold tracking-[0.25em] text-slate-800 dark:text-emerald-400 pl-4">
                            {order.verificationCode || '4921'}
                        </span>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-2 text-center uppercase tracking-widest font-bold">OTP Passcode</p>
                    <p className="text-xs text-blue-500 dark:text-blue-400 text-center mt-1 font-semibold">Give this 4-digit OTP passcode to the driver to verify and complete.</p>
                </div>
            )}
        </div>
      )}
      
      {/* Completed State Price / Digital Receipt */}
      {order.status === OrderStatus.COMPLETED && order.price && (
          <div className="mt-4 p-4 bg-white dark:bg-slate-900 rounded-xl flex flex-col gap-3 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden text-sm">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-emerald-600"></div>
              
              <div className="flex justify-between items-center border-b border-dashed border-slate-200 dark:border-slate-700 pb-3">
                <div className="flex items-center gap-2">
                   <div className="bg-emerald-100 dark:bg-emerald-900/30 p-1.5 rounded-full">
                     <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                   </div>
                   <span className="text-slate-900 dark:text-white font-bold">Total Paid</span>
                </div>
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 flex items-baseline gap-1">
                  {order.price.toLocaleString()} <span className="text-xs font-bold text-slate-500">ETB</span>
                </span>
              </div>
              
              <div className="space-y-2.5 text-xs mt-1">
                 <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Receipt #</span>
                    <div className="flex items-center gap-1.5 font-mono text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                       {(order.id.slice(-6) || 'A7B3X9').toUpperCase()}
                       <button 
                         onClick={(e) => { 
                           e.stopPropagation(); 
                           navigator.clipboard.writeText(order.id.slice(-6).toUpperCase());
                           showToast("Receipt number copied!", "success");
                         }} 
                         className="hover:text-blue-500 text-slate-400 dark:text-slate-500 transition-colors"
                         aria-label="Copy receipt ID"
                       >
                         <Copy size={12}/>
                       </button>
                    </div>
                 </div>

                 <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Payment Method</span>
                    {order.paymentMethod === 'TELEBIRR' ? (
                        <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-bold bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-md">
                            <ShieldCheck size={14} /> Verified Telebirr
                        </div>
                    ) : order.paymentMethod === 'CREDIT' ? (
                        <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-bold bg-purple-50 dark:bg-purple-900/30 px-2.5 py-1 rounded-md">
                            <Briefcase size={14} /> Corporate Credit
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-900/30 px-2.5 py-1 rounded-md">
                            <Banknote size={14} /> Cash Payment
                        </div>
                    )}
                 </div>

                 <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Order Context</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 text-right">
                        {order.type === OrderType.WATER ? `Water Delivery • ${order.details.quantity || 0}L` : (order.details.wasteCategory === 'LIQUID' ? 'Liquid Septic Collection' : `Waste Collection • ${order.details.weight || 0} Bags`)}
                        <div className="text-[10px] text-slate-500 dark:text-slate-500 font-normal">{user?.subCity}, Woreda {user?.woreda}</div>
                    </span>
                 </div>

                 <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Fulfilled By</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                      {order.driverId ? `Driver #${order.driverId.slice(-4).toUpperCase()}` : 'Unknown'}
                    </span>
                 </div>

                 <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-500 dark:text-slate-400">Completed At</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {new Date(order.history?.find(h => h.status === OrderStatus.COMPLETED)?.timestamp || order.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                 </div>
              </div>
          </div>
      )}

      {/* Details Footer */}
      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-3 text-sm mb-3">
          {order.type === OrderType.WATER ? (
              <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                  <MapPin size={16} className="mt-0.5 shrink-0" />
                  <span>{user?.subCity}, {user?.aliasName}</span>
              </div>
          ) : (
              <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                  <Recycle size={16} className="mt-0.5 shrink-0" />
                  <span>{order.details.wasteCategory === 'LIQUID' ? 'Liquid Septic Suction' : `${order.details.materials.join(', ')} • ${order.details.weight} Bags/Madaberia`}</span>
              </div>
          )}
        </div>
        
        {/* Reorder Button */}
        {(order.status === OrderStatus.COMPLETED || order.status === OrderStatus.CANCELLED) && (
            <button 
                onClick={handleReorder}
                className="w-full py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
                <RefreshCw size={14} />
                Order Again
            </button>
        )}

        {/* Cancel Button */}
        {(order.status === OrderStatus.PENDING || order.status === OrderStatus.GROUPED) && (
            <div className="flex flex-col gap-2 w-full">
                {isEditing ? (
                  <div className="flex flex-col gap-4 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Edit Order Request</h4>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-bold text-slate-500 block mb-1">Sub-City</label>
                          <select
                            value={editSubCity}
                            onChange={(e) => setEditSubCity(e.target.value)}
                            className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {SUB_CITIES.map((sc) => (
                              <option key={sc} value={sc}>{sc}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-500 block mb-1">Woreda</label>
                          <select
                            value={editWoreda}
                            onChange={(e) => setEditWoreda(e.target.value)}
                            className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            {WOREDAS.map((w) => (
                              <option key={w} value={w}>Woreda {w}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Landmark / Instructions</label>
                        <input 
                           type="text" 
                           value={editLandmark}
                           onChange={(e) => setEditLandmark(e.target.value)}
                           className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-500 block mb-1">Scheduled Date</label>
                        <input 
                          type="date"
                          min={new Date().toISOString().split('T')[0]}
                          value={editScheduledDate}
                          onChange={(e) => setEditScheduledDate(e.target.value)}
                          className="w-full appearance-none bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl p-3 pr-8 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:text-white transition-colors cursor-pointer text-sm"
                        />
                      </div>

                      {order.type === OrderType.WATER ? (
                        editIsEventBottles ? (
                          <div className="space-y-4 p-4 bg-teal-50/20 dark:bg-teal-950/10 rounded-xl border border-teal-100 dark:border-teal-900/30">
                            <h5 className="text-xs font-black uppercase text-teal-600 dark:text-teal-400 tracking-wider">Event Bottles Package</h5>
                            
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Event Type</label>
                                <select
                                  value={editEventType}
                                  onChange={(e) => setEditEventType(e.target.value as any)}
                                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                >
                                  <option value="Wedding">💍 Wedding</option>
                                  <option value="Corporate Meeting">💼 Corporate Meeting</option>
                                  <option value="General Event">🎉 General Event</option>
                                  <option value="Private Party">🎈 Private Party</option>
                                </select>
                              </div>

                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Premium Brand</label>
                                <select
                                  value={editBottleType}
                                  onChange={(e) => setEditBottleType(e.target.value as any)}
                                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                >
                                  <option value="ARKI">Arki Premium Spring</option>
                                  <option value="YES">Yes Natural Mineral</option>
                                  <option value="ONE">One Premium Purified</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Pack Size</label>
                                <select
                                  value={editBottleSize}
                                  onChange={(e) => setEditBottleSize(e.target.value as any)}
                                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                >
                                  <option value="500ML">500ml Pack (24 pcs)</option>
                                  <option value="1L">1L Pack (12 pcs)</option>
                                  <option value="2L">2L Pack (6 pcs)</option>
                                </select>
                              </div>

                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Packs Count (Min 5)</label>
                                <input
                                  type="number"
                                  min={5}
                                  value={editPacksCount}
                                  onChange={(e) => setEditPacksCount(Math.max(5, parseInt(e.target.value) || 5))}
                                  className="w-full text-xs p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold text-center"
                                />
                              </div>
                            </div>

                            <div className="flex justify-between items-center bg-teal-100/30 dark:bg-teal-900/20 p-2.5 rounded-lg text-xs font-semibold text-teal-800 dark:text-teal-300">
                              <span>Total bottles:</span>
                              <span className="font-mono font-black">
                                {editPacksCount * (editBottleSize === '500ML' ? 24 : editBottleSize === '1L' ? 12 : 6)} bottles
                              </span>
                            </div>

                            <div className="space-y-2 pt-2 border-t border-teal-100 dark:border-teal-900/30">
                              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={editCoolerBoxes}
                                  onChange={(e) => setEditCoolerBoxes(e.target.checked)}
                                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                                />
                                <span>Rent Cooler Boxes + Ice (+300 ETB)</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={editCustomLabels}
                                  onChange={(e) => setEditCustomLabels(e.target.checked)}
                                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                                />
                                <span>Personalized Stickers (+500 ETB)</span>
                              </label>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Quantity (L)</label>
                                <select
                                  value={['1000', '2000', '3000', '4000', '5000'].includes(editQuantity) ? editQuantity : 'custom'}
                                  onChange={(e) => {
                                      if (e.target.value === 'custom') {
                                          const val = prompt('Enter custom quantity (L):', '10000');
                                          if (val) setEditQuantity(val);
                                      } else {
                                          setEditQuantity(e.target.value);
                                      }
                                  }}
                                  className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                  <option value="1000">1k L</option>
                                  <option value="2000">2k L</option>
                                  <option value="3000">3k L</option>
                                  <option value="4000">4k L</option>
                                  <option value="5000">5k L</option>
                                  <option value="custom">Custom {!['1000', '2000', '3000', '4000', '5000'].includes(editQuantity) ? '(' + editQuantity + 'L)' : ''}</option>
                                </select>
                              </div>
                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Floor Level</label>
                                <select
                                  value={editFloorLevel}
                                  onChange={(e) => setEditFloorLevel(e.target.value)}
                                  className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                  <option value="Ground">Ground</option>
                                  <option value="1st Floor">1st Floor</option>
                                  <option value="2nd Floor">2nd Floor</option>
                                  <option value="3rd Floor">3rd Floor</option>
                                  <option value="4th Floor & Above">4th Floor & Above</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-1">Hose Length (meters)</label>
                                <input 
                                   type="number"
                                   value={editHoseLength}
                                   onChange={(e) => setEditHoseLength(e.target.value)}
                                   className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                                />
                              </div>
                              <div className="flex items-center gap-2 pt-5">
                                <input
                                  type="checkbox"
                                  id="hospitalPrior-removed" style={{display:'none'}}
                                  checked={editHospitalPriority}
                                  onChange={(e) => setEditHospitalPriority(e.target.checked)}
                                  className="rounded text-blue-600 focus:ring-blue-500"
                                />
                              </div>
                            </div>
                          </>
                        )
                      ) : (
                        <>
                          {order.details.wasteCategory === 'LIQUID' ? (
                            <div className="flex flex-col gap-2 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl mb-3">
                              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">Liquid Septic Collection</span>
                              <span className="text-[11px] text-slate-500 leading-normal">Weight / bags and material segregation do not apply to Liquid Septic vacuum suction services.</span>
                              <div className="flex items-center gap-2 mt-1">
                                <input
                                  type="checkbox"
                                  id={`emergency-${order.id}`}
                                  checked={editIsEmergency}
                                  onChange={(e) => setEditIsEmergency(e.target.checked)}
                                  className="rounded text-green-600 focus:ring-green-500"
                                />
                                <label htmlFor={`emergency-${order.id}`} className="text-xs font-bold text-red-600 dark:text-red-400 select-none">Emergency? (+200 ETB)</label>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs font-bold text-slate-500 block mb-1">Waste Bags (Madaberia)</label>
                                  <input 
                                     type="number"
                                     value={editWeight}
                                     onChange={(e) => setEditWeight(e.target.value)}
                                     className="w-full text-sm p-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                                  />
                                </div>
                                <div className="flex items-center gap-2 pt-5">
                                  <input
                                    type="checkbox"
                                    id={`emergency-${order.id}`}
                                    checked={editIsEmergency}
                                    onChange={(e) => setEditIsEmergency(e.target.checked)}
                                    className="rounded text-green-600 focus:ring-green-500"
                                  />
                                  <label htmlFor={`emergency-${order.id}`} className="text-xs font-bold text-red-600 dark:text-red-400 select-none">Emergency? (+200 ETB)</label>
                                </div>
                              </div>

                              <div>
                                <label className="text-xs font-bold text-slate-500 block mb-2">Materials to Collect</label>
                                <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-800 p-2.5 rounded border border-slate-200 dark:border-slate-700">
                                  {WASTE_MATERIALS.map((mat) => {
                                    const checked = editMaterials.includes(mat);
                                    return (
                                      <label key={mat} className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => {
                                            if (checked) {
                                              setEditMaterials(editMaterials.filter((m) => m !== mat));
                                            } else {
                                              setEditMaterials([...editMaterials, mat]);
                                            }
                                          }}
                                          className="rounded text-green-600 focus:ring-green-500"
                                        />
                                        {mat}
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            </>
                          )}
                        </>
                      )}

                      {order.type === OrderType.WATER && (
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            id={`emergency-water-${order.id}`}
                            checked={editIsEmergency}
                            onChange={(e) => setEditIsEmergency(e.target.checked)}
                            className="rounded text-blue-650 focus:ring-blue-500"
                          />
                          <label htmlFor={`emergency-water-${order.id}`} className="text-xs font-bold text-red-600 dark:text-red-400 select-none">Emergency Delivery (+200 ETB)</label>
                        </div>
                      )}

                      <div className="flex gap-2 border-t border-slate-200 dark:border-slate-700 pt-3">
                          <button 
                             onClick={() => {
                                 if (!editLandmark.trim()) {
                                     showToast("Landmark is required", "error");
                                     return;
                                 }
                                 if (order.type === OrderType.WASTE && order.details.wasteCategory !== 'LIQUID' && editMaterials.length === 0) {
                                     showToast("Select at least one waste material type", "error");
                                     return;
                                 }

                                 let updatedDetails: any = {
                                     ...order.details,
                                     subCity: editSubCity,
                                     woreda: editWoreda,
                                     landmark: editLandmark.trim(),
                                 };

                                 if (order.type === OrderType.WATER) {
                                     if (editIsEventBottles) {
                                         updatedDetails.eventType = editEventType;
                                         updatedDetails.bottleType = editBottleType;
                                         updatedDetails.bottleSize = editBottleSize;
                                         updatedDetails.packsCount = editPacksCount;
                                         updatedDetails.totalBottlesCount = editPacksCount * (editBottleSize === '500ML' ? 24 : editBottleSize === '1L' ? 12 : 6);
                                         updatedDetails.coolerBoxes = editCoolerBoxes;
                                         updatedDetails.customLabels = editCustomLabels;
                                         updatedDetails.quantity = editPacksCount;
                                     } else {
                                         updatedDetails.quantity = parseInt(editQuantity, 10) || 5000;
                                         updatedDetails.hoseLength = parseInt(editHoseLength, 10) || 15;
                                         updatedDetails.floorLevel = editFloorLevel;
                                         updatedDetails.hospitalPriority = editHospitalPriority;
                                     }
                                 } else {
                                     if (order.details.wasteCategory === 'LIQUID') {
                                         updatedDetails.weight = 0;
                                         updatedDetails.materials = ['Liquid Waste'];
                                     } else {
                                         updatedDetails.weight = parseInt(editWeight, 10) || 10;
                                         updatedDetails.materials = editMaterials;
                                     }
                                 }

                                 modifyOrder(order.id, { 
                                     details: updatedDetails,
                                     scheduledDate: editScheduledDate,
                                     isEmergency: editIsEmergency
                                 });
                                 setIsEditing(false);
                                 showToast("Order request updated successfully!", "success");
                             }}
                             className="flex-1 py-2.5 bg-[#6fba42] hover:bg-[#5fa036] text-white rounded-lg text-xs font-bold shadow transition-colors"
                          >
                             Save Changes
                          </button>
                          <button 
                             onClick={() => setIsEditing(false)}
                             className="flex-1 py-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-300 rounded-lg text-xs font-bold transition-colors"
                          >
                             Discard Edits
                          </button>
                      </div>
                  </div>
                ) : (
                  <div className="flex gap-2 w-full">
                      <button 
                          onClick={() => setIsEditing(true)}
                          className="flex-1 py-2 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700"
                      >
                          <Edit2 size={14} />
                          Edit Request
                      </button>
                      <button 
                          onClick={() => cancelOrder(order.id)}
                          className="flex-1 py-2 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-lg font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors border border-red-200 dark:border-red-900/50"
                      >
                          <XCircle size={14} />
                          Cancel
                      </button>
                  </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

const WaterSupplyScheduleCard: React.FC<{ user: any, orders: any[] }> = ({ user, orders }) => {
  const { language } = useApp();
  // Find user's last known location from orders
  const lastOrder = [...orders].sort((a, b) => b.createdAt - a.createdAt).find(o => o.details?.subCity && o.details?.woreda);
  const defaultSubCity = user?.subCity || user?.subCity || 'Bole';
  const defaultWoreda = user?.woreda || lastOrder?.details?.woreda || '01';
  
  const [subCity, setSubCity] = useState(defaultSubCity);
  const [woreda, setWoreda] = useState(defaultWoreda);
  const [isEditing, setIsEditing] = useState(false);
  
  const schedule = WATER_SCHEDULES[subCity]?.[woreda];
  const isFlowing = isWaterFlowingToday(subCity, woreda);
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const amDaysMap: Record<string, string> = {
    'Mon': 'ሰኞ',
    'Tue': 'ማክ',
    'Wed': 'ረቡ',
    'Thu': 'ሐሙ',
    'Fri': 'አር',
    'Sat': 'ቅዳ',
    'Sun': 'እሁ'
  };

  // Calculate next flow
  const getNextFlow = () => {
    if (!schedule) return language === Language.AMHARIC ? 'አይታወቅም' : 'Unknown';
    const currentDay = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    const currentIdx = weekDays.indexOf(currentDay);
    
    for (let i = 1; i <= 7; i++) {
      const nextDay = weekDays[(currentIdx + i) % 7];
      if (schedule.flowDays.includes(nextDay)) {
         const amDay = amDaysMap[nextDay] || nextDay;
         const time = schedule.flowHours.split('-')[0].trim();
         return language === Language.AMHARIC 
           ? `${amDay} በ ${time}`
           : `${nextDay} at ${time}`;
      }
    }
    return language === Language.AMHARIC ? 'አይታወቅም' : 'Unknown';
  };

  const hasPersonalizedLoc = user?.subCity || (user?.subCity && !isEditing);

  const displayPipeSize = schedule && language === Language.AMHARIC 
    ? schedule.sourcePipeSize.replace('high pressure', 'ከፍተኛ ግፊት').replace('standard', 'መደበኛ')
    : schedule?.sourcePipeSize;

  const displayPressure = schedule && language === Language.AMHARIC
    ? ({ 'HIGH': 'ከፍተኛ', 'MEDIUM': 'መካከለኛ', 'LOW': 'ዝቅተኛ' }[schedule.pressureLevel] || schedule.pressureLevel)
    : schedule?.pressureLevel;

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-6 rounded-3xl border border-slate-200/50 dark:border-slate-800/60 shadow-sm transition-all duration-350 relative overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl ${
            isFlowing 
              ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400' 
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}>
            <Droplet size={20} className={isFlowing ? "animate-bounce" : ""} />
          </div>
          <div>
            <h3 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider font-display">
              {hasPersonalizedLoc 
                ? (language === Language.AMHARIC ? 'የሰፈርዎ የውሃ ሁኔታ' : 'Your Neighborhood Status')
                : (language === Language.AMHARIC ? 'የከተማው ማዘጋጃ ቤት ውሃ አቅርቦት' : 'Municipal Water Supply')
              }
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-bold mt-0.5 uppercase tracking-wide">
              {hasPersonalizedLoc 
                ? `${subCity} • ${language === Language.AMHARIC ? 'ወረዳ' : 'Woreda'} ${woreda}` 
                : (language === Language.AMHARIC ? 'የክፍለ ከተሞች ውሃ አከፋፈል መርሃ ግብር' : 'Rationing schedule for Sub-Cities')
              }
            </p>
          </div>
        </div>
        {hasPersonalizedLoc && (
          <button 
            onClick={() => setIsEditing(!isEditing)} 
            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-extrabold cursor-pointer transition-colors"
          >
            {isEditing 
              ? (language === Language.AMHARIC ? 'ሰርዝ' : 'Cancel') 
              : (language === Language.AMHARIC ? 'ቀይር' : 'Change')
            }
          </button>
        )}
      </div>

      {(!hasPersonalizedLoc || isEditing) && (
        <div className="grid grid-cols-2 gap-3.5 mb-5 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80">
          <div>
            <label className="block text-[9px] uppercase font-black tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">
              {language === Language.AMHARIC ? 'ክፍለ ከተማ' : 'Sub-City'}
            </label>
            <select 
              value={subCity} 
              onChange={(e) => setSubCity(e.target.value)}
              className="w-full text-xs p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-bold dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            >
              {SUB_CITIES.map(sc => <option key={sc} value={sc}>{sc}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[9px] uppercase font-black tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">
              {language === Language.AMHARIC ? 'ወረዳ' : 'Woreda'}
            </label>
            <select 
              value={woreda} 
              onChange={(e) => setWoreda(e.target.value)}
              className="w-full text-xs p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-bold dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            >
              {WOREDAS.map(w => <option key={w} value={w}>{language === Language.AMHARIC ? 'ወረዳ' : 'Woreda'} {w}</option>)}
            </select>
          </div>
        </div>
      )}

      {schedule ? (
        <div className="space-y-5">
          <div className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
            isFlowing 
              ? 'bg-blue-50/60 dark:bg-blue-950/20 border-blue-200/40 dark:border-blue-900/30 text-blue-950 dark:text-blue-300' 
              : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/40 dark:border-amber-900/30 text-amber-950 dark:text-amber-300'
          }`}>
            <div className="flex items-center gap-3">
              <span className="text-3xl animate-pulse">{isFlowing ? '🐳' : '🏜️'}</span>
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider ${
                  isFlowing ? 'text-blue-700 dark:text-blue-400' : 'text-amber-700 dark:text-amber-400'
                }`}>
                  {language === Language.AMHARIC ? 'የቧንቧ ሁኔታ፦' : 'Pipeline Status:'} {isFlowing ? (language === Language.AMHARIC ? 'ዛሬ ውሃ አለ' : 'Flowing Today') : (language === Language.AMHARIC ? 'ዛሬ ውሃ የለም' : 'Dry Today')}
                </p>
                <p className="text-sm font-extrabold mt-0.5">
                  {isFlowing 
                    ? (language === Language.AMHARIC ? 'የውሃ ቧንቧው በአሁኑ ሰዓት ክፍት ነው' : 'Water pipeline is currently open') 
                    : `${language === Language.AMHARIC ? 'ቀጣይ የውሃ ቀጠሮ፦' : 'Next scheduled flow:'} ${getNextFlow()}`
                  }
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center gap-1 py-2 border-y border-slate-100 dark:border-slate-800/80">
            {weekDays.map(d => {
              const active = schedule.flowDays.includes(d);
              return (
                <div key={d} className="flex-1 flex flex-col items-center gap-1.5 text-center">
                  <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    {language === Language.AMHARIC ? amDaysMap[d] || d : d}
                  </span>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border text-xs transition-all ${
                    active 
                      ? 'bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-500/20 font-black scale-105' 
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200/40 dark:border-slate-800/60 text-slate-300 dark:text-slate-700 font-bold'
                  }`}>
                    {active ? '💧' : '•'}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-100/50 dark:border-slate-800/40 pb-1.5">
              <span className="text-slate-400 font-medium">{language === Language.AMHARIC ? 'የፍሰት ሰዓታት፦' : 'Flow Hours:'}</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{schedule.flowHours}</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-100/50 dark:border-slate-800/40 pb-1.5">
              <span className="text-slate-400 font-medium">{language === Language.AMHARIC ? 'ዋና ቧንቧ፦' : 'Main Pipe:'}</span>
              <span className="font-mono font-bold text-slate-850 dark:text-slate-250">{displayPipeSize}</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-100/50 dark:border-slate-800/40 pb-1.5">
              <span className="text-slate-400 font-medium">{language === Language.AMHARIC ? 'የውሃ ግፊት፦' : 'Pressure:'}</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{displayPressure}</span>
            </div>
            <div className="flex justify-between items-center border-b border-slate-100/50 dark:border-slate-800/40 pb-1.5">
              <span className="text-slate-400 font-medium">{language === Language.AMHARIC ? 'ሳምንታዊ ፍሰት፦' : 'Weekly Flow:'}</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">
                {schedule.flowDays.length} {language === Language.AMHARIC ? 'ቀናት' : 'Days'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-400 dark:text-slate-500 italic text-center py-6">
          {language === Language.AMHARIC ? 'ለዚህ ምርጫ ምንም የጊዜ ሰሌዳ መረጃ የለም።' : 'No schedule data available for this selection.'}
        </p>
      )}
    </div>
  );
};

const Dashboard: React.FC = () => {
  const { user, orders, language, woredaScores, isOnline } = useApp();
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'active' | 'one-time-history' | 'regular'>('active');
  const navigate = useNavigate();

  const topWoreda = useMemo(() => [...woredaScores].sort((a,b) => b.points - a.points)[0], [woredaScores]);

  const { myOrders, activeOrders, oneTimeHistoryOrders, regularOrders } = useMemo(() => {
    const my = orders.filter(o => o.creatorId === user?.id);
    
    const active = my.filter(o => 
      !o.isSubscription && 
      (o.status === OrderStatus.PENDING || 
       o.status === OrderStatus.GROUPED ||
       o.status === OrderStatus.ACCEPTED || 
       o.status === OrderStatus.ARRIVING)
    ).sort((a, b) => b.createdAt - a.createdAt);

    const history = my.filter(o => 
      !o.isSubscription && 
      (o.status === OrderStatus.COMPLETED || 
       o.status === OrderStatus.CANCELLED)
    ).sort((a, b) => b.createdAt - a.createdAt);

    const regular = my.filter(o => o.isSubscription === true).sort((a, b) => b.createdAt - a.createdAt);

    return { myOrders: my, activeOrders: active, oneTimeHistoryOrders: history, regularOrders: regular };
  }, [orders, user?.id]);

  const displayedOrders = filter === 'active' 
    ? activeOrders 
    : filter === 'one-time-history' 
      ? oneTimeHistoryOrders 
      : regularOrders;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
           <div className="flex items-center gap-2">
             <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
               {language === Language.AMHARIC ? `ሰላም፣ ${user?.name.split(' ')[0]} 👋` : `Hello, ${user?.name.split(' ')[0]} 👋`}
             </h2>
             {user?.type === UserType.INSTITUTION && (
               user?.approvalStatus === 'PENDING' ? (
                 <span className="bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold">
                   {language === Language.AMHARIC ? 'ማረጋገጫ በመጠባበቅ ላይ' : 'Pending Approval'}
                 </span>
               ) : user?.approvalStatus === 'APPROVED' ? (
                 <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold">
                   {language === Language.AMHARIC ? 'የተረጋገጠ' : 'Approved'}
                 </span>
               ) : null
             )}
           </div>
           <p className="text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider mt-1">{t.welcome}</p>
        </div>
        <div className="flex items-center gap-3">
           <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-full px-3 py-1.5 hidden sm:flex border border-slate-200/20">
             <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-rose-500'} animate-pulse`} />
             <span className="text-[10px] font-black text-slate-600 dark:text-slate-300 tracking-wider uppercase">
               {isOnline 
                 ? (language === Language.AMHARIC ? 'በመስመር ላይ' : 'Online') 
                 : (language === Language.AMHARIC ? 'ከመስመር ውጭ' : 'Offline')
               }
             </span>
           </div>
           
           {user?.type !== UserType.INSTITUTION && (
             <button 
               onClick={() => navigate('/woreda-leaderboard')}
               className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 dark:from-amber-500/20 dark:to-amber-600/15 text-amber-950 dark:text-amber-400 border border-amber-200/40 dark:border-amber-950/20 px-3.5 py-1.5 rounded-full text-xs font-black hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
             >
                <span>🏆</span>
                <span>
                  {topWoreda 
                    ? `${language === Language.AMHARIC ? 'ወረዳ' : 'Woreda'} ${topWoreda.woreda} (#1)` 
                    : (language === Language.AMHARIC ? 'የመሪዎች ሰሌዳ' : 'Leaderboard')
                  }
                </span>
             </button>
           )}
        </div>
      </div>



      {/* Quick Service Booking Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
         <motion.button 
           whileHover={{ scale: 1.03, y: -2 }}
           whileTap={{ scale: 0.97 }}
           onClick={() => navigate('/order-water', { state: { preselect: 'tank' } })}
           className="flex flex-col items-center justify-center p-5 bg-gradient-to-b from-blue-50/60 to-blue-100/30 dark:from-blue-950/20 dark:to-blue-900/10 rounded-3xl border border-blue-200/40 dark:border-blue-900/30 cursor-pointer shadow-sm group relative overflow-hidden text-center"
         >
           <div className="bg-blue-600 text-white p-3.5 rounded-2xl mb-3 shadow-md shadow-blue-500/10 transition-transform group-hover:scale-110">
              <Droplet size={22} className="stroke-[2.5]" />
           </div>
           <span className="text-xs font-extrabold uppercase text-blue-950 dark:text-blue-300 tracking-wider font-display">
             {language === Language.AMHARIC ? 'የውሃ ቦቴ' : 'Water Tanker'}
           </span>
         </motion.button>
         
         <motion.button 
           whileHover={{ scale: 1.03, y: -2 }}
           whileTap={{ scale: 0.97 }}
           onClick={() => navigate('/order-water', { state: { preselect: 'event' } })}
           className="flex flex-col items-center justify-center p-5 bg-gradient-to-b from-teal-50/60 to-teal-100/30 dark:from-teal-950/20 dark:to-teal-900/10 rounded-3xl border border-teal-200/40 dark:border-teal-900/30 cursor-pointer shadow-sm group relative overflow-hidden text-center"
         >
           <div className="bg-teal-600 text-white p-3.5 rounded-2xl mb-3 shadow-md shadow-teal-500/10 transition-transform group-hover:scale-110">
              <span className="text-xl leading-none block">🍾</span>
           </div>
           <span className="text-xs font-extrabold uppercase text-teal-950 dark:text-teal-300 tracking-wider font-display">
             {language === Language.AMHARIC ? 'የታሸገ ውሃ' : 'Event Bottles'}
           </span>
         </motion.button>

         <motion.button 
           whileHover={{ scale: 1.03, y: -2 }}
           whileTap={{ scale: 0.97 }}
           onClick={() => navigate('/order-waste', { state: { preselect: 'solid' } })}
           className="flex flex-col items-center justify-center p-5 bg-gradient-to-b from-emerald-50/60 to-emerald-100/30 dark:from-emerald-950/20 dark:to-emerald-900/10 rounded-3xl border border-emerald-200/40 dark:border-emerald-900/30 cursor-pointer shadow-sm group relative overflow-hidden text-center"
         >
           <div className="bg-emerald-600 text-white p-3.5 rounded-2xl mb-3 shadow-md shadow-emerald-500/10 transition-transform group-hover:scale-110">
              <Recycle size={22} className="stroke-[2.5]" />
           </div>
           <span className="text-xs font-extrabold uppercase text-emerald-950 dark:text-emerald-300 tracking-wider font-display">
             {language === Language.AMHARIC ? 'ደረቅ ቆሻሻ' : 'Solid Waste'}
           </span>
         </motion.button>

         <motion.button 
           whileHover={{ scale: 1.03, y: -2 }}
           whileTap={{ scale: 0.97 }}
           onClick={() => navigate('/order-waste', { state: { preselect: 'liquid' } })}
           className="flex flex-col items-center justify-center p-5 bg-gradient-to-b from-amber-50/60 to-amber-100/30 dark:from-amber-950/20 dark:to-amber-900/10 rounded-3xl border border-amber-200/40 dark:border-amber-900/30 cursor-pointer shadow-sm group relative overflow-hidden text-center"
         >
           <div className="bg-amber-600 text-white p-3.5 rounded-2xl mb-3 shadow-md shadow-amber-500/10 transition-transform group-hover:scale-110">
              <Truck size={22} className="stroke-[2.5]" />
           </div>
           <span className="text-xs font-extrabold uppercase text-amber-950 dark:text-amber-300 tracking-wider font-display">
             {language === Language.AMHARIC ? 'ፈሳሽ ቆሻሻ/ፍሳሽ' : 'Sewage / Liquid'}
           </span>
         </motion.button>
      </div>

      {user?.type === UserType.INSTITUTION ? (
        <>
          <CorporateWallet />
          <div className="mt-6">
            <WaterSupplyScheduleCard user={user} orders={orders} />
          </div>
        </>
      ) : (
        <div className="mb-6">
          <WaterSupplyScheduleCard user={user} orders={orders} />
        </div>
      )}

      <div>
        {/* Animated Pill-Style Filter Tabs */}
        <div className="flex bg-slate-100/70 dark:bg-slate-900/60 rounded-2xl p-1.5 shadow-inner relative border border-slate-200/30 dark:border-slate-800/20 mb-6 backdrop-blur-sm">
            <button 
              onClick={() => setFilter('active')}
              className={`flex-1 py-3 font-extrabold text-xs rounded-xl transition-all relative cursor-pointer z-10 uppercase tracking-wider ${
                filter === 'active' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {filter === 'active' && (
                <motion.div 
                  layoutId="dashboardFilterTab"
                  className="absolute inset-0 bg-white dark:bg-slate-800/90 shadow-[0_3px_10px_rgba(0,0,0,0.04)] dark:shadow-[0_3px_10px_rgba(0,0,0,0.3)] rounded-xl -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              {language === Language.AMHARIC ? 'የአሁኑ' : 'Active'} ({activeOrders.length})
            </button>
            <button 
              onClick={() => setFilter('one-time-history')}
              className={`flex-1 py-3 font-extrabold text-xs rounded-xl transition-all relative cursor-pointer z-10 uppercase tracking-wider ${
                filter === 'one-time-history' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {filter === 'one-time-history' && (
                <motion.div 
                  layoutId="dashboardFilterTab"
                  className="absolute inset-0 bg-white dark:bg-slate-800/90 shadow-[0_3px_10px_rgba(0,0,0,0.04)] dark:shadow-[0_3px_10px_rgba(0,0,0,0.3)] rounded-xl -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              {language === Language.AMHARIC ? 'ታሪክ' : 'History'} ({oneTimeHistoryOrders.length})
            </button>
            <button 
              onClick={() => setFilter('regular')}
              className={`flex-1 py-3 font-extrabold text-xs rounded-xl transition-all relative cursor-pointer z-10 uppercase tracking-wider ${
                filter === 'regular' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {filter === 'regular' && (
                <motion.div 
                  layoutId="dashboardFilterTab"
                  className="absolute inset-0 bg-white dark:bg-slate-800/90 shadow-[0_3px_10px_rgba(0,0,0,0.04)] dark:shadow-[0_3px_10px_rgba(0,0,0,0.3)] rounded-xl -z-10"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              {language === Language.AMHARIC ? 'የደንበኝነት ምዝገባ' : 'Subscriptions'} ({regularOrders.length})
            </button>
        </div>

        {displayedOrders.length === 0 ? (
          <div className="text-center py-16 px-8 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center animate-fade-in relative overflow-hidden">
             {/* Decorative Background Glow */}
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-50">
                <div className={`w-48 h-48 rounded-full blur-3xl ${filter === 'active' ? 'bg-blue-400/10' : filter === 'regular' ? 'bg-indigo-400/10' : 'bg-slate-400/10'}`}></div>
             </div>
             
             <div className="relative mb-6 z-10">
                {filter === 'active' ? (
                  <div className="relative group perspective">
                    <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-emerald-400 rounded-full opacity-0 group-hover:opacity-30 blur-lg transition duration-500"></div>
                    <div className="relative bg-gradient-to-tr from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 w-28 h-28 rounded-3xl flex flex-col items-center justify-center shadow-xl border border-slate-100 dark:border-slate-600 transition-transform hover:scale-105 duration-300">
                      <Droplet className="text-blue-500 h-8 w-8 absolute -translate-x-4 -translate-y-3 rotate-[-15deg] drop-shadow-md" />
                      <Recycle className="text-emerald-500 h-8 w-8 absolute translate-x-4 translate-y-3 rotate-[15deg] drop-shadow-md" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-yellow-400 rounded-full mix-blend-multiply blur-sm"></div>
                    </div>
                  </div>
                ) : filter === 'regular' ? (
                  <div className="relative group">
                    <div className="absolute -inset-2 bg-gradient-to-r from-indigo-300 to-purple-500 rounded-full opacity-20 blur-lg"></div>
                    <div className="relative bg-gradient-to-tr from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 w-28 h-28 rounded-3xl flex items-center justify-center shadow-xl border border-slate-100 dark:border-slate-600 overflow-hidden">
                      <Clock className="text-indigo-500 h-10 w-10 absolute drop-shadow-sm animate-pulse" />
                    </div>
                  </div>
                ) : (
                  <div className="relative group">
                    <div className="absolute -inset-2 bg-gradient-to-r from-slate-300 to-slate-500 dark:from-slate-600 dark:to-slate-400 rounded-full opacity-20 blur-lg"></div>
                    <div className="relative bg-gradient-to-tr from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 w-28 h-28 rounded-3xl flex items-center justify-center shadow-xl border border-slate-100 dark:border-slate-600 overflow-hidden">
                      <Clock className="text-slate-400 h-10 w-10 absolute drop-shadow-sm transition-transform group-hover:-rotate-12 duration-500" />
                      <svg width="100%" height="100%" viewBox="0 0 100 100" className="absolute inset-0 pointer-events-none opacity-20 dark:opacity-40">
                         <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="animate-[spin_20s_linear_infinite]" />
                      </svg>
                    </div>
                  </div>
                )}
             </div>
             
             <h3 className="text-lg font-black font-display text-slate-900 dark:text-white mb-2 z-10">
                {filter === 'active' 
                  ? (language === Language.AMHARIC ? 'የመጀመሪያ ትዕዛዝዎን ያድርጉ! ✨' : "Let's make your first order! ✨") 
                  : filter === 'regular' 
                    ? (language === Language.AMHARIC ? 'የምዝገባ ዕቅድ የለም' : 'No Subscription Plans') 
                    : (language === Language.AMHARIC ? 'የትዕዛዝ ታሪክ የለም' : 'No Order History')
                }
             </h3>
             <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 max-w-[280px] text-center leading-relaxed z-10">
                {filter === 'active' 
                  ? (language === Language.AMHARIC ? 'ወደ ውሃሊንክ እንኳን ደህና መጡ። ውሃ ለማዘዝ ወይም የቆሻሻ አሰባሰብ መርሃ ግብር ለማስያዝ ከላይ ካሉት አገልግሎቶች አንዱን ይጫኑ!' : "Welcome to the future of utility delivery. Tap any service above to order water or schedule waste pick-up now!")
                  : filter === 'regular'
                    ? (language === Language.AMHARIC ? 'በየሳምንቱ ወይም በየወሩ አውቶማቲክ አቅርቦቶች እና የቆሻሻ አሰባሰብ መርሃ ግብሮችን ያዘጋጁ።' : "Schedule weekly or monthly auto-deliveries and waste collections to run on autopilot.")
                    : (language === Language.AMHARIC ? 'ቀደም ሲል ያጠናቀቋቸው እና የተሰረዙ ትዕዛዞችዎ በቀላሉ ለመከታተል እዚህ ይታያሉ።' : "Your past completed and cancelled orders will appear here for easy tracking.")
                }
             </p>
             
             {(filter === 'active' || filter === 'regular') && (
               <div className="flex gap-4 w-full justify-center z-10">
                 {/* The quick booking grid at the top makes these empty state links redundant, they are removed to reduce clutter */}
               </div>
             )}
          </div>
        ) : (
          displayedOrders.map(order => (
            <StatusCard key={order.id} order={order} />
          ))
        )}
      </div>
    </div>
  );
};

export default Dashboard;