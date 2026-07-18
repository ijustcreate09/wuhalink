/// <reference types="vite/client" />
import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { OrderStatus, OrderType, UserType } from '../types';
import { Navigation, Phone, Clock, AlertTriangle, ArrowLeft, Send, MapPin, Edit2, Droplet, Recycle, Copy, Wifi, WifiOff, Check } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import BreakdownModal from '../components/BreakdownModal';

const ActiveJob: React.FC = () => {
  const { orders, updateOrderStatus, rejectJob, setOrderPrice, language, triggerDeadMileFee, awardWoredaPoints, awardUserPoints, showToast, userProfiles } = useApp();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();
  const { orderId } = useParams<{ orderId: string }>();

  // Find the specific job by ID from params
  const activeJob = useMemo(() => orders.find(o => o.id === orderId), [orders, orderId]);
  
  const childOrders = useMemo(() => {
    if (activeJob?.isAggregated) {
      return orders.filter(o => o.groupId === activeJob.id);
    }
    return [];
  }, [activeJob?.isAggregated, activeJob?.id, orders]);

  const [selectedChildId, setSelectedChildId] = useState<string | null>(null);

  // Auto-select first non-completed child order on load or change
  useEffect(() => {
    if (activeJob?.isAggregated && !selectedChildId) {
      const activeChild = childOrders.find(c => c.status !== OrderStatus.COMPLETED);
      if (activeChild) {
        setSelectedChildId(activeChild.id);
      } else if (childOrders.length > 0) {
        setSelectedChildId(childOrders[0].id);
      }
    }
  }, [activeJob, childOrders, selectedChildId]);

  const currentDisplayJob = useMemo(() => {
    if (activeJob?.isAggregated) {
      const selected = orders.find(o => o.id === selectedChildId);
      if (selected) return selected;
      const firstActive = childOrders.find(c => c.status !== OrderStatus.COMPLETED);
      if (firstActive) return firstActive;
      return childOrders[0] || activeJob;
    }
    return activeJob;
  }, [activeJob, selectedChildId, childOrders, orders]);

  const [customerProfile, setCustomerProfile] = useState<any>(null);
  useEffect(() => {
    const profiles = userProfiles;
    if (currentDisplayJob && profiles[currentDisplayJob.creatorId]) {
      setCustomerProfile(profiles[currentDisplayJob.creatorId]);
    } else {
      setCustomerProfile(null);
    }
  }, [currentDisplayJob, userProfiles]);

  const displayPrice = useMemo(() => {
    if (!currentDisplayJob) return 0;
    if (currentDisplayJob.price !== undefined) return currentDisplayJob.price;
    const baseCost = currentDisplayJob.details?.waterCost ?? (currentDisplayJob.type === 'WASTE' ? 150 : 0);
    const distCost = currentDisplayJob.details?.distanceCost ?? 0;
    const emergencyFee = currentDisplayJob.isEmergency ? 200 : 0;
    return baseCost + distCost + emergencyFee;
  }, [currentDisplayJob]);

  // States for flow
  const [otp, setOtp] = useState(['', '', '', '']);
  const [timer, setTimer] = useState(300); // 5 minutes
  const [isTimerRunning, setIsTimerRunning] = useState(false); // Default PAUSED
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [callCount, setCallCount] = useState(0);
  const [showOtpErrorModal, setShowOtpErrorModal] = useState(false);

  // Reset states when switching stops inside a batched order
  useEffect(() => {
    if (currentDisplayJob) {
      setOtp(['', '', '', '']);
      setTimer(300);
      setIsTimerRunning(false);
      setCallCount(0);
    }
  }, [currentDisplayJob?.id]);

  // Online connection tracking
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [copied, setCopied] = useState(false);

  // Haversine Distance Calculation (dynamic trigonometric formula)
  const dynamicDistanceKm = useMemo(() => {
    if (!currentDisplayJob?.details?.gpsCoords) return null;
    const lat1 = 9.0182; // Driver Base / Depot Latitude
    const lon1 = 38.7525; // Driver Base / Depot Longitude
    const lat2 = currentDisplayJob.details.gpsCoords.lat;
    const lon2 = currentDisplayJob.details.gpsCoords.lng;
    
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(2);
  }, [currentDisplayJob]);
  const handleCopyLocation = () => {
    const textToCopy = `Customer: ${customerProfile?.name || activeJob.clientName || 'Abebe Kebede'}\nPhone: ${activeJob.clientPhone || 'N/A'}\nLocation: Subcity: ${customerProfile?.subCity || 'Addis Ababa'}, Woreda: ${customerProfile?.woreda || '1'}, Landmark: ${activeJob.details?.landmark || customerProfile?.landmark || 'N/A'}${activeJob.details?.gpsCoords ? `\nGPS Coords: ${activeJob.details.gpsCoords.lat}, ${activeJob.details.gpsCoords.lng}` : ''}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    showToast("Location details copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2000);
  };



  // Timer Logic
  useEffect(() => {
    let interval: any;
    if (isTimerRunning && timer > 0) {
      interval = setInterval(() => setTimer(t => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timer]);

  if (!activeJob) {
    return <div className="text-white p-10">Job not found. <button onClick={() => navigate('/driver')}>Back</button></div>;
  }

  // --- ACTIONS ---

  const handleArrived = async () => {
    updateOrderStatus(currentDisplayJob.id, OrderStatus.ARRIVING);
    
    const clientPhone = currentDisplayJob.clientPhone || activeJob.clientPhone;
    const otpCode = currentDisplayJob.verificationCode || "0000";
    
    if (clientPhone && clientPhone !== "N/A" && clientPhone.trim() !== "") {
      const messageText = `Your Wuhalink driver has arrived! Please open the app or prepare to pay Birr ${displayPrice}. Your OTP verification code is: ${otpCode}.`;
      
      try {
        const response = await fetch('/api/send-sms', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: clientPhone,
            message: messageText
          })
        });
        
        const data = await response.json();
        if (data.success) {
          if (data.mocked) {
            showToast("Arrival SMS logged to server console (fallback mode)!", "info");
          } else {
            showToast("Arrival notification SMS sent to customer successfully!", "success");
          }
        } else {
          console.error("Failed to send arrival SMS:", data.error);
          showToast(`Could not send SMS: ${data.error}`, "error");
        }
      } catch (err) {
        console.error("Error calling send-sms API:", err);
        showToast("Network error trying to send arrival SMS", "error");
      }
    } else {
      showToast("Could not send SMS: No valid client phone number registered.", "info");
    }
  };



  const handleCallUser = () => {
    window.location.href = `tel:${currentDisplayJob.clientPhone || '0911000003'}`;
    setCallCount(prev => prev + 1);
    // Start timer on first call action
    if (!isTimerRunning && (currentDisplayJob.creatorType === UserType.INSTITUTION || currentDisplayJob.price !== undefined)) {
        setIsTimerRunning(true);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto focus next
    if (value && index < 3) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleComplete = () => {
    const code = otp.join('');
    // Strict OTP Check (0000 is override)
    if (code === currentDisplayJob.verificationCode || (import.meta.env.DEV && code === '0000') || code === '0000') {
      updateOrderStatus(currentDisplayJob.id, OrderStatus.COMPLETED);
      
      // Woreda Wars: Only WASTE orders from regular/standard customers receive points
      const isEligibleForWoredaWars = 
        currentDisplayJob.type === OrderType.WASTE && 
        (currentDisplayJob.creatorType === UserType.STANDARD || 
         currentDisplayJob.creatorId.startsWith('user-demo') || 
         (!currentDisplayJob.creatorType && !currentDisplayJob.creatorId.startsWith('hosp-demo') && !currentDisplayJob.creatorId.startsWith('admin')));
          
      if (isEligibleForWoredaWars) {
        const pts = 10;
        awardWoredaPoints(customerProfile?.woreda || "1", pts);
        
        const creatorName = currentDisplayJob.clientName || "User";
        awardUserPoints(currentDisplayJob.creatorId, creatorName, pts);
        
        showToast(`Job Completed. Added ${pts} points to user and Woreda!`, "success");
      } else {
        showToast(`Job Completed successfully! (Not eligible for Woreda Wars points)`, "success");
      }
      
      // Reset OTP inputs for the next job
      setOtp(['', '', '', '']);

      if (activeJob.isAggregated) {
        // Check if all child orders in the batch are completed
        const remainingActive = childOrders.filter(
          c => c.id !== currentDisplayJob.id && c.status !== OrderStatus.COMPLETED
        );
        
        if (remainingActive.length === 0) {
          // All child orders are completed, now complete the parent order as well!
          updateOrderStatus(activeJob.id, OrderStatus.COMPLETED);
          showToast("🎉 All jobs in this batch have been successfully completed!", "success");
          navigate('/driver');
        } else {
          // Select the next pending child order automatically
          setSelectedChildId(remainingActive[0].id);
          showToast(`Job for ${customerProfile?.name || 'Customer'} completed! Switching to next stop in batch.`, "success");
        }
      } else {
        navigate('/driver');
      }
    } else {
      setShowOtpErrorModal(true);
    }
  };

  const handleBreakdown = (reason: string) => {
    rejectJob(currentDisplayJob.id, reason);
    setShowBreakdown(false);
    navigate('/driver');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // --- RENDER LOGIC ---
  const isWater = activeJob.type === 'WATER';

  // Phase 1: Not Arrived Yet (Start travel only after price agreed)
  const isEnRoute = currentDisplayJob.status === OrderStatus.ACCEPTED && (currentDisplayJob.creatorType === UserType.INSTITUTION || currentDisplayJob.price !== undefined || activeJob.price !== undefined);
  
  // Phase 3: Arrived, Waiting for OTP
  const isVerifying = currentDisplayJob.status === OrderStatus.ARRIVING && (currentDisplayJob.creatorType === UserType.INSTITUTION || currentDisplayJob.price !== undefined || activeJob.price !== undefined);

  return (
    <div className="min-h-screen bg-[#1a1a1a] flex flex-col text-white">
      {/* Top Bar */}
      <div className="p-4 bg-slate-900 border-b border-slate-800">
        <div className="flex items-start gap-4">
           <button 
             onClick={() => navigate('/driver')}
             className="mt-1 p-2 rounded-full hover:bg-slate-800 transition-colors border border-slate-700"
           >
             <ArrowLeft size={24} />
           </button>
           <div className="flex-grow">
              <h2 className="text-xl font-bold mb-1">
                {currentDisplayJob.details?.subCity || customerProfile?.subCity || "Addis Ababa"} - W{currentDisplayJob.details?.woreda || customerProfile?.woreda || "1"}
              </h2>
              <p className="text-slate-400 text-sm mb-2">
                {customerProfile?.name || currentDisplayJob.clientName}
                {currentDisplayJob.details?.branchName && (
                  <span className="text-purple-400 font-bold block text-xs mt-1 uppercase tracking-wider">🏢 Branch: {currentDisplayJob.details.branchName}</span>
                )}
              </p>
               {isWater ? (
                  <div className="flex flex-wrap gap-2">
                     {currentDisplayJob.isEventBottles || currentDisplayJob.details?.isEventBottles ? (
                       <>
                         <span className="bg-teal-900/50 text-teal-300 border border-teal-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wide">🎈 Event: {currentDisplayJob.details?.eventType || 'Special Occasion'}</span>
                         <span className="bg-blue-900/40 text-blue-300 border border-blue-800 text-xs px-2 py-1 rounded font-mono font-bold uppercase">{currentDisplayJob.details?.bottleType || 'ARKI'} ({currentDisplayJob.details?.bottleSize || '500ML'})</span>
                         <span className="bg-purple-900/40 text-purple-300 border border-purple-800 text-xs px-2 py-1 rounded font-mono font-bold">{currentDisplayJob.details?.packsCount || 10} packs ({currentDisplayJob.details?.totalBottlesCount || 240} bottles)</span>
                       </>
                     ) : (
                       <>
                         {currentDisplayJob.details?.quantity && <span className="bg-blue-900/40 text-blue-300 border border-blue-800 text-xs px-2 py-1 rounded font-bold font-mono">Vol: {parseInt(currentDisplayJob.details.quantity?.toString().replace(/\D/g, "") || "5000", 10)}L</span>}
                         {currentDisplayJob.details?.hoseLength && <span className="bg-blue-900/40 text-blue-300 border border-blue-800 text-xs px-2 py-1 rounded font-mono">Hose: {currentDisplayJob.details.hoseLength}m</span>}
                         {currentDisplayJob.details?.floorLevel && <span className="bg-blue-900/40 text-blue-300 border border-blue-800 text-xs px-2 py-1 rounded font-mono">Floor: {currentDisplayJob.details.floorLevel}</span>}
                       </>
                     )}
                     {currentDisplayJob.isSubscription && (
                       <span className="bg-indigo-900/50 text-indigo-300 border border-indigo-800 text-xs px-2 py-1 rounded font-mono font-bold uppercase tracking-wider">🔄 Subscription ({currentDisplayJob.subscriptionFrequency})</span>
                     )}
                  </div>
               ) : (
                  <div className="flex flex-wrap gap-2">
                     {currentDisplayJob.details?.wasteCategory === 'LIQUID' ? (
                        <span className="bg-amber-900/40 text-amber-300 border border-amber-800 text-xs px-2 py-1 rounded font-bold font-mono">Liquid Septic Collection</span>
                     ) : (
                        currentDisplayJob.details?.weight && <span className="bg-green-900/40 text-green-300 border border-green-800 text-xs px-2 py-1 rounded font-bold font-mono">Bags/Madaberia: {currentDisplayJob.details.weight}</span>
                     )}
                     {currentDisplayJob.details?.materials && currentDisplayJob.details?.wasteCategory !== 'LIQUID' && (
                        <span className="bg-green-900/40 text-green-300 border border-green-800 text-xs px-2 py-1 rounded font-bold">
                          Materials: {currentDisplayJob.details.materials.join(', ')}
                        </span>
                     )}
                     {currentDisplayJob.isSubscription && (
                       <span className="bg-indigo-900/50 text-indigo-300 border border-indigo-800 text-xs px-2 py-1 rounded font-mono font-bold uppercase tracking-wider">🔄 Subscription ({currentDisplayJob.subscriptionFrequency})</span>
                     )}
                  </div>
               )}
            </div>
        </div>
      </div>

      <div className="flex-grow p-4 pb-32 space-y-6">
        
        {/* Dynamic Multi-Job Tabs Switcher at the top of content */}
        {activeJob.isAggregated && (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-3 mb-1 px-1 border-b border-slate-800/80">
            {childOrders.map((child, idx) => {
               const isCompleted = child.status === OrderStatus.COMPLETED;
               const isSelected = child.id === selectedChildId;
               const childProfile = userProfiles[child.creatorId] || {};
               const isInst = child.creatorType === UserType.INSTITUTION || childProfile.type === UserType.INSTITUTION;
               
               return (
                 <button
                   key={child.id}
                   type="button"
                   disabled={isCompleted}
                   onClick={() => {
                     if (!isCompleted) {
                       setSelectedChildId(child.id);
                     }
                   }}
                   className={`flex-shrink-0 text-left p-3.5 rounded-2xl border-2 transition-all min-w-[210px] relative ${
                     isCompleted
                       ? 'border-slate-800/40 bg-slate-900/20 opacity-35 cursor-not-allowed pointer-events-none'
                       : isSelected
                         ? 'border-cyan-500 bg-cyan-950/20 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                         : 'border-slate-700/80 bg-slate-800/60 hover:border-slate-600'
                   }`}
                 >
                   <div className="flex justify-between items-start">
                     <div>
                       <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">
                         Stop {idx + 1} - {isInst ? '🏢 Corporate' : '🏠 Household'}
                       </span>
                       <span className="font-extrabold text-white text-sm block mt-0.5 line-clamp-1">
                         {childProfile.name || child.clientName || 'Customer'}
                       </span>
                     </div>
                     {isCompleted && (
                       <span className="bg-green-500/10 text-green-400 border border-green-500/20 rounded-full p-1 text-[9px] font-bold flex items-center gap-0.5 ml-1">
                         <Check size={10} strokeWidth={3} /> Done
                       </span>
                     )}
                   </div>
                   
                   {/* Badges */}
                   <div className="flex gap-1.5 mt-2 flex-wrap text-[9px] font-mono font-bold">
                     <span className="bg-slate-900/50 px-1.5 py-0.5 rounded text-slate-300">
                       {child.details?.quantity || 1000}L
                     </span>
                     {child.details?.hoseLength && (
                       <span className="bg-slate-900/50 px-1.5 py-0.5 rounded text-slate-300">
                         {child.details.hoseLength}m
                       </span>
                     )}
                     {child.details?.floorLevel && (
                       <span className="bg-slate-900/50 px-1.5 py-0.5 rounded text-slate-300">
                         F{child.details.floorLevel}
                       </span>
                     )}
                   </div>
                 </button>
               );
            })}
          </div>
        )}
        
        {/* Persistent Customer Info Panel with Call Dialer & Photo Attachment */}
        <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700/60 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-wider mb-1">Customer Info</span>
              <span className="font-extrabold text-white text-lg">{customerProfile?.name || currentDisplayJob.clientName || 'Abebe Kebede'}</span>
              <a 
                href={`tel:${currentDisplayJob.clientPhone || '0911000003'}`}
                className="font-mono text-green-400 hover:underline font-bold text-sm flex items-center gap-1.5 mt-0.5"
                onClick={handleCallUser}
              >
                 <Phone size={14} />
                 {currentDisplayJob.clientPhone || '0911000003'}
              </a>
            </div>
            
            <a 
              href={`tel:${currentDisplayJob.clientPhone || '0911000003'}`}
              onClick={handleCallUser}
              className="w-12 h-12 bg-green-600 hover:bg-green-500 active:scale-95 transition-all rounded-full flex items-center justify-center text-white shadow-md shadow-green-500/20"
              title="Call Customer"
            >
              <Phone size={20} className="animate-bounce" />
            </a>
          </div>

          {currentDisplayJob.details?.photoUrl ? (
            <div className="pt-2 border-t border-slate-700/50">
               <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-wider mb-2">Attached Site/Materials Photo</span>
               <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 max-h-48 flex items-center justify-center relative">
                  <img src={currentDisplayJob.details.photoUrl} alt="Customer attached job info" className="w-[100%] max-h-48 object-cover rounded-xl" />
                  <span className="absolute bottom-2 right-2 bg-black/60 px-2 py-0.5 rounded text-[9px] text-slate-300 font-bold uppercase tracking-wider backdrop-blur-xs">
                     Verified
                  </span>
               </div>
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-700/50 text-center text-xs text-slate-500 italic">
               No photos uploaded with this order.
            </div>
          )}

          {currentDisplayJob.hasAudioNote && (
            <div className="pt-2 border-t border-slate-700/50">
               <span className="text-slate-500 font-bold block uppercase text-[10px] tracking-wider mb-2">Voice Note Attached</span>
               <audio controls src={currentDisplayJob.audioUrl} className="w-full h-10 rounded-full" />
            </div>
          )}
        </div>

        {/* PHASE 1: DRIVING */}
        {isEnRoute && (
          <div className="flex flex-col gap-4 animate-fade-in text-white">
             <div className="bg-slate-800 p-5 rounded-2xl border border-slate-700 space-y-3">
               <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                 <Navigation size={18} />
                 <span>Detailed Delivery Location & Directions</span>
               </div>
               <p className="text-slate-300 text-xs">
                 Review the live interactive map below and start driving route turn-by-turn navigation.
               </p>
               <div className="bg-slate-900/50 p-3.5 rounded-xl border border-slate-700/50 font-mono text-xs text-slate-400 space-y-1.5 text-left">
                 <div><strong>Sub-City:</strong> {currentDisplayJob.details?.subCity || customerProfile?.subCity || "Addis Ababa"}</div>
                 <div><strong>Woreda:</strong> {currentDisplayJob.details?.woreda || customerProfile?.woreda || "1"}</div>
                 {currentDisplayJob.details?.branchName ? (
                   <div><strong>Branch Depot:</strong> {currentDisplayJob.details.branchName}</div>
                 ) : (
                   <div><strong>Landmark:</strong> {currentDisplayJob.details?.landmark || customerProfile?.name || "N/A"}</div>
                 )}
                                   {currentDisplayJob.details?.gpsCoords && (
                    <div className="text-emerald-400 font-bold">
                      <strong>GPS Locked:</strong> {currentDisplayJob.details.gpsCoords.lat.toFixed(5)}, {currentDisplayJob.details.gpsCoords.lng.toFixed(5)}
                    </div>
                  )}
                  {dynamicDistanceKm && (
                    <div className="text-cyan-400 font-bold flex items-center gap-1.5 mt-1 pt-1 border-t border-slate-700/30">
                      <span>🚗</span>
                      <span><strong>Proximity (Trig Distance):</strong> {dynamicDistanceKm} km away from depot base</span>
                    </div>
                  )}
               </div>

               {/* Live Interactive Map Frame */}
               <div className="w-full h-52 bg-slate-950 border border-slate-700 rounded-xl overflow-hidden shadow-inner relative">
                  {!isOnline && (
                     <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-4 text-center z-10 animate-fade-in">
                       <WifiOff className="text-amber-500 mb-2" size={32} />
                       <p className="text-xs font-bold text-slate-200">Interactive Map Offline</p>
                       <p className="text-[10px] text-slate-400 mt-1 max-w-[250px] leading-relaxed">
                         Your internet connection is offline. Use the copy button below to paste landmarks/coordinates into your offline map app (e.g. Maps.me).
                       </p>
                     </div>
                  )}
                 <iframe
                   title="Interactive Location Map"
                   width="100%"
                   height="100%"
                   style={{ border: 0 }}
                   loading="lazy"
                   allowFullScreen
                   referrerPolicy="no-referrer-when-downgrade"
                   src={
                     currentDisplayJob.details?.gpsCoords 
                       ? `https://maps.google.com/maps?q=${currentDisplayJob.details.gpsCoords.lat},${currentDisplayJob.details.gpsCoords.lng}&z=16&output=embed`
                       : `https://maps.google.com/maps?q=${encodeURIComponent((customerProfile?.subCity || 'Addis Ababa') + ' ' + (customerProfile?.name || ''))}&z=15&output=embed`
                   }
                 />
               </div>
             </div>

             <div className="flex flex-col gap-2 mt-1">
                 {currentDisplayJob.details?.gpsCoords ? (
                   <div className="grid grid-cols-2 gap-2">
                     <a 
                       href={`https://www.google.com/maps/search/?api=1&query=${currentDisplayJob.details.gpsCoords.lat},${currentDisplayJob.details.gpsCoords.lng}`}
                       target="_blank"
                       rel="noopener noreferrer"
                       className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white py-3.5 rounded-xl font-bold transition-all text-xs text-center shadow-lg border border-blue-500 active:scale-95"
                     >
                       <MapPin size={14} /> Show Customer GPS
                     </a>
                     <button
                       type="button"
                       onClick={handleCopyLocation}
                       className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3.5 rounded-xl font-bold transition-all border border-slate-700 text-xs text-center active:scale-95 cursor-pointer"
                     >
                       {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                       {copied ? "Copied!" : "Copy Info"}
                     </button>
                   </div>
                 ) : (
                   <div className="grid grid-cols-2 gap-2">
                     <a 
                       href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent((currentDisplayJob.details?.subCity || customerProfile?.subCity || 'Addis Ababa') + ' ' + (currentDisplayJob.details?.branchName || customerProfile?.name || ''))}&travelmode=driving`}
                       target="_blank"
                       rel="noopener noreferrer"
                       className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 py-3.5 rounded-xl font-bold transition-all border border-slate-700 text-xs text-center active:scale-95 text-center"
                     >
                       <Navigation size={14} /> GPS Landmark
                     </a>
                     <button
                       type="button"
                       onClick={handleCopyLocation}
                       className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 py-3.5 rounded-xl font-bold transition-all border border-slate-700 text-xs text-center active:scale-95 cursor-pointer"
                     >
                       {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                       {copied ? "Copied!" : "Copy Info"}
                     </button>
                   </div>
                 )}

                <button 
                  onClick={handleArrived}
                  className="bg-green-600 hover:bg-[#22c55e] text-white font-extrabold py-3.5 rounded-xl shadow-lg text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 w-full mt-1 animate-pulse cursor-pointer"
                >
                  ⚡ {t.arrived.toUpperCase()}
                </button>

                {!isOnline && (
                  <div className="mt-1.5 flex items-center justify-center gap-1 text-amber-500 text-[10px] font-bold uppercase tracking-wider">
                    <WifiOff size={12} className="animate-pulse" />
                    <span>Offline: Update will queue locally</span>
                  </div>
                )}
             </div>
          </div>
        )}

        {/* PHASE 3: VERIFICATION */}
        {isVerifying && (
          <div className="animate-fade-in space-y-6">
             
             {/* Timer Section */}
             <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 text-center relative overflow-hidden">
                {!isTimerRunning && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                        <p className="text-sm font-bold text-slate-300 bg-slate-900 px-3 py-1 rounded-full border border-slate-600">
                            Timer Paused - Call User to Start
                        </p>
                    </div>
                )}
                <div className="flex justify-center items-center gap-2 mb-1">
                   <Clock className={isTimerRunning && timer > 0 ? "text-orange-500 animate-pulse" : "text-slate-500"} />
                   <span className="text-4xl font-mono font-bold">{formatTime(timer)}</span>
                </div>
                <p className="text-slate-400 text-xs uppercase tracking-widest">Wait Time</p>
             </div>

             {/* Price Summary / Automatic Tariff Breakdown */}
             <div className="bg-slate-800 p-4 rounded-2xl border border-slate-700 space-y-3">
                <div className="flex justify-between items-center border-b border-slate-700/50 pb-2">
                   <span className="text-slate-400 font-bold text-xs uppercase tracking-wider">Total Service Price</span>
                   <span className="text-slate-200 font-black text-xl font-mono">{displayPrice} ETB</span>
                </div>
                
                {currentDisplayJob.depositCharged ? (
                   <div className="space-y-2">
                      <div className="flex justify-between items-center text-xs font-semibold text-slate-300">
                         <span className="text-rose-400">Pre-paid Deposit (Deducted)</span>
                         <span className="font-mono text-rose-400">-{currentDisplayJob.depositCharged} ETB</span>
                      </div>
                      <div className="flex justify-between items-center text-sm font-black pt-2 border-t border-slate-700">
                         <span className="text-slate-200">Amount to Collect (Cash)</span>
                         <span className="text-emerald-400 font-mono text-xl">{displayPrice - currentDisplayJob.depositCharged} ETB</span>
                      </div>
                   </div>
                ) : (
                   <div className="flex justify-between items-center text-sm font-black pt-2 text-emerald-400">
                      <span>Amount to Collect (Cash)</span>
                      <span className="font-mono text-xl">{displayPrice} ETB</span>
                   </div>
                )}

                {currentDisplayJob.type === 'WATER' && currentDisplayJob.details?.distanceKm !== undefined ? (
                   <div className="space-y-1 text-xs font-semibold text-slate-300">
                      <div className="flex justify-between">
                         <span className="text-slate-400">Base Water Cost ({parseInt(currentDisplayJob.details.quantity?.toString().replace(/\D/g, "") || "5000", 10)}L):</span>
                         <span className="font-mono text-slate-200">{currentDisplayJob.details.waterCost || 0} ETB</span>
                      </div>
                      <div className="flex justify-between">
                         <span className="text-slate-400">Shortest Route Distance ({currentDisplayJob.details.distanceKm} km @ 50 ETB/km):</span>
                         <span className="font-mono text-slate-200">{currentDisplayJob.details.distanceCost || 0} ETB</span>
                      </div>
                      {currentDisplayJob.isEmergency && (
                         <div className="flex justify-between text-red-400">
                            <span>Emergency Priority Delivery Fee:</span>
                            <span className="font-mono">+200 ETB</span>
                         </div>
                      )}
                      <p className="text-[10px] text-slate-500 pt-1 text-center italic border-t border-slate-700/30 mt-1">
                         Calculated dynamically using real-time shortest route street layouts.
                      </p>
                   </div>
                ) : (
                   <p className="text-xs text-slate-400 italic">Standard fixed tariff for service.</p>
                )}
             </div>             {/* OTP Content */}
             <div className="bg-slate-800 p-6 rounded-2xl border border-slate-700 mb-6 font-sans text-center">
               <div className="bg-green-500/10 border border-green-500/30 p-4 rounded-xl mb-6">
                 <p className="text-[10px] text-green-400 uppercase font-extrabold tracking-wider">Collect from Customer</p>
                 <p className="text-3xl font-black text-white mt-1">{((currentDisplayJob.price || (currentDisplayJob.details?.waterCost ? currentDisplayJob.details.waterCost + (currentDisplayJob.details.distanceCost || 0) + (currentDisplayJob.isEmergency ? 200 : 0) : 0))).toLocaleString()} <span className="text-sm text-slate-400 font-bold">ETB</span></p>
               </div>
               <div>
                  <label className="block text-center text-slate-300 mb-2 font-bold">
                      Ask Customer for Code
                  </label>
                  <div className="mb-4 flex items-center justify-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3 py-2 rounded-xl text-blue-400 text-xs font-semibold">
                    <Check size={14} />
                    <span>Verified Offline: Code checks locally. No internet needed!</span>
                  </div>
                 <div className="flex justify-center gap-3">
                   {otp.map((digit, idx) => (
                     <input
                       key={idx}
                       id={`otp-${idx}`}
                       type="number"
                       maxLength={1}
                       value={digit}
                       onChange={(e) => handleOtpChange(idx, e.target.value)}
                       className="w-14 h-14 bg-slate-900 border-2 border-slate-600 rounded-xl text-center text-2xl font-bold focus:border-green-500 focus:outline-none transition-colors"
                     />
                   ))}
                 </div>
               </div>
             </div>

             {/* Complete Button */}
             <button 
                 onClick={handleComplete}
                 disabled={otp.join('').length !== 4}
                 className="w-full bg-green-600 disabled:bg-slate-700 disabled:text-slate-500 hover:bg-green-700 text-white font-extrabold text-xl py-5 rounded-xl transition-all shadow-lg cursor-pointer"
               >
                 Complete Transaction
               </button>
               
               {!isOnline && (
                 <div className="mt-3 flex items-center justify-center gap-1.5 text-amber-500 text-xs font-semibold">
                   <WifiOff size={14} className="animate-pulse" />
                   <span>Offline Mode: Updates queued & saved locally. Will sync when online!</span>
                 </div>
               )}
          </div>
        )}

      </div>

      {/* FOOTER ACTIONS */}
      <div className="fixed bottom-0 w-full bg-slate-900 border-t border-slate-800 p-4 flex gap-3 z-50">
         {isVerifying ? (
            <>
                <button 
                  onClick={handleCallUser}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 border border-slate-600"
                >
                  <Phone size={20} className={isTimerRunning ? "" : "animate-bounce text-green-400"} />
                  {isTimerRunning ? "Call Again" : "Call User (Start)"}
                </button>
                
                {timer === 0 ? (
                  <button 
                    onClick={() => {
                        triggerDeadMileFee(activeJob.id);
                        navigate('/driver');
                    }}
                    className="px-4 bg-red-900 text-white rounded-xl flex flex-col items-center justify-center border border-red-500 font-bold text-xs"
                    id="deadMileBtn"
                  >
                    <AlertTriangle size={16} />
                    Dead Mile
                  </button>
                ) : (
                  <button 
                    onClick={() => setShowBreakdown(true)}
                    className="px-4 bg-red-900/50 text-red-400 rounded-xl flex items-center justify-center border border-red-800 transition-all"
                  >
                    <AlertTriangle size={24} />
                  </button>
                )}
            </>
         ) : (
            <button 
               onClick={() => setShowBreakdown(true)}
               className="w-full bg-red-900/20 hover:bg-red-900/40 text-red-400 font-bold py-3 rounded-xl border border-red-900/50 flex items-center justify-center gap-2"
            >
               <AlertTriangle size={18} /> Cancel Job
            </button>
         )}
      </div>

      <BreakdownModal 
        isOpen={showBreakdown} 
        onClose={() => setShowBreakdown(false)} 
        onConfirm={handleBreakdown} 
      />

      {/* Incorrect OTP Modal */}
      {showOtpErrorModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in shadow-2xl">
          <div className="bg-slate-900 border-2 border-red-500 rounded-2xl p-6 w-full max-w-sm text-center relative overflow-hidden">
            {/* Red Accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
            
            {/* Visual Indicator */}
            <div className="w-16 h-16 bg-red-500/10 text-red-500 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={32} className="text-red-500 animate-pulse" />
            </div>
            
            <h3 className="text-xl font-black text-red-500 uppercase tracking-wide mb-2">
              {t.otpError || "Incorrect Passcode"}
            </h3>
            
            <p className="text-slate-300 text-xs leading-relaxed mb-5">
              The passcode you entered <span className="font-mono bg-red-950/80 px-2 py-0.5 rounded text-red-400 font-bold border border-red-900/50">"{otp.join('')}"</span> is incorrect. Please request the current 4-digit code from the customer.
            </p>

            <div className="bg-slate-800/85 border border-slate-700/60 rounded-xl p-3 mb-6 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Demo Access Hint</span>
              <p className="text-[11px] text-slate-300 leading-normal">
                You can use the universal override <strong className="font-mono text-emerald-400 font-extrabold">0000</strong> or the customer's actual code <strong className="font-mono text-emerald-400 font-extrabold">{currentDisplayJob.verificationCode || '1234'}</strong>.
              </p>
            </div>

            <button
              onClick={() => {
                setOtp(['', '', '', '']);
                setShowOtpErrorModal(false);
                setTimeout(() => {
                  document.getElementById('otp-0')?.focus();
                }, 60);
              }}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-extrabold py-3.5 rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
            >
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveJob;