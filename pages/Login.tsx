import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../constants';
import { UserType } from '../types';
import { Phone, Lock, User, Building2, Truck, Shield, Droplet, MapPin, Map } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PremiumBackground } from '../components/PremiumBackground';

const SUBCITIES = [
  "Addis Ketema", "Akaky Kaliti", "Arada", "Bole", "Gullele", 
  "Kirkos", "Kolfe Keranio", "Lideta", "Nifas Silk-Lafto", "Yeka", "Lemi Kura"
];

const WOREDAS = Array.from({ length: 15 }, (_, i) => String(i + 1).padStart(2, '0'));

const Login: React.FC = () => {
  const { login, loginAsGuest, language } = useApp();
  const t = TRANSLATIONS[language];
  
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState<UserType>(UserType.STANDARD);
  const [aliasName, setAliasName] = useState('');
  const [subCity, setSubCity] = useState('');
  const [woreda, setWoreda] = useState('');
  const [tinNumber, setTinNumber] = useState('');
  const [carNumber, setCarNumber] = useState('');
  const [capacity, setCapacity] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [rawErrorCode, setRawErrorCode] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Require Location/GPS
    const requireLocation = (): Promise<GeolocationCoordinates> => {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Geolocation is not supported by your browser."));
        } else {
          navigator.geolocation.getCurrentPosition(
            (position) => resolve(position.coords),
            (error) => {
              if (error.code === error.PERMISSION_DENIED) {
                reject(new Error("Please enable GPS/Location services to continue."));
              } else {
                reject(new Error("Unable to retrieve your location. Please turn on GPS."));
              }
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
        }
      });
    };

    try {
      await requireLocation();
    } catch (err: any) {
      console.warn("GPS Warning:", err.message);
    }
    
    const extraData: any = {};
    if (userType === UserType.INSTITUTION) {
       extraData.tinNumber = tinNumber;
       extraData.companyName = aliasName;
    } else if (userType === UserType.DRIVER) {
       extraData.carNumber = carNumber;
       if (capacity) extraData.capacity = Number(capacity);
       extraData.nationalId = nationalId;
       extraData.initialDeposit = initialDeposit ? Number(initialDeposit) : 0;
    }
    
    const result = await login(
       phone, password, userType, 
       aliasName, subCity, woreda, 
       isSignup, extraData
    );
    
    if (!result.success && result.error) {
      setRawErrorCode(result.error);
      if (result.error === 'errorUserNotFound') {
         setIsSignup(true);
         setError("Account not found. Please sign up to continue.");
      } else {
         const errorMessage = t[result.error as keyof typeof t] || result.error || t.loginError;
         setError(errorMessage);
      }
    } else {
      setRawErrorCode('');
      window.location.hash = '/';
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-center items-center px-6 py-12 relative overflow-hidden transition-colors duration-300">
      {/* Premium Glassmorphic Background */}
      <PremiumBackground />

      {/* Decorative ambient glowing gradient blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-br from-blue-400/20 to-indigo-500/20 blur-[80px] dark:from-blue-600/10 dark:to-indigo-500/10 pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-gradient-to-tr from-teal-400/15 to-blue-500/15 blur-[80px] dark:from-teal-600/5 dark:to-blue-500/5 pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md z-10"
      >
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 shadow-lg shadow-blue-500/25 mb-4"
          >
            <Droplet className="text-white w-8 h-8 animate-pulse" />
          </motion.div>
          
          <h1 className="text-4xl font-black font-display tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 mb-2">
            WuhaLink
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">{t.welcome}</p>
          
          <div className="mt-6 flex justify-center">
            <div className="flex bg-slate-100/80 dark:bg-slate-900 rounded-full p-1 w-full relative">
              <button
                type="button"
                onClick={() => {
                  setIsSignup(false);
                  setError('');
                }}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition-colors z-10 ${!isSignup ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                {!isSignup && (
                  <motion.div
                    layoutId="authModePill"
                    className="absolute inset-y-1 left-1 w-[calc(50%-4px)] bg-white dark:bg-slate-800 shadow-sm rounded-full -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSignup(true);
                  setError('');
                }}
                className={`flex-1 py-2.5 rounded-full text-sm font-bold transition-colors z-10 ${isSignup ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              >
                {isSignup && (
                  <motion.div
                    layoutId="authModePill"
                    className="absolute inset-y-1 right-1 w-[calc(50%-4px)] bg-white dark:bg-slate-800 shadow-sm rounded-full -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                Sign Up
              </button>
            </div>
          </div>
        </div>

        {/* Login Box */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/50 dark:border-slate-800/60 shadow-[0_20px_50px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.35)] rounded-3xl p-8 relative overflow-hidden transition-all duration-300">
          
          {isSignup && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl p-4 text-white shadow-lg flex items-center justify-between mb-6"
            >
              <div className="flex items-center gap-3">
                <div className="relative">
                  <svg className="w-10 h-10 transform -rotate-90">
                    <circle cx="20" cy="20" r="16" stroke="rgba(255,255,255,0.2)" strokeWidth="4" fill="none" />
                    <circle cx="20" cy="20" r="16" stroke="white" strokeWidth="4" fill="none" 
                      strokeDasharray="100" 
                      strokeDashoffset={100 - (
                        (phone ? 20 : 0) + 
                        (password ? 20 : 0) + 
                        (aliasName ? 20 : 0) + 
                        (userType === UserType.DRIVER ? (carNumber ? 20 : 0) + (capacity ? 20 : 0) : (subCity ? 20 : 0) + (woreda ? 20 : 0))
                      )} 
                      className="transition-all duration-1000" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">
                    {
                      (phone ? 20 : 0) + 
                      (password ? 20 : 0) + 
                      (aliasName ? 20 : 0) + 
                      (userType === UserType.DRIVER ? (carNumber ? 20 : 0) + (capacity ? 20 : 0) : (subCity ? 20 : 0) + (woreda ? 20 : 0))
                    }%
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-sm">Account Setup</h4>
                  <p className="text-xs text-blue-100 font-medium">Complete your profile to order.</p>
                </div>
              </div>
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            
            {/* User Type Switcher with Framer Motion Sliding Pill */}
            {isSignup && (
              <div className="space-y-2 mb-4">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">
                  Account Type
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/80 dark:bg-slate-950/60 rounded-xl relative">
                  {[
                    { type: UserType.STANDARD, label: 'Household', icon: User },
                    { type: UserType.INSTITUTION, label: 'Institution', icon: Building2 },
                    { type: UserType.DRIVER, label: 'Driver', icon: Truck },
                  ].map((item) => {
                    const isSelected = userType === item.type;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setUserType(item.type)}
                        className={`relative flex flex-col items-center justify-center gap-1.5 py-3 rounded-lg text-xs font-bold transition-colors cursor-pointer select-none z-10 ${
                          isSelected 
                            ? 'text-blue-600 dark:text-blue-400' 
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        {isSelected && (
                          <motion.div 
                            layoutId="userTypePill"
                            className="absolute inset-0 bg-white dark:bg-slate-800 shadow-[0_2px_8px_rgba(0,0,0,0.05)] dark:shadow-[0_2px_8px_rgba(0,0,0,0.2)] rounded-lg -z-10"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Input fields */}
            <div className="space-y-4">
              <div className="relative group">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t.phone}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium"
                  required
                />
              </div>
               
              <div className="relative group">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.password}
                  className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium"
                  required
                />
              </div>

              {isSignup && (
                 <>
                   {userType === UserType.INSTITUTION ? (
                      <div className="relative group">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input type="text" value={aliasName} onChange={(e) => setAliasName(e.target.value)} placeholder="Company Name" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                      </div>
                   ) : (
                      <div className="relative group">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                        <input type="text" value={aliasName} onChange={(e) => setAliasName(e.target.value)} placeholder="Full Name" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                      </div>
                   )}
                   
                   {(userType === UserType.STANDARD || userType === UserType.INSTITUTION) && (
                      <div className="flex gap-4">
                        <div className="relative group flex-1">
                          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors z-10 pointer-events-none" size={18} />
                          <select 
                            value={subCity} 
                            onChange={(e) => setSubCity(e.target.value)} 
                            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium appearance-none" 
                            required={isSignup}
                          >
                            <option value="" disabled>Sub-City</option>
                            {SUBCITIES.map(sc => (
                              <option key={sc} value={sc}>{sc}</option>
                            ))}
                          </select>
                        </div>
                        <div className="relative group flex-1">
                          <Map className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors z-10 pointer-events-none" size={18} />
                          <select 
                            value={woreda} 
                            onChange={(e) => setWoreda(e.target.value)} 
                            className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium appearance-none" 
                            required={isSignup}
                          >
                            <option value="" disabled>Woreda</option>
                            {WOREDAS.map(w => (
                              <option key={w} value={w}>{w}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                   )}
                   
                   {userType === UserType.INSTITUTION && (
                      <div className="relative group">
                         <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                         <input type="text" value={tinNumber} onChange={(e) => setTinNumber(e.target.value)} placeholder="TIN Number (Optional)" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" />
                      </div>
                   )}
                   
                                       {userType === UserType.DRIVER && (
                      <div className="space-y-4">
                        <div className="flex gap-4">
                          <div className="relative group flex-1">
                            <Truck className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input type="text" value={carNumber} onChange={(e) => setCarNumber(e.target.value)} placeholder="Plate Number" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                          </div>
                          <div className="relative group flex-1">
                            <Droplet className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} placeholder="Capacity (L)" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <div className="relative group flex-1">
                            <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input type="text" value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="National ID #" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                          </div>
                          <div className="relative group flex-1">
                            <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 group-focus-within:text-blue-500 transition-colors" size={18} />
                            <input type="number" value={initialDeposit} onChange={(e) => setInitialDeposit(e.target.value)} placeholder="Deposit (Birr)" className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:outline-none dark:text-white transition-all font-medium" required={isSignup} />
                          </div>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal italic">
                          Drivers must deposit cash upfront to receive jobs. If no deposit is added, the wallet starts at zero and requires admin activation.
                        </p>
                      </div>
                    )}
                  </>
               )}
            </div>

            {/* Error Message */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 text-xs font-semibold border border-rose-100 dark:border-rose-900/30 space-y-2 text-left w-full shadow-inner"
                >
                  <p className="text-center font-bold text-rose-600 dark:text-rose-400">{error}</p>
                  
                  {rawErrorCode && (
                    <div className="pt-2 border-t border-rose-200/50 dark:border-rose-900/20 flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => setShowDetails(!showDetails)}
                        className="text-[10px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 underline cursor-pointer select-none"
                      >
                        {showDetails ? "Hide Error Details" : "Show Error Details (Developer Only)"}
                      </button>
                      
                      {showDetails && (
                        <motion.div 
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="w-full mt-2 p-3 bg-slate-900 text-slate-300 rounded-xl font-mono text-[10px] space-y-1 text-left overflow-x-auto border border-slate-805"
                        >
                          <div><span className="text-amber-400 font-bold">Error Key:</span> {rawErrorCode}</div>
                          <div><span className="text-amber-400 font-bold">Timestamp:</span> {new Date().toISOString()}</div>
                          <div><span className="text-amber-400 font-bold">Trace:</span> Login.tsx:handleLogin @ line 75</div>
                          <div><span className="text-amber-400 font-bold">Location API:</span> Geolocation active</div>
                          <div><span className="text-amber-400 font-bold">Network Status:</span> {navigator.onLine ? "ONLINE" : "OFFLINE"}</div>
                        </motion.div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-500/20 hover:shadow-blue-500/35 transition-all disabled:opacity-75 flex justify-center items-center gap-2 cursor-pointer select-none"
            >
              {isLoading ? (
                 <div className="animate-spin rounded-full h-5 w-5 border-2 border-white/30 border-t-white" />
              ) : (
                isSignup ? "Sign Up" : t.login
              )}
            </motion.button>

            {/* Guest Entry */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-100 dark:border-slate-800/80"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest font-black">
                <span className="px-3 bg-white dark:bg-slate-900 text-slate-400 dark:text-slate-500">Or</span>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => {
                loginAsGuest();
                window.location.hash = '/';
              }}
              className="w-full bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 font-bold py-4 rounded-2xl transition-all cursor-pointer select-none"
            >
              {t.continueGuest}
            </motion.button>

            {/* Demo Link */}
            <div className="pt-6 border-t border-slate-100 dark:border-slate-800/80 text-center">
              <button 
                type="button"
                onClick={() => {
                  setPhone('0000');
                  setPassword('admin');
                  setUserType(UserType.ADMIN);
                }}
                className="text-xs text-slate-400 hover:text-blue-500 dark:text-slate-500 dark:hover:text-blue-400 transition-colors flex items-center justify-center gap-1.5 mx-auto font-semibold"
              >
                <Shield size={13} /> Admin Portal (Demo)
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;