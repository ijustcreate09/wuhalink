import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS, WASTE_MATERIALS, SUB_CITIES, WOREDAS, getMockPhoto } from '../constants';
import { OrderType, OrderStatus, UserType } from '../types';
import { 
  Truck, 
  Info, 
  Users, 
  Mic, 
  Square, 
  Check, 
  Loader, 
  Camera, 
  AlertOctagon, 
  Building2, 
  Recycle, 
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Calendar,
  Sparkles,
  Award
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

const CreateWasteOrder: React.FC = () => {
  const { user, language, addOrder, isOnline, showToast, orders, updateUser } = useApp();
  const t = TRANSLATIONS[language];
  const navigate = useNavigate();
  const location = useLocation();
  const preselect = location.state?.preselect;

  const userOrders = useMemo(() => orders.filter(o => o.creatorId === user?.id), [orders, user?.id]);
  const isFirstOrder = userOrders.length === 0;
  const hasPaidDeposit = (user?.antiSpamDeposit || 0) >= 200;
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [hasConfirmedTransfer, setHasConfirmedTransfer] = useState(false);
  const isPendingApproval = user?.type === UserType.INSTITUTION && user?.approvalStatus !== "APPROVED";
  const isDepositUnpaid = isFirstOrder && user?.type !== UserType.INSTITUTION && (!hasConfirmedTransfer || !screenshotUrl);

  const [wasteCategory, setWasteCategory] = useState<'SOLID' | 'LIQUID'>(preselect === 'liquid' ? 'LIQUID' : 'SOLID');
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(preselect === 'liquid' ? ['Liquid Waste'] : []);
  const [weight, setWeight] = useState<string>('');
  const [showGlassTooltip, setShowGlassTooltip] = useState(false);
  
  // Wizard steps
  const [step, setStep] = useState(1);

  const handleCategoryChange = (cat: 'SOLID' | 'LIQUID') => {
    setWasteCategory(cat);
    if (cat === 'LIQUID') {
      setSelectedMaterials(['Liquid Waste']);
    } else {
      setSelectedMaterials([]);
    }
  };
  
  // Location States
  const [selectedBranchId, setSelectedBranchId] = useState<string>('default');

  const selectedBranch = useMemo(() => {
    if (selectedBranchId === 'default' || !user?.branches) return null;
    return user.branches.find(b => b.id === selectedBranchId) || null;
  }, [selectedBranchId, user?.branches]);

  const subCity = selectedBranch ? selectedBranch.subCity : (user?.subCity || SUB_CITIES[0]);
  const woreda = selectedBranch ? selectedBranch.woreda : (user?.woreda || WOREDAS[0]);

  const [scheduledDate, setScheduledDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [isSubscription, setIsSubscription] = useState(false);
  const [subFrequency, setSubFrequency] = useState<'WEEKLY' | 'MONTHLY'>('WEEKLY');
  const [subDays, setSubDays] = useState<string[]>([]);
  const [subMonthDay, setSubMonthDay] = useState<number>(1);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (selectedBranch) {
      setGpsCoords(selectedBranch.gps);
    } else {
      setGpsCoords(null);
    }
  }, [selectedBranch]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);

  // Media States
  const [isRecording, setIsRecording] = useState(false);
  const [hasAudio, setHasAudio] = useState(false);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
                showToast("Photo processed successfully! 10 Woreda Points added!", "success");
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    }
  };

  const weightNum = parseFloat(weight) || 0;

  const toggleMaterial = (mat: string) => {
    setSelectedMaterials(prev => {
      const active = prev.includes(mat);
      let updated = active ? prev.filter(m => m !== mat) : [...prev, mat];
      if (mat === 'Glass' && !active) {
        setShowGlassTooltip(true);
      } else if (mat === 'Glass' && active) {
        setShowGlassTooltip(false);
      }
      return updated;
    });
  };
  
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

  const isStepValid = (stepNum: number) => {
    if (stepNum === 1) return true;
    if (stepNum === 2) {
      if (wasteCategory === 'SOLID') {
        return selectedMaterials.length > 0 && !!weight;
      }
      return true;
    }
    if (stepNum === 3) {
      if (isSubscription) {
        if (subFrequency === 'WEEKLY') {
          return subDays.length > 0;
        }
      }
      return !!scheduledDate;
    }
    return true;
  };

  const handleNextStep = () => {
    if (isStepValid(step)) {
      setStep(prev => Math.min(5, prev + 1));
      if (navigator.vibrate) navigator.vibrate(25);
    } else {
      showToast("Please provide the required materials and weights to continue.", "error");
    }
  };

  const handlePrevStep = () => {
    setStep(prev => Math.max(1, prev - 1));
    if (navigator.vibrate) navigator.vibrate(25);
  };

  const getPricing = () => {
    if (wasteCategory === 'LIQUID') {
      const baseCost = 850; // liquid pump truck baseline
      const emergencyFee = isEmergency ? 250 : 0;
      const total = baseCost + emergencyFee;
      return {
        baseCost,
        addonsCost: emergencyFee,
        total,
        isFirstOrder,
        firstOrderDeposit: isFirstOrder ? 200 : 0
      };
    } else {
      // Solid base pricing: bags count * 60 ETB
      const qtyBags = parseInt(weight) || 1;
      const baseCost = qtyBags * 60;
      const emergencyFee = isEmergency ? 150 : 0;
      const total = baseCost + emergencyFee;
      return {
        baseCost,
        addonsCost: emergencyFee,
        total,
        isFirstOrder,
        firstOrderDeposit: isFirstOrder ? 200 : 0
      };
    }
  };

  const pricing = getPricing();

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSubmitting(true);
    if (navigator.vibrate) navigator.vibrate(50);
    
    setTimeout(() => {
        const newOrder = {
          id: Date.now().toString(),
          type: OrderType.WASTE,
          status: OrderStatus.PENDING,
          createdAt: Date.now(),
          synced: isOnline,
          isEmergency,
          isFirstOrder,
          depositCharged: isFirstOrder ? 200 : undefined,
          isSubscription,
          subscriptionFrequency: isSubscription ? subFrequency : undefined,
          subscriptionDays: isSubscription && subFrequency === 'WEEKLY' ? subDays : undefined,
          subscriptionMonthDay: isSubscription && subFrequency === 'MONTHLY' ? subMonthDay : undefined,
          details: {
            wasteCategory,
            materials: selectedMaterials,
            weight: weightNum,
            hasPhoto: hasPhoto,
            photoUrl: photoDataUrl || (hasPhoto ? getMockPhoto('WASTE', selectedMaterials) : undefined),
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
    <div className="max-w-xl mx-auto pb-20 animate-fade-in" id="create-waste-order-page">
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-green-600 dark:bg-green-500/10 flex items-center justify-center text-white dark:text-green-400 shadow-lg shadow-green-500/15">
           <Recycle size={24} className="stroke-[2.5]" />
        </div>
        <div>
          <h2 className="text-2xl font-black font-display text-slate-900 dark:text-white tracking-tight">
            {t.orderWaste}
          </h2>
          <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Reliable Eco Sanitation</p>
        </div>
      </div>

      {/* Progress Wizard Bar */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs font-extrabold text-green-600 dark:text-green-400 uppercase tracking-wider">Step {step} of 5</span>
          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
            {step === 1 && "Select Category"}
            {step === 2 && "Configure Details"}
            {step === 3 && "Logistics & Timing"}
            {step === 4 && "Map & Attachments"}
            {step === 5 && "Review & Confirm"}
          </span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden flex gap-1">
          {[1, 2, 3, 4, 5].map((s) => (
            <div 
              key={s} 
              className={`h-full flex-1 transition-all duration-300 rounded-full ${
                step >= s 
                  ? 'bg-green-600 dark:bg-green-500' 
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main Wizard Form Body */}
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: CHOOSE CATEGORY */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-4">
                <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-2">Select Waste Collection category</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Option 1: Solid Waste */}
                  <button
                    type="button"
                    onClick={() => {
                      handleCategoryChange('SOLID');
                      handleNextStep();
                    }}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all text-center group cursor-pointer ${
                      wasteCategory === 'SOLID' 
                        ? 'border-green-500 bg-green-50/40 dark:bg-green-950/20 text-green-900 dark:text-green-300 shadow-md' 
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400 mb-4 group-hover:scale-110 transition-transform">
                      <Recycle size={30} />
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">♻️ Solid Recyclables</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold max-w-[200px] leading-normal">
                      Recyclable solid materials like paper, plastic bottles, glass, and metal scraps.
                    </p>
                  </button>

                  {/* Option 2: Liquid Waste */}
                  <button
                    type="button"
                    onClick={() => {
                      handleCategoryChange('LIQUID');
                      handleNextStep();
                    }}
                    className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 transition-all text-center group cursor-pointer ${
                      wasteCategory === 'LIQUID' 
                        ? 'border-green-500 bg-green-50/40 dark:bg-green-950/20 text-green-900 dark:text-green-300 shadow-md' 
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-4 group-hover:scale-110 transition-transform">
                      <Truck size={30} />
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">💩 Liquid Sludge</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold max-w-[200px] leading-normal">
                      Septic tank extraction, greywater suction, and vacuum sludge removal logistics.
                    </p>
                  </button>
                </div>
              </div>

              {/* Reward/Ecological Motivation Banner */}
              {user?.type === UserType.STANDARD && (
                <div className="p-4 bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-950/10 dark:to-green-950/10 border border-emerald-100 dark:border-emerald-950/30 rounded-2xl flex items-start gap-3.5 text-emerald-900 dark:text-emerald-300 shadow-sm">
                  <span className="text-xl">🏆</span>
                  <div>
                     <h4 className="font-extrabold text-xs uppercase tracking-wider text-emerald-850 dark:text-emerald-400">Earn Green Woreda Credits</h4>
                     <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold mt-1">
                        Every order with verified segregated recycling materials earns you and your sub-city <strong>Woreda Leaderboard points</strong> to encourage municipal eco cleanliness!
                     </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 2: CONFIGURE DETAILS */}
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
                    {wasteCategory === 'SOLID' ? "Sort Recyclable Materials" : "Liquid Sludge specifications"}
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">
                    {wasteCategory === 'SOLID' 
                      ? "Select all materials and estimate bag counts for collection." 
                      : "Review logistics outline for municipal suction vacuum trucks."}
                  </p>
                </div>

                {wasteCategory === 'SOLID' ? (
                  <div className="space-y-5 animate-fade-in">
                    {/* Material selection tag chips */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{t.materials}</label>
                      <div className="flex flex-wrap gap-2">
                        {WASTE_MATERIALS.map(mat => {
                          const isSelected = selectedMaterials.includes(mat);
                          return (
                            <button
                              key={mat}
                              type="button"
                              onClick={() => toggleMaterial(mat)}
                              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border-2 cursor-pointer ${
                                isSelected
                                  ? 'border-green-500 bg-green-50/40 dark:bg-green-950/20 text-green-700 dark:text-green-300 font-black'
                                  : 'border-slate-100 dark:border-slate-800 hover:border-slate-200 bg-slate-50/50 dark:bg-slate-950/40 text-slate-500'
                              }`}
                            >
                              {isSelected ? "✅ " : ""}{mat}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {showGlassTooltip && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2 text-amber-800 dark:text-amber-300 text-xs font-semibold animate-fade-in">
                         <Info size={14} className="mt-0.5 shrink-0" />
                         <span>Safety Notice: Glass bottles must be kept in sturdy boxes, separate from standard plastic bags to prevent injury.</span>
                      </div>
                    )}

                    {/* Weight/Bag count Input */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Estimate Volume (Standard Trash Bags)</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          value={weight}
                          onChange={(e) => setWeight(e.target.value)}
                          placeholder="e.g. 5 bags"
                          className="w-32 p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl font-mono font-black text-base focus:outline-none focus:ring-1 focus:ring-green-500 dark:text-white"
                          required
                        />
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Approx. 60 ETB per bag flat collection rate.</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50/40 dark:bg-amber-950/10 rounded-2xl border border-amber-100 dark:border-amber-900/30 space-y-3 animate-fade-in">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <Info size={16} />
                      <span className="text-xs font-black uppercase tracking-wider">Vacuum Extraction Guideline</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                      Standard suction collection operates on a flat tariff of <strong>850 ETB</strong> per extraction up to 4000L. Ensure the pathway is accessible for municipal trucks.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STEP 3: SCHEDULING & TIMING */}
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
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">Pick-up Logistics & Timing</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Design automated subscription routines or choose emergency express dispatch.</p>
                </div>

                {/* Subscriptions */}
                <div className="space-y-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Pick-up Recurrence Schedule</label>
                  <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsSubscription(false)}
                      className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                        !isSubscription 
                          ? 'bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      📅 One-Time
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSubscription(true)}
                      className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                        isSubscription 
                          ? 'bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      🔄 Subscription
                    </button>
                  </div>

                  {!isSubscription ? (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Scheduled Pick-up Date</label>
                      <input 
                        type="date"
                        min={new Date().toISOString().split('T')[0]}
                        value={scheduledDate}
                        onChange={(e) => setScheduledDate(e.target.value)}
                        className="w-full p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl focus:ring-1 focus:ring-green-500 focus:outline-none dark:text-white text-sm font-semibold"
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
                                ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800/60 font-black'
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
                                ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800/60 font-black'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                            }`}
                          >
                            Every Month
                          </button>
                        </div>
                      </div>

                      {subFrequency === 'WEEKLY' ? (
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Scheduled Pick-up Days</label>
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
                                      ? 'bg-green-600 border-green-600 text-white shadow-sm'
                                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                          {subDays.length === 0 && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">⚠️ Select at least one pickup day.</p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">Preferred Day of the Month (1 - 31)</label>
                          <div className="flex items-center gap-3">
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={subMonthDay}
                              onChange={(e) => setSubMonthDay(Math.max(1, Math.min(31, parseInt(e.target.value) || 1)))}
                              className="w-20 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-center font-mono font-black dark:text-white"
                            />
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Repeats calendar month day #{subMonthDay}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Priority dispatch speed option */}
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Dispatch Speed Priority</label>
                  <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200/40 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setIsEmergency(false)}
                      className={`py-3 text-xs font-black uppercase rounded-xl transition-all cursor-pointer ${
                        !isEmergency 
                          ? 'bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 shadow-sm' 
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      🐢 Standard (24-48 hours)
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
                      ⚡ Express Emergency
                    </button>
                  </div>
                  
                  {isEmergency && (
                    <div className="p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-start gap-2.5 text-rose-800 dark:text-rose-300 animate-fade-in text-xs font-semibold leading-relaxed">
                      <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <span>Express priority queue bypass requested: Surcharge of <strong>+200 ETB</strong> is applied to standard tariffs.</span>
                    </div>
                  )}
                </div>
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
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tight mb-1">Pick-up Location & Notes</h3>
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Verify GPS coordination coordinates and record audio instructions for landfill truckers.</p>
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
                        No branches registered yet. Setup branches in your profile to dispatch waste collections directly to target complexes.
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
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Pick-up GPS Coordinate</span>
                        <button 
                            type="button" 
                            onClick={() => showToast("Click on the map below to change your coordinate", "info")}
                            className="text-[9px] bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 px-2 py-1 rounded font-bold uppercase tracking-wider"
                        >
                            {user?.type === UserType.INSTITUTION ? 'Choose Coordinate' : 'Change Coordinate'}
                        </button>
                    </div>
                    {isGettingLocation ? (
                      <span className="text-[10px] font-bold text-green-500 flex items-center gap-1">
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
                         {hasPhoto ? 'Photo Uploaded' : 'Scrap Photo'}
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

          {/* STEP 5: REVIEW & CONFIRM */}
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
                  <p className="text-xs text-slate-400 dark:text-slate-500 font-semibold">Verify your sanitation collection details before finalizing.</p>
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
                        {wasteCategory === 'SOLID' ? '♻️ Solid Waste/Recyclable Material' : '🛢️ Liquid Sludge Extraction'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Estimated Volume</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">
                        {wasteCategory === 'SOLID' 
                          ? `${weight || '0'} standard collection bags` 
                          : 'Flat municipal vacuum capacity'
                        }
                      </span>
                    </div>

                    {wasteCategory === 'SOLID' && selectedMaterials.length > 0 && (
                      <div className="md:col-span-2">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-1">Sorted Materials For Collection</span>
                        <div className="flex flex-wrap gap-1">
                          {selectedMaterials.map((mat) => (
                            <span key={mat} className="px-2 py-0.5 bg-green-500/10 text-green-600 rounded text-[10px] font-black uppercase">
                              {mat}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {isSubscription ? (
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Recurrence Schedule</span>
                        <span className="text-green-600 dark:text-green-400 font-extrabold uppercase tracking-wide">
                          Recurring ({subFrequency === 'WEEKLY' ? 'Weekly' : 'Monthly'})
                        </span>
                      </div>
                    ) : (
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Pick-up Schedule Date</span>
                        <span className="text-slate-900 dark:text-white font-extrabold">
                          {scheduledDate}
                        </span>
                      </div>
                    )}

                    <div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider block mb-0.5">Collection Location</span>
                      <span className="text-slate-900 dark:text-white font-extrabold">
                        Subcity: {subCity} • Woreda: {woreda}
                      </span>
                    </div>

                    {isEmergency && (
                      <div className="md:col-span-2 p-2.5 bg-red-500/10 border border-red-500/20 text-red-600 rounded-xl flex items-center gap-2">
                        <span className="animate-pulse text-xs">🚨</span>
                        <span className="font-extrabold text-[10px] uppercase tracking-wider">Priority Urgent Collection Flag Active</span>
                      </div>
                    )}

                    {gpsCoords && (
                      <div className="md:col-span-2 flex items-center gap-1.5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
                        <span>📍 GPS verified:</span>
                        <span>{gpsCoords.lat.toFixed(5)}°, {gpsCoords.lng.toFixed(5)}°</span>
                      </div>
                    )}

                    {(hasAudio || hasPhoto) && (
                      <div className="md:col-span-2 space-y-1.5 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/50 dark:border-slate-850">
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold block">Attachments</span>
                        <div className="flex gap-4 text-[10px] text-slate-500 font-semibold uppercase">
                          {hasPhoto && <span>📸 Photo instruction added</span>}
                          {hasAudio && <span>🎙️ Audio dispatch note recorded</span>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* VAT Institutional Billing */}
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
                      <h4 className="font-black text-xs text-slate-900 dark:text-white uppercase tracking-wide">Collection Target Branch</h4>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold space-y-1">
                      <p className="text-slate-850 dark:text-white font-extrabold">{selectedBranch.name}</p>
                      <p>Subcity: {selectedBranch.subCity} • Woreda {selectedBranch.woreda}</p>
                      <p>Contact: {selectedBranch.contactPerson} ({selectedBranch.phone})</p>
                      <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500">Dispatch GPS: {selectedBranch.gps.lat.toFixed(5)}, {selectedBranch.gps.lng.toFixed(5)}</p>
                    </div>
                  </div>
                )}

                {/* Refundable CBE Deposit Block */}
                {isDepositUnpaid && (
                  <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 rounded-2xl space-y-3 shadow-inner">
                    <div className="flex items-start gap-2.5">
                      <AlertOctagon size={20} className="text-rose-600 shrink-0 mt-0.5" />
                      <div className="space-y-1.5">
                         <h4 className="font-black text-xs text-rose-800 dark:text-rose-400 uppercase tracking-wider">Spam Prevention Guarantee</h4>
                         <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-semibold">
                           To authorize prompt logistics dispatch on your very first order, CBE requires a fully refundable deposit of <strong>200 ETB</strong>. This is deducted directly from your driver's cash payment.
                         </p>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-rose-100 dark:border-rose-900/30 text-xs font-semibold">
                       <p className="text-slate-700 dark:text-slate-300 font-bold mb-1.5">Authorize transfer channels:</p>
                       <ul className="space-y-1 text-slate-500 dark:text-slate-400 font-mono text-[10px]">
                          <li>• Telebirr wallet: <strong>0911234567</strong></li>
                          <li>• CBE Birr transfer: <strong>1000123456789</strong></li>
                       </ul>
                       <button
                         type="button"
                         onClick={() => {
                             // @ts-ignore
                             updateUser({ antiSpamDeposit: 200 });
                             showToast("Refubdable CBE payment authorized!", 'success');
                         }}
                         className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-2.5 rounded-lg text-[10px] uppercase tracking-wider mt-3 transition-colors cursor-pointer"
                       >
                         I Have Transferred 200 ETB
                       </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {/* Navigation buttons */}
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
              className="flex-grow font-bold py-4 rounded-xl bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-500/10 active:scale-95 transition-all text-sm flex items-center justify-center gap-1.5 cursor-pointer"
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
                  : 'bg-green-600 hover:bg-green-700 text-white shadow-green-500/30 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
              }`}
            >
              {user?.status === "PENDING_APPROVAL" ? (
                <>🔒 Account Locked - Pending Admin Approval</>
              ) : isSuccess ? (
                 <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1.5">
                    <Check size={18} className="stroke-[3]" /> Dispatching Pick-ups!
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
    </div>
  );
};

export default CreateWasteOrder;
