import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS, SUB_CITIES, WOREDAS, getMockPhoto, WATER_SCHEDULES, isWaterFlowingToday } from '../constants';
import { getDistanceFromLatLonInKm } from '../utils/locationUtils';
import { OrderType, OrderStatus, UserType } from '../types';
import { 
  MapPin, 
  AlertTriangle, 
  Building2, 
  CloudOff, 
  AlertOctagon, 
  Mic, 
  Square, 
  Check, 
  Loader, 
  Camera, 
  ChevronRight, 
  ChevronLeft, 
  Calendar, 
  Info, 
  Clock, 
  Droplet, 
  Truck,
  Sparkles,
  DollarSign
} from 'lucide-react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in react-leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const LocationPicker = ({ position, setPosition }: { position: {lat: number, lng: number} | null, setPosition: (p: {lat: number, lng: number}) => void }) => {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return position ? <Marker position={[position.lat, position.lng]} /> : null;
};

const CreateWaterOrder: React.FC = () => {
  const { user, language, addOrder, isOnline, blackoutZones, showToast, orders, updateUser, addTransferScreenshot } = useApp();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();
  const location = useLocation();
  const preselect = location.state?.preselect;

  const userOrders = useMemo(() => orders.filter(o => o.creatorId === user?.id), [orders, user?.id]);
  const isFirstOrder = userOrders.length === 0;
  
  const [screenshotUrl, setScreenshotUrl] = useState<string>('');
  const [hasConfirmedTransfer, setHasConfirmedTransfer] = useState(false);
  const isPendingApproval = user?.type === UserType.INSTITUTION && user?.approvalStatus !== 'APPROVED';
  const isDepositUnpaid = isFirstOrder && user?.type !== UserType.INSTITUTION && (!hasConfirmedTransfer || !screenshotUrl);

  const [selectedBranchId, setSelectedBranchId] = useState<string>('default');

  const selectedBranch = useMemo(() => {
    if (selectedBranchId === 'default' || !user?.branches) return null;
    return user.branches.find(b => b.id === selectedBranchId) || null;
  }, [selectedBranchId, user?.branches]);

  const subCity = selectedBranch ? selectedBranch.subCity : (user?.subCity || SUB_CITIES[0]);
  const woreda = selectedBranch ? selectedBranch.woreda : (user?.woreda || WOREDAS[0]);

  const scheduleInfo = WATER_SCHEDULES[subCity]?.[woreda];
  const isFlowingToday = isWaterFlowingToday(subCity, woreda);
  const [scheduledDate, setScheduledDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [isSubscription, setIsSubscription] = useState(false);
  const [subFrequency, setSubFrequency] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [subDays, setSubDays] = useState<string[]>([]);
  const [subMonthDay, setSubMonthDay] = useState<number>(1);
  const [quantity, setQuantity] = useState<string>('5000');
  const [hoseLength, setHoseLength] = useState<string>('15');
  const [floorLevel, setFloorLevel] = useState<string>('Ground');
  const [isEmergency, setIsEmergency] = useState(false); // Default to false for all users, letting them choose
  const [showBlackoutModal, setShowBlackoutModal] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (selectedBranch) {
      setGpsCoords(selectedBranch.gps);
    } else {
      setGpsCoords(null);
    }
  }, [selectedBranch]);

  // Event Bottled Water States
  const [isEventBottles, setIsEventBottles] = useState(preselect === 'event');
  const [eventType, setEventType] = useState<'Wedding' | 'Corporate Meeting' | 'General Event' | 'Private Party'>('Wedding');
  const [bottleType, setBottleType] = useState<'ARKI' | 'YES' | 'ONE'>('ARKI');
  const [bottleSize, setBottleSize] = useState<'500ML' | '1L' | '2L'>('500ML');
  const [packsCount, setPacksCount] = useState<number>(10);
  const [coolerBoxes, setCoolerBoxes] = useState<boolean>(false);
  const [customLabels, setCustomLabels] = useState<boolean>(false);
  
  // Wizard Step State
  const [step, setStep] = useState(1);
  
  // Voice & Photo Note State
  const [isRecording, setIsRecording] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Missing Summary Variables for Step 5 Review Screen
  const deliverySchedule = isEmergency ? 'IMMEDIATE' : 'SCHEDULED';
  const scheduledTimeSlot = 'Morning (9:00 AM - 12:00 PM)';
  const addressDetails = selectedBranch 
    ? `🏢 ${selectedBranch.name} (${selectedBranch.subCity}, Woreda ${selectedBranch.woreda})` 
    : `📍 Home Delivery (Subcity: ${subCity}, Woreda: ${woreda})`;
  const receiverName = user?.name || 'Abebe Kebede';
  const receiverPhone = user?.phoneNumber || '0911000003';
  const driverNotes = hasAudio ? '🎤 Voice instructions attached' : 'No special instruction';

  const handlePhotoCapture = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 800; // max width
                const MAX_HEIGHT = 800;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.6); // Compress to base64 jpeg
                setPhotoDataUrl(dataUrl);
                setHasPhoto(true);
                showToast("Photo attached successfully!", "success");
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    }
  };

  const isHospital = false; // Hospital priority (free) removed as requested

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioDataUrl(reader.result as string);
          setHasAudio(true);
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      if (navigator.vibrate) navigator.vibrate(50);
      
      // Enforce 10s limit
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            stopRecording();
        }
      }, 10000);
    } catch (error) {
      console.error("Microphone error:", error);
      showToast("Could not access microphone", "error");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (navigator.vibrate) navigator.vibrate(50);
    }
  };

  const handleRecordToggle = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  useEffect(() => {
    // Auto locate GPS
    setIsGettingLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setGpsCoords({ lat: latitude, lng: longitude });
          setIsGettingLocation(false);
        },
        (error) => {
          console.warn("GPS Warning (fallback applied):", error.message);
          setGpsCoords({ lat: 9.0054, lng: 38.7636 });
          setIsGettingLocation(false);
        }
      );
    } else {
      setIsGettingLocation(false);
    }
  }, []);

  const hasGpsData = gpsCoords !== null;

  // Dynamic Itemized Pricing Calculator
  const getPricing = () => {
    if (isEventBottles) {
      const packPrices: { [key: string]: number } = { '500ML': 280, '1L': 220, '2L': 180 };
      const packPrice = packPrices[bottleSize] || 280;
      const baseCost = packsCount * packPrice;
      const addonsCost = (coolerBoxes ? 300 : 0) + (customLabels ? 500 : 0);
      const deliveryBase = 150;
      const deliveryVolumeFee = packsCount > 10 ? Math.ceil((packsCount - 10) / 5) * 50 : 0;
      const deliveryFee = deliveryBase + deliveryVolumeFee;
      const total = baseCost + addonsCost + deliveryFee;
      return {
        isEvent: true,
        baseCost,
        addonsCost,
        deliveryFee,
        total,
        isFirstOrder,
        firstOrderDeposit: isFirstOrder ? 200 : 0
      };
    } else {
      const qty = parseInt(quantity) || 5000;
      const waterCost = Math.round((qty / 1000) * 800);
      const deliveryFee = 350; // standard mock distance delivery
      const emergencyFee = isEmergency ? 200 : 0;
      const total = waterCost + deliveryFee + emergencyFee;
      return {
        isEvent: false,
        baseCost: waterCost,
        addonsCost: emergencyFee,
        deliveryFee,
        total,
        isFirstOrder,
        firstOrderDeposit: isFirstOrder ? 200 : 0
      };
    }
  };

  const pricing = getPricing();

  const isStepValid = (stepNum: number) => {
    if (stepNum === 1) return true;
    if (stepNum === 2) {
      if (isEventBottles) {
        return packsCount >= 5;
      } else {
        return parseInt(quantity) > 0;
      }
    }
    if (stepNum === 3) {
      if (isSubscription) {
        if (subFrequency === 'WEEKLY') {
          return subDays.length > 0;
        }
      }
      return !!scheduledDate;
    }
    if (stepNum === 4) {
      return true; // Locations / Attachments are optional/have fallback
    }
    return true;
  };

  const handleNextStep = () => {
    if (isStepValid(step)) {
      setStep(prev => Math.min(5, prev + 1));
      if (navigator.vibrate) navigator.vibrate(25);
    } else {
      showToast("Please complete the required details for this step", "error");
    }
  };

  const handlePrevStep = () => {
    setStep(prev => Math.max(1, prev - 1));
    if (navigator.vibrate) navigator.vibrate(25);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // Check for blackout
    const hasBlackout = blackoutZones.some(zone => 
      zone === subCity || 
      zone === `${subCity} - Woreda ${woreda}` || 
      zone.startsWith(`${subCity} - Woreda ${woreda} - Kebele`) ||
      zone.includes(`${subCity} - Woreda ${woreda}`)
    );
    if (hasBlackout) {
        setShowBlackoutModal(true);
        return;
    }

    setIsSubmitting(true);
    if (navigator.vibrate) navigator.vibrate(50);
    
    // Simulate network delay
    setTimeout(() => {
        // Create Order Object
        const newOrder = {
          id: Date.now().toString(),
          type: OrderType.WATER,
          isEventBottles: isEventBottles,
          status: OrderStatus.PENDING,
          createdAt: Date.now(),
          isEmergency: isEventBottles ? false : isEmergency,
          synced: isOnline,
          isFirstOrder,
          depositCharged: isFirstOrder ? 200 : undefined,
          isSubscription: isEventBottles ? false : isSubscription,
          subscriptionFrequency: (!isEventBottles && isSubscription) ? subFrequency : undefined,
          subscriptionDays: (!isEventBottles && isSubscription && subFrequency === 'WEEKLY') ? subDays : undefined,
          subscriptionMonthDay: (!isEventBottles && isSubscription && subFrequency === 'MONTHLY') ? subMonthDay : undefined,
          details: isEventBottles ? {
            isEventBottles: true,
            eventType,
            bottleType,
            bottleSize,
            packsCount,
            totalBottlesCount: packsCount * (bottleSize === '500ML' ? 24 : bottleSize === '1L' ? 12 : 6),
            coolerBoxes,
            customLabels,
            quantity: packsCount,
            hasPhoto: hasPhoto,
            photoUrl: photoDataUrl || (hasPhoto ? getMockPhoto('WATER') : undefined),
            gpsCoords: gpsCoords || undefined,
            subCity,
            woreda,
            branchId: selectedBranch ? selectedBranch.id : undefined,
            branchName: selectedBranch ? selectedBranch.name : undefined,
          } : {
            quantity: parseInt(quantity),
            hoseLength,
            floorLevel,
            hasPhoto: hasPhoto,
            photoUrl: photoDataUrl || (hasPhoto ? getMockPhoto('WATER') : undefined),
            gpsCoords: gpsCoords || undefined,
            subCity,
            woreda,
            branchId: selectedBranch ? selectedBranch.id : undefined,
            branchName: selectedBranch ? selectedBranch.name : undefined,
          },
          scheduledDate,
          hasAudioNote: hasAudio,
          audioUrl: audioDataUrl || undefined,
          verificationCode: Math.floor(1000 + Math.random() * 9000).toString()
        };

        addOrder(newOrder);
        if (isFirstOrder && user?.type !== UserType.INSTITUTION && screenshotUrl && user) {
          addTransferScreenshot({
            id: Date.now().toString(),
            userId: user.id,
            orderId: newOrder.id,
            imageUrl: screenshotUrl,
            status: "PENDING",
            amount: 200,
            createdAt: Date.now()
          });
          updateUser({ antiSpamDeposit: 200 });
        }
        setIsSuccess(true);
        setTimeout(() => {
            setIsSubmitting(false);
            setIsSuccess(false);
            navigate('/');
        }, 1500);
    }, 1000);
  };

  return (
    <div className="max-w-xl mx-auto relative pb-20 animate-fade-in" id="create-water-order-page">
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 dark:bg-blue-500/10 flex items-center justify-center text-white dark:text-blue-400 shadow-lg shadow-blue-500/15">
           <MapPin size={24} className="stroke-[2.5]" />
        </div>
        <div>
          <h2 className="text-2xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            {t.orderWater}
          </h2>
          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Secure Pure Water Delivery</p>
        </div>
      </div>

      {/* Progress Wizard Bar */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Step {step} of 5</span>
          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            {step === 1 && "Choose Service"}
            {step === 2 && "Configure Package"}
            {step === 3 && "Logistics & Schedule"}
            {step === 4 && "Location & Attachments"}
            {step === 5 && "Review & Confirm"}
          </span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <div 
              key={s} 
              className={`h-full flex-1 transition-all duration-300 rounded-full ${
                step >= s 
                  ? 'bg-blue-600 dark:bg-blue-500' 
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>

      {!isOnline && (
        <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/40 rounded-2xl flex items-center gap-3 text-yellow-800 dark:text-yellow-300 text-xs font-semibold">
           <CloudOff size={18} />
           {t.offline}
        </div>
      )}

      {/* Main Wizard Form Container */}
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: SERVICE TYPE */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-4">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Select Water Supply Type</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option 1: Tanker Delivery */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsEventBottles(false);
                      handleNextStep();
                    }}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all text-center group cursor-pointer ${
                      !isEventBottles 
                        ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 text-blue-900 dark:text-blue-300 shadow-md' 
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4 group-hover:scale-110 transition-transform">
                      <Truck size={30} />
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">🚚 Tanker Delivery</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold max-w-[200px] leading-normal">
                      Direct bulk water shipment for house tanks, commercial sumps, or construction needs.
                    </p>
                  </button>

                  {/* Option 2: Event Bottles */}
                  <button
                    type="button"
                    onClick={() => {
                      setIsEventBottles(true);
                      handleNextStep();
                    }}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all text-center group cursor-pointer ${
                      isEventBottles 
                        ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 text-blue-900 dark:text-blue-300 shadow-md' 
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center text-teal-600 dark:text-teal-400 mb-4 group-hover:scale-110 transition-transform">
                      <Droplet size={30} />
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">🎈 Event Bottles</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold max-w-[200px] leading-normal">
                      Centralized warehouse bottled water packs with cooling & custom label branding add-ons.
                    </p>
                  </button>
                </div>
              </div>

              {/* Informative Schedule/Warehouse status */}
              {isEventBottles ? (
                 <div className="p-4 bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/10 dark:to-emerald-950/10 border border-teal-100 dark:border-teal-950/30 rounded-2xl flex items-start gap-3.5 text-teal-900 dark:text-teal-300 shadow-sm">
                    <span className="text-xl">🍾</span>
                    <div>
                       <h4 className="font-extrabold text-xs uppercase tracking-wider text-teal-800 dark:text-teal-400">Independent Warehouse Stock</h4>
                       <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold mt-1">
                          Our premium event stock is managed in centralized logistics centers and is 100% independent of municipal pipeline schedules or outages!
                       </p>
                    </div>
                 </div>
              ) : (
                 scheduleInfo && (
                    <div className={`p-4 rounded-2xl border flex items-start gap-3.5 shadow-sm ${
                      isFlowingToday 
                        ? "bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/10 dark:to-indigo-950/10 border-blue-100 dark:border-blue-950/30 text-blue-900 dark:text-blue-300" 
                        : "bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-950/10 dark:to-yellow-950/10 border-amber-100 dark:border-amber-950/30 text-amber-900 dark:text-amber-300"
                    }`}>
                       <span className="text-xl">{isFlowingToday ? "💧" : "🚫"}</span>
                       <div>
                          <h4 className={`font-extrabold text-xs uppercase tracking-wider ${isFlowingToday ? "text-blue-800 dark:text-blue-400" : "text-amber-800 dark:text-amber-400"}`}>
                             Municipal Schedule: {isFlowingToday ? "Water Flowing Today!" : "Municipal Pipeline is Dry"}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold mt-1">
                             In <strong>{subCity} Woreda {woreda}</strong>, municipal water flows on <strong>{scheduleInfo.flowDays.join(', ')}</strong>.
                             {isFlowingToday ? (
                                <span> Pipeline flowing. Order a tanker only if you suffer local storage deficits.</span>
                             ) : (
                                <span> Pipeline rationing is active. Tanker is highly recommended!</span>
                             )}
                          </p>
                       </div>
                    </div>
                 )
              )}
            </motion.div>
          )}

          {/* STEP 2: CONFIGURE PACKAGE */}
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">
                    {isEventBottles ? "Configure Event Bottles Pack" : "Choose Tanker Volume"}
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Select your capacity presets or input custom volume requirements.</p>
                </div>

                {!isEventBottles ? (
                  <div className="space-y-5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Tanker Capacity Presets</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { val: '1000', label: '1,000 Liters', icon: '🪣', desc: 'Small Sump' },
                        { val: '2000', label: '2,000 Liters', icon: '🛢️', desc: 'Standard Sump' },
                        { val: '3000', label: '3,000 Liters', icon: '💧', desc: 'Medium Tank' },
                        { val: '4000', label: '4,000 Liters', icon: '🌊', desc: 'Large Tank' },
                        { val: '5000', label: '5,000 Liters', icon: '🚚', desc: 'Household Standard' },
                      ].map((item) => (
                        <button
                          type="button"
                          key={item.val}
                          onClick={() => setQuantity(item.val)}
                          className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                            quantity === item.val
                              ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 shadow-sm'
                              : 'border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/50 text-slate-500 hover:border-slate-200 dark:hover:border-slate-700'
                          }`}
                        >
                          <span className="text-2xl mb-2">{item.icon}</span>
                          <span className="text-xs font-black">{item.label}</span>
                          <span className="text-[9px] text-slate-400 dark:text-slate-500 font-bold mt-1 uppercase tracking-wide">{item.desc}</span>
                        </button>
                      ))}

                      {/* Custom Volume Input Card */}
                      <div className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                        !['1000', '2000', '3000', '4000', '5000'].includes(quantity) && quantity 
                          ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20' 
                          : 'border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/50'
                      }`}>
                         <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 mb-1.5 uppercase">Custom Volume</span>
                         <input
                           type="number"
                           step="1000"
                           placeholder="Other Liters"
                           value={!['1000', '2000', '3000', '4000', '5000'].includes(quantity) ? quantity : ''}
                           onChange={(e) => setQuantity(e.target.value)}
                           onBlur={(e) => {
                             let val = parseInt(e.target.value);
                             if (!isNaN(val)) {
                               val = Math.round(val / 1000) * 1000;
                               if (val <= 0) val = 1000;
                               setQuantity(val.toString());
                             }
                           }}
                           className="w-full text-center bg-white dark:bg-slate-800 text-xs font-black p-2 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:text-white"
                         />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 p-4 bg-slate-50/50 dark:bg-slate-950/40 rounded-2xl border border-slate-150 dark:border-slate-800/80">
                    <h3 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 tracking-wider flex items-center gap-1.5 mb-3">
                      <Sparkles size={14} /> Pack Logistics configuration
                    </h3>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">Event Type</label>
                        <select
                          value={eventType}
                          onChange={(e) => setEventType(e.target.value as any)}
                          className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold dark:text-white"
                        >
                          <option value="Wedding">💍 Wedding</option>
                          <option value="Corporate Meeting">💼 Corporate Meeting</option>
                          <option value="General Event">🎉 General Event</option>
                          <option value="Private Party">🎈 Private Party</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">Premium Brand</label>
                        <select
                          value={bottleType}
                          onChange={(e) => setBottleType(e.target.value as any)}
                          className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold dark:text-white"
                        >
                          <option value="ARKI">Arki Premium Spring</option>
                          <option value="YES">Yes Natural Mineral</option>
                          <option value="ONE">One Premium Purified</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">Bottle Size Choice</label>
                        <select
                          value={bottleSize}
                          onChange={(e) => setBottleSize(e.target.value as any)}
                          className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold dark:text-white"
                        >
                          <option value="500ML">500ml Pack (24 pcs)</option>
                          <option value="1L">1L Pack (12 pcs)</option>
                          <option value="2L">2L Pack (6 pcs)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mb-1.5">Packs (Min 5)</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPacksCount(prev => Math.max(5, prev - 1))}
                            className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold active:scale-95 text-slate-700 dark:text-white"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={5}
                            value={packsCount}
                            onChange={(e) => setPacksCount(Math.max(5, parseInt(e.target.value) || 5))}
                            className="flex-grow p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono font-black text-center dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setPacksCount(prev => prev + 1)}
                            className="w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold active:scale-95 text-slate-700 dark:text-white"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center bg-blue-100/40 dark:bg-blue-900/20 p-3 rounded-xl text-xs font-bold text-blue-800 dark:text-blue-300 border border-blue-200/30">
                      <span>Total bottles calculated:</span>
                      <span className="font-mono font-black">
                        {packsCount * (bottleSize === '500ML' ? 24 : bottleSize === '1L' ? 12 : 6)} bottles
                      </span>
                    </div>

                    {/* Premium Addons */}
                    <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={coolerBoxes}
                          onChange={(e) => setCoolerBoxes(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Rent Cooler Boxes + Ice (+300 ETB)</span>
                      </label>

                      <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={customLabels}
                          onChange={(e) => setCustomLabels(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Personalized Custom Sticker Labels (+500 ETB)</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 3: SCHEDULING & LOGISTICS */}
          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">Logistics & Scheduling</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Select delivery speed, recurrence patterns, and technical on-site configurations.</p>
                </div>

                {/* Delivery schedule toggler */}
                <div className="space-y-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Delivery Frequency Mode</label>
                  <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsSubscription(false)}
                      className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                        !isSubscription 
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      📅 One-Time
                    </button>
                    <button
                      type="button"
                      disabled={isEventBottles}
                      onClick={() => setIsSubscription(true)}
                      className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        isSubscription 
                          ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                      title={isEventBottles ? "Event bottles do not support subscriptions" : ""}
                    >
                      🔄 Subscription
                    </button>
                  </div>

                  {!isSubscription ? (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Scheduled Delivery Date</label>
                      <input 
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-1 focus:ring-blue-500 focus:outline-none dark:text-white text-sm font-semibold"
                      />
                    </div>
                  ) : (
                    <div className="space-y-4 animate-fade-in p-4 bg-slate-50/50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850 rounded-2xl">
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Subscription Frequency</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSubFrequency('WEEKLY')}
                            className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                              subFrequency === 'WEEKLY'
                                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60 font-black'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                            }`}
                          >
                            Every Week
                          </button>
                          <button
                            type="button"
                            onClick={() => setSubFrequency('MONTHLY')}
                            className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                              subFrequency === 'MONTHLY'
                                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800/60 font-black'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                            }`}
                          >
                            Every Month
                          </button>
                        </div>
                      </div>

                      {subFrequency === 'WEEKLY' ? (
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Scheduled Delivery Days</label>
                          <div className="flex flex-wrap gap-1.5">
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                              const active = subDays.includes(day);
                              return (
                                <button
                                  type="button"
                                  key={day}
                                  onClick={() => {
                                    if (active) {
                                      setSubDays(subDays.filter((d) => d !== day));
                                    } else {
                                      setSubDays([...subDays, day]);
                                    }
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black tracking-wider transition-all border ${
                                    active
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                          {subDays.length === 0 && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">⚠️ Select at least one delivery day.</p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Day of Month (1 - 31)</label>
                          <div className="flex items-center gap-3">
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={subMonthDay}
                              onChange={(e) => setSubMonthDay(Math.max(1, Math.min(31, parseInt(e.target.value) || 1)))}
                              className="w-20 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center font-mono font-black dark:text-white"
                            />
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Repeats every calendar month on day #{subMonthDay}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Hose & Floor Level Technical Specifications (Tanker Only) */}
                {!isEventBottles && (
                  <div className="p-4 bg-slate-50/50 dark:bg-slate-950/40 rounded-2xl border border-slate-150 dark:border-slate-850 space-y-4">
                    <h4 className="text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider">On-Site Delivery Logistics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Required Hose Length</label>
                        <select
                          value={hoseLength}
                          onChange={(e) => setHoseLength(e.target.value)}
                          className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold dark:text-white"
                        >
                          <option value="15">Standard (15 Meters)</option>
                          <option value="30">Long (30 Meters)</option>
                          <option value="50">Extra Long (50 Meters)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">Floor Level Destination</label>
                        <select
                          value={floorLevel}
                          onChange={(e) => setFloorLevel(e.target.value)}
                          className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold dark:text-white"
                        >
                          <option value="Ground">Ground Floor</option>
                          <option value="1st Floor">1st Floor</option>
                          <option value="2nd Floor">2nd Floor</option>
                          <option value="3rd+ Floor">3rd+ Floor</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Priority Mode */}
                {!isEventBottles && (
                  <div className="space-y-3 pt-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Dispatch Speed Priority</label>
                    {isHospital ? (
                      <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl flex items-center gap-3">
                        <Building2 className="text-rose-600 dark:text-rose-400 shrink-0" size={24} />
                        <div>
                          <p className="font-extrabold text-xs text-rose-850 dark:text-rose-400 uppercase tracking-wide">{t.hospitalPriority}</p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Emergency bypass confirmed based on verified medical infrastructure tier.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setIsEmergency(false)}
                          className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                            !isEmergency 
                              ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' 
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          🐢 Regular (4-12 hours)
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEmergency(true)}
                          className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                            isEmergency 
                              ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm' 
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          ⚡ Emergency (Priority)
                        </button>
                      </div>
                    )}
                    
                    {isEmergency && !isHospital && (
                      <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-2.5 text-rose-800 dark:text-rose-300 animate-fade-in text-xs font-semibold leading-relaxed">
                        <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                        <span>Emergency Order: Standard priority queue bypass applies. A surcharge of <strong>+200 ETB</strong> will be added directly to the total cost.</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 4: LOCATION & ATTACHMENTS */}
          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">Location & Media Notes</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Verify GPS coordination and append voice records or photos of sump inlets.</p>
                </div>

                {/* Location Icon Aligned Adjacent to Customer Details */}
                <div className="p-4 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-2xl flex items-center gap-4 text-left">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <MapPin size={20} className="stroke-[2.5]" />
                  </div>
                  <div className="flex-grow">
                    <p className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">Target Delivery Address Details</p>
                    <p className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                      {user?.name || "Customer"} ({user?.phoneNumber || "0911000003"})
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      Sub-City: <span className="font-bold text-slate-700 dark:text-slate-300">{subCity}</span> • Woreda: <span className="font-bold text-slate-700 dark:text-slate-300">{woreda}</span>
                    </p>
                  </div>
                </div>

                {/* Branch Selection for Institutional Users */}
                {user?.type === UserType.INSTITUTION && user.branches && user.branches.length > 0 && (
                  <div className="bg-purple-500/10 dark:bg-purple-500/5 p-4 rounded-2xl border border-purple-500/20 space-y-2 text-left animate-fade-in">
                    <label className="block text-xs font-black text-purple-700 dark:text-purple-400 uppercase tracking-wider">Select Corporate Branch Dispatch Target</label>
                    <select
                      value={selectedBranchId}
                      onChange={(e) => {
                        setSelectedBranchId(e.target.value);
                        showToast(`Target branch updated!`, "info");
                      }}
                      className="w-full p-3 px-4 rounded-xl bg-white dark:bg-slate-950 border border-purple-500/30 text-slate-900 dark:text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                    >
                      <option value="default">Default Head Office ({user.subCity || 'Addis Ababa'}, Woreda {user.woreda || '01'})</option>
                      {user.branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          🏢 {b.name} ({b.subCity}, Woreda {b.woreda})
                        </option>
                      ))}
                    </select>
                    {selectedBranch && (
                      <div className="p-3 bg-white/60 dark:bg-slate-900/60 rounded-xl border border-purple-500/10 text-[11px] text-slate-500 dark:text-slate-400 font-semibold flex flex-col gap-1">
                        <p className="text-purple-700 dark:text-purple-400 font-bold uppercase tracking-wider text-[9px]">Active Branch Details</p>
                        <p><strong>Contact Supervisor:</strong> {selectedBranch.contactPerson} ({selectedBranch.phone})</p>
                        <p><strong>Storage Capacity:</strong> {selectedBranch.capacity?.toLocaleString() || 'N/A'} Litres</p>
                        <p><strong>GPS Dispatch Coords:</strong> {selectedBranch.gps.lat.toFixed(5)}°, {selectedBranch.gps.lng.toFixed(5)}°</p>
                      </div>
                    )}
                  </div>
                )}

                {user?.type === UserType.INSTITUTION && (!user.branches || user.branches.length === 0) && (
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-left">
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-tight">Corporate Branches</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-1">
                        No branches registered yet. Setup branches in your profile to dispatch water directly to target complexes.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/profile')}
                      className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] uppercase tracking-wider px-3 py-2 rounded-xl transition-all shadow-sm cursor-pointer shrink-0"
                    >
                      Configure Branches
                    </button>
                  </div>
                )}

                {/* Interactive GPS/Map Preview */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Addis Ababa GPS Coordinate</span>
                        <button 
                            type="button" 
                            onClick={() => showToast("Click on the map below to change your coordinate", "info")}
                            className="text-[9px] bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-1 rounded font-bold uppercase tracking-wider"
                        >
                            {user?.type === UserType.INSTITUTION ? 'Choose Coordinate' : 'Change Coordinate'}
                        </button>
                    </div>
                    {isGettingLocation ? (
                      <span className="text-[10px] font-bold text-blue-500 flex items-center gap-1">
                        <Loader size={12} className="animate-spin" /> Locating...
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                        {gpsCoords ? `${gpsCoords.lat.toFixed(5)}°, ${gpsCoords.lng.toFixed(5)}°` : 'Pending GPS...'}
                      </span>
                    )}
                  </div>

                  {/* Real Map Container */}
                  <div className="relative w-full h-48 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-inner flex items-center justify-center">
                    {gpsCoords ? (
                      <MapContainer 
                        center={[gpsCoords.lat, gpsCoords.lng]} 
                        zoom={13} 
                        scrollWheelZoom={false}
                        style={{ height: '100%', width: '100%', zIndex: 0 }}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <LocationPicker position={gpsCoords} setPosition={setGpsCoords} />
                      </MapContainer>
                    ) : (
                      <div className="text-sm text-slate-500">Loading Map...</div>
                    )}

                    <div className="absolute bottom-2 left-2 text-[8px] font-bold bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-md text-slate-500 uppercase tracking-widest z-10 pointer-events-none">
                      📡 Live Dispatch Coordinate
                    </div>
                  </div>
                </div>

                {/* Media Attachments File Controls */}
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Append Multimedia Guidance (Optional)</label>
                  
                  <div className="grid grid-cols-2 gap-3">
                     {/* Photo Attachment Button */}
                     <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileChange} />
                     <button
                       type="button"
                       onClick={handlePhotoCapture}
                       className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border-2 text-xs font-black cursor-pointer ${
                         hasPhoto 
                           ? 'bg-blue-50/40 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border-blue-500/50'
                           : 'bg-slate-50/50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                       }`}
                     >
                         <div className={`p-2.5 rounded-xl ${hasPhoto ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                           <Camera size={20} />
                         </div>
                         {hasPhoto ? 'Photo Uploaded' : 'Sump Photo'}
                     </button>

                     {/* Voice Note Recording Button */}
                     <button
                       type="button"
                       onClick={handleRecordToggle}
                       className={`h-24 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all border-2 text-xs font-black cursor-pointer ${
                         hasAudio 
                           ? 'bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/50'
                           : isRecording
                             ? 'bg-rose-50 dark:bg-rose-950/20 text-rose-600 animate-pulse border-rose-500'
                             : 'bg-slate-50/50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                       }`}
                     >
                       <div className={`p-2.5 rounded-xl ${
                         hasAudio 
                           ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' 
                           : isRecording 
                             ? 'bg-rose-100 dark:bg-rose-900/30 text-rose-600'
                             : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                       }`}>
                         {isRecording ? <Square size={18} className="fill-current text-rose-600" /> : <Mic size={20} />}
                       </div>
                       {hasAudio ? 'Audio Note Attached' : isRecording ? 'Recording (10s)...' : 'Audio Directions'}
                     </button>
                  </div>

                  {photoDataUrl && (
                    <div className="relative mt-2 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-32">
                      <img src={photoDataUrl} alt="Attached visual instructions" className="w-full h-full object-cover" />
                      <button 
                        type="button" 
                        onClick={() => {
                          setPhotoDataUrl(null);
                          setHasPhoto(false);
                        }} 
                        className="absolute top-2 right-2 p-1.5 bg-black/80 text-white rounded-full hover:bg-black font-bold text-[9px] uppercase tracking-wide cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 5: ITEMISED REVIEW & CONFIRM */}
          {step === 5 && (
            <motion.div
              key="step-5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">Review & Confirm</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Verify your scheduled municipal water delivery details before finalizing.</p>
                </div>

                {user?.status === "PENDING_APPROVAL" && (
                  <div className="p-4 bg-amber-500/10 dark:bg-amber-500/5 border-2 border-amber-500/30 rounded-2xl flex items-start gap-3.5 text-left text-amber-800 dark:text-amber-300">
                    <span className="text-2xl mt-0.5">⚠️</span>
                    <div>
                      <h4 className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">Account Pending Verification</h4>
                      <p className="text-[11px] font-semibold mt-1 leading-normal">
                        Your corporate branch/institutional account is currently pending administrator verification. 
                        Booking and dispatches are locked until onboarding review is complete.
                      </p>
                    </div>
                  </div>
                )}

                {/* Clean Order Specifications Ledger (Completely silent on pricing) */}
                <div className="bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800 text-left space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60 dark:border-slate-800">
                    <span className="text-base">📋</span>
                    <h4 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider">Order Specifications Summary</h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3.5 gap-x-6 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Service Category</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">
                        {isEventBottles ? '🎪 Event Bottled Water' : '💧 Standard Municipal Water Tanker'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Requested Volume / Quantity</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">
                        {isEventBottles 
                          ? `${bottleSize} Bottles • ${packsCount} Packs` 
                          : `${Number(quantity).toLocaleString()} Litres`
                        }
                      </span>
                    </div>

                    {isEventBottles && (
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Event Type</span>
                        <span className="text-slate-900 dark:text-white font-extrabold">{eventType}</span>
                      </div>
                    )}

                    {!isEventBottles && isSubscription && (
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Delivery Schedule Plan</span>
                        <span className="text-blue-600 dark:text-blue-400 font-extrabold uppercase tracking-wide">
                          Recurring ({subFrequency === 'DAILY' ? 'Daily' : subFrequency === 'WEEKLY' ? 'Weekly' : 'Bi-Weekly'})
                        </span>
                      </div>
                    )}

                    {(!isEventBottles && !isSubscription) && (
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Delivery Schedule Plan</span>
                        <span className="text-slate-900 dark:text-white font-extrabold">
                          {deliverySchedule === 'IMMEDIATE' ? '⚡ Express Immediate Dispatch' : `📅 Scheduled: ${scheduledDate} (${scheduledTimeSlot})`}
                        </span>
                      </div>
                    )}

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Dispatch Location</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">
                        Subcity: {subCity} • Woreda: {woreda}
                      </span>
                    </div>

                    {addressDetails && (
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Specific Delivery Address</span>
                        <p className="text-slate-900 dark:text-white font-extrabold leading-relaxed">{addressDetails}</p>
                      </div>
                    )}

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">On-Site Supervisor</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">{receiverName}</span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Contact Phone Number</span>
                      <span className="text-slate-900 dark:text-white font-extrabold font-mono">{receiverPhone}</span>
                    </div>

                    {isEmergency && (
                      <div className="md:col-span-2 p-2.5 bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl flex items-center gap-2">
                        <span className="animate-pulse text-xs">🚨</span>
                        <span className="font-extrabold text-[10px] uppercase tracking-wider">Priority Emergency Order flag active</span>
                      </div>
                    )}

                    {gpsCoords && (
                      <div className="md:col-span-2 flex items-center gap-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                        <span>📍 GPS verified:</span>
                        <span>{gpsCoords.lat.toFixed(5)}°, {gpsCoords.lng.toFixed(5)}°</span>
                      </div>
                    )}

                    {driverNotes && driverNotes !== "No special instruction" && (
                      <div className="md:col-span-2 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/50 dark:border-slate-850">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold block mb-1">Logistics / Special Instructions</span>
                        <p className="text-xs text-slate-600 dark:text-slate-400 font-semibold italic">"{driverNotes}"</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* VAT Corporate Billing Information */}
                {user?.type === UserType.INSTITUTION && (
                  <div className="p-4 bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 rounded-2xl space-y-3">
                     <div className="flex items-center gap-2">
                       <Building2 className="text-purple-600 dark:text-purple-400" size={16} />
                       <h4 className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wide">Corporate TIN accounting</h4>
                     </div>
                     <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal font-semibold">
                       A compliant commercial VAT invoice will automatically accompany the dispatch verification files.
                     </p>
                     <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-purple-100 dark:border-purple-800/80 flex justify-between items-center">
                        <div>
                           <span className="text-[9px] text-slate-400 block uppercase font-bold">Verified TIN</span>
                           <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                             {user.tinNumber || 'NO REGISTERED TIN'}
                           </span>
                        </div>
                        {!user.tinNumber && (
                          <Link to="/profile" className="text-[10px] text-purple-600 dark:text-purple-400 hover:underline font-bold uppercase tracking-wider">Configure</Link>
                        )}
                     </div>
                  </div>
                )}

                {/* Active Target Dispatch Branch Display */}
                {user?.type === UserType.INSTITUTION && selectedBranch && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2 text-left">
                    <div className="flex items-center gap-2">
                      <Building2 className="text-purple-600 dark:text-purple-400" size={16} />
                      <h4 className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wide">Delivery Target Branch</h4>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold space-y-1">
                      <p className="text-slate-850 dark:text-white font-extrabold">{selectedBranch.name}</p>
                      <p>Subcity: {selectedBranch.subCity} • Woreda {selectedBranch.woreda}</p>
                      <p>Contact: {selectedBranch.contactPerson} ({selectedBranch.phone})</p>
                      <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500">Dispatch GPS: {selectedBranch.gps.lat.toFixed(5)}, {selectedBranch.gps.lng.toFixed(5)}</p>
                    </div>
                  </div>
                )}

                
                {user?.type === UserType.INSTITUTION && user?.approvalStatus === "REJECTED" && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-red-800 dark:text-red-400 uppercase">Application Rejected</h4>
                        <p className="text-[11px] text-red-700 dark:text-red-500 mt-1 mb-2">Your previous application was rejected. Please review and reapply.</p>
                        <button type="button" onClick={() => { updateUser({ approvalStatus: 'PENDING' }); showToast("Application resubmitted!", "success"); }} className="w-full bg-red-600 text-white font-bold py-2 rounded-xl text-xs">Re-Apply for Approval</button>
                      </div>
                    </div>
                  </div>
                )}
                {user?.type === UserType.INSTITUTION && user?.approvalStatus !== 'APPROVED' && user?.approvalStatus !== 'REJECTED' && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-amber-800 dark:text-amber-400 uppercase">Approval Required</h4>
                        <p className="text-[11px] text-amber-700 dark:text-amber-500 mt-1 mb-2">You must be approved by an administrator to start ordering.</p>
                        <button type="button" onClick={() => { showToast("Application for approval submitted to Admin!", "success"); updateUser({ approvalStatus: 'PENDING' }); }} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 rounded-xl text-xs transition-colors">Apply for Approval</button>
                      </div>
                    </div>
                  </div>
                )}

                {isDepositUnpaid && !isPendingApproval && (
                  <div className="p-4 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-black text-xs text-rose-800 dark:text-rose-400 uppercase tracking-wide">Spam Prevention Guarantee</h4>
                        <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-1.5 leading-relaxed font-semibold">
                          To authorize prompt logistics dispatch on your very first order, CBE requires a fully refundable deposit of 200 ETB. This is deducted directly from your driver's cash payment.
                        </p>
                      </div>
                    </div>
                    <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 text-slate-300">
                      <p className="text-xs font-bold text-white mb-2">Authorize transfer channels:</p>
                      <ul className="list-disc pl-4 text-[11px] space-y-1 mb-4 font-mono">
                        <li>Telebirr wallet: 0911234567</li>
                        <li>CBE Birr transfer: 1000123456789</li>
                      </ul>
                      
                      {!screenshotUrl ? (
                         <>
                           <input 
                              type="file" 
                              accept="image/*"
                              onChange={(e) => {
                                if (e.target.files?.[0]) {
                                  setScreenshotUrl(URL.createObjectURL(e.target.files[0]));
                                }
                              }}
                              className="text-[10px] w-full mb-3"
                            />
                            <button
                              type="button"
                              disabled
                              className="w-full bg-slate-800 text-slate-500 font-bold py-3 rounded-xl text-xs transition-colors cursor-not-allowed"
                            >
                              PLEASE UPLOAD SCREENSHOT FIRST
                            </button>
                         </>
                      ) : (
                         <button
                           type="button"
                           onClick={() => setHasConfirmedTransfer(true)}
                           className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 rounded-xl text-xs transition-colors"
                         >
                           I HAVE TRANSFERRED 200 ETB
                         </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {/* Navigation Action Buttons */}
        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={handlePrevStep}
              className="px-5 py-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold text-sm active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft size={16} /> Back
            </button>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNextStep}
              className="flex-grow font-bold py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/10 active:scale-95 transition-all text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Next Step <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={isSubmitting || isDepositUnpaid || isPendingApproval || isSuccess || user?.status === "PENDING_APPROVAL" || user?.approvalStatus === "REJECTED"}
              className={`flex-grow font-bold py-4 rounded-xl shadow-lg transition-all text-sm flex items-center justify-center gap-2 cursor-pointer ${
                isSuccess 
                  ? 'bg-emerald-500 text-white shadow-emerald-500/30' 
                  : user?.status === "PENDING_APPROVAL"
                  ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shadow-none cursor-not-allowed border border-slate-200 dark:border-slate-700'
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/30 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
              }`}
            >
              {user?.status === "PENDING_APPROVAL" ? (
                <>🔒 Account Locked - Pending Admin Approval</>
              ) : isSuccess ? (
                 <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1.5">
                    <Check size={18} className="stroke-[3]" /> Dispatching Tankers!
                 </motion.div>
              ) : isSubmitting ? (
                 <>
                    <Loader className="animate-spin" size={18} /> Processing Invoice...
                 </>
              ) : (
                 <>🚀 {t.submitOrder}</>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Blackout Modal */}
      {showBlackoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
           <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-2xl border border-rose-500 max-w-sm text-center">
             <div className="w-14 h-14 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
               <AlertOctagon size={28} className="text-rose-600" />
             </div>
             <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Severe Blackout Area</h3>
             <p className="text-slate-500 dark:text-slate-400 mb-6 text-xs font-semibold leading-relaxed">
               Due to severe well drought or municipal pipe cleaning in {subCity}, standard tankers can't reload. Surcharges of +300 ETB for cross-city dispatch may apply.
             </p>
             <div className="space-y-2">
               <button 
                 type="button"
                 onClick={() => setShowBlackoutModal(false)}
                 className="w-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-white font-bold py-3 rounded-xl text-xs cursor-pointer"
               >
                 Go Back
               </button>
               <button 
                 type="button"
                 onClick={() => {
                   setShowBlackoutModal(false);
                   setIsSubmitting(true);
                   setTimeout(() => {
                        const newOrder = {
                            id: Date.now().toString(),
                            type: OrderType.WATER,
                            status: OrderStatus.PENDING,
                            createdAt: Date.now(),
                            isEmergency: true,
                            synced: isOnline,
                            details: { },
                            verificationCode: "9999"
                        };
                        addOrder(newOrder);
                        setIsSubmitting(false);
                        navigate('/');
                   }, 1000);
                 }}
                 className="w-full bg-rose-600 text-white font-bold py-3 rounded-xl text-xs cursor-pointer"
               >
                 Bypass Alert & Surcharge (+300 ETB)
               </button>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default CreateWaterOrder;
