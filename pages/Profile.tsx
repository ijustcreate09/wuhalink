import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";
import {
  ArrowLeft,
  Phone,
  Award,
  ShieldCheck,
  Car,
  Droplets,
  Recycle,
  LogOut,
  Wallet,
  User as UserIcon,
  Camera,
  Edit2,
  MapPin,
  ChevronRight,
  Lock,
  Activity,
  Link as LinkIcon,
  Star,
  X,
  Building2,
  CreditCard,
  Globe,
  Sun,
  Download,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { OrderType, OrderStatus, UserType } from "../types";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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

const AVATAR_PRESETS = [
  "Felix",
  "Aneka",
  "Mimi",
  "Max",
  "Loki",
  "Garfield",
  "Charlie",
  "Buster",
  "Bella",
  "Luna",
];

const Modal = ({ isOpen, onClose, title, children, size = "sm" }: any) => {
  if (!isOpen) return null;
  const sizeClasses = size === "lg" ? "max-w-4xl" : size === "md" ? "max-w-xl" : "max-w-sm";
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className={`bg-white dark:bg-slate-900 rounded-3xl w-full ${sizeClasses} overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200`}>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <h3 className="font-bold text-lg dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

const ProfileRow = ({ icon: Icon, label, value, onClick, isDark }: any) => (
  <button
    onClick={onClick}
    className={`w-full ${isDark ? "bg-slate-900 border-slate-800 hover:bg-slate-800" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"} rounded-2xl p-4 border flex items-center justify-between transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500`}
  >
    <div className="flex items-center gap-4">
      <div
        className={`p-3 rounded-xl ${isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 dark:bg-slate-700 text-slate-500"}`}
      >
        <Icon size={20} />
      </div>
      <div className="text-left">
        <p
          className={`font-bold ${isDark ? "text-white" : "text-slate-900 dark:text-white"}`}
        >
          {label}
        </p>
        {value && (
          <p
            className={`text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            {value}
          </p>
        )}
      </div>
    </div>
    <ChevronRight
      size={20}
      className={isDark ? "text-slate-600" : "text-slate-400"}
    />
  </button>
);

const Profile: React.FC = () => {
  const {
    user,
    driverEarnings,
    driverStreak,
    language,
    logout,
    orders,
    updateUser,
    showToast,
    addTransaction,
    setLanguage,
    theme,
    toggleTheme,
  } = useApp();
  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState<
    "avatar" | "name" | "woreda" | "security" | "telebirr" | "tin" | "creditLimit" | null
  >(null);
  const [tempValue, setTempValue] = useState("");
  const [tempPhotoUrl, setTempPhotoUrl] = useState("");
  const [securityPin, setSecurityPin] = useState("");
  const [topUpAmount, setTopUpAmount] = useState("");

  // New Branch states for institutional users
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [showMapPopup, setShowMapPopup] = useState(false);
  const [showInlineMap, setShowInlineMap] = useState(false);
  const [newBranch, setNewBranch] = useState({
    name: "",
    subCity: "Bole",
    woreda: "03",
    lat: 9.01,
    lng: 38.78,
    contactPerson: "",
    phone: "",
    capacity: 10000,
  });

  // Translations
  const isAmharic = language === "am";
  const t = {
    profile: isAmharic ? "መገለጫ" : "Profile",
    back: isAmharic ? "ተመለስ" : "Back",
    phone: isAmharic ? "ስልክ" : "Phone",
    level: isAmharic ? "ደረጃ" : "Level",
    joined: isAmharic ? "ተቀላቅሏል" : "Joined",
    vehicle: isAmharic ? "ተሽከርካሪ" : "Vehicle",
    earnings: isAmharic ? "ገቢ" : "Earnings",
    verified: isAmharic ? "የተረጋገጠ" : "Verified",
    waterOrdered: "Water Ordered",
    wasteCollected: "Waste Collected",
    points: "Points",
  };

  // Stats Logic
  let totalWater = 0;
  let totalWasteWeight = 0;
  let userPoints = user?.points || 0;

  const userOrders = useMemo(() => orders.filter(
    (o) => o.creatorId === user?.id && o.status === OrderStatus.COMPLETED,
  ), [orders, user?.id]);
  const driverDeliveries = useMemo(() => orders.filter(
    (o) => o.driverId === user?.id && o.status === OrderStatus.COMPLETED,
  ), [orders, user?.id]);

  if (user?.type === UserType.STANDARD || user?.type === UserType.INSTITUTION) {
    userOrders.forEach((o) => {
      if (o.type === OrderType.WATER) {
        totalWater += o.details.quantity || 5000;
      } else if (o.type === OrderType.WASTE) {
        totalWasteWeight += o.details.weight || 0;
      }
    });
  }

  const isDarkLayout = theme === "dark";

  const getProfileHeaderClass = () => {
    if (isDarkLayout) {
      if (user?.type === UserType.DRIVER)
        return "bg-slate-900 border-slate-800 text-white";
      if (user?.type === UserType.ADMIN)
        return "bg-red-950/80 border-red-900 text-white";
      return "bg-slate-800 border-slate-700 text-white";
    }
    // Light mode
    if (user?.type === UserType.ADMIN)
      return "bg-red-50 border-red-200 text-red-950";
    if (user?.type === UserType.DRIVER)
      return "bg-slate-100 border-slate-200 text-slate-900";
    return "bg-white border-slate-200 text-slate-900";
  };

  return (
    <div
      className={`min-h-screen pb-20 ${isDarkLayout ? "bg-[#1a1a1a] text-white" : "bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"}`}
    >
      {/* Header */}
      <header
        className={`${isDarkLayout ? "bg-black/50 border-slate-800" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"} backdrop-blur-md sticky top-0 z-50 border-b p-4 flex items-center justify-between`}
      >
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className={`p-2 rounded-full ${isDarkLayout ? "bg-slate-800 hover:bg-slate-700" : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600"} transition-colors`}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="font-bold text-lg">{t.profile}</h1>
        </div>
        <button
          onClick={logout}
          className="p-2 text-red-500 rounded-full hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
        >
          <LogOut size={20} />
        </button>
      </header>

      <main className="p-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-6">
            {/* Profile Card */}
        <div
          className={`${getProfileHeaderClass()} rounded-3xl p-6 border flex flex-col items-center shadow-sm`}
        >
          <div className="relative">
            <img
              src={
                user?.profilePicture ||
                `https://api.dicebear.com/9.x/avataaars/svg?seed=${user?.id || "profile"}`
              }
              alt="Profile"
              className={`w-24 h-24 rounded-full ${isDarkLayout ? "bg-slate-800 border-green-500" : "bg-slate-100 dark:bg-slate-700 border-blue-500"} border-4 shadow-lg mb-4 object-cover`}
            />
            <div className="absolute bottom-4 right-0 bg-blue-500 p-1.5 rounded-full shadow-lg border-2 border-white dark:border-slate-900">
              <ShieldCheck size={16} className="text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-black mb-1">{user?.name}</h2>
          <p
            className={`text-sm mb-6 uppercase tracking-wider font-bold ${isDarkLayout ? "text-slate-400" : "text-slate-500"}`}
          >
            {user?.type}
          </p>

          {/* Role-Specific Stats */}
          {user?.type === UserType.STANDARD && (
            <div
              className={`flex w-full gap-2 text-center rounded-2xl p-4 mt-2 ${isDarkLayout ? "bg-slate-800/50" : "bg-slate-50 dark:bg-slate-700/50"}`}
            >
              <div className="flex-1 border-r border-slate-200 dark:border-slate-600">
                <p className="text-xs text-blue-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Droplets size={12} />
                  {t.waterOrdered}
                </p>
                <p className="text-xl font-black">
                  {totalWater.toLocaleString()} L
                </p>
              </div>
              <div className="flex-1 border-r border-slate-200 dark:border-slate-600">
                <p className="text-xs text-green-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Recycle size={12} />
                  {t.wasteCollected}
                </p>
                <p className="text-xl font-black">{totalWasteWeight} Bags/Madaberia</p>
              </div>
              <div className="flex-1">
                <p className="text-xs text-orange-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Award size={12} />
                  {t.points}
                </p>
                <p className="text-xl font-black">{userPoints}</p>
              </div>
            </div>
          )}

          {user?.type === UserType.INSTITUTION && (
            <div
              className={`flex w-full gap-2 text-center rounded-2xl p-4 mt-2 ${isDarkLayout ? "bg-slate-800/50" : "bg-slate-50 dark:bg-slate-700/50"}`}
            >
              <div className="flex-1 border-r border-slate-200 dark:border-slate-600">
                <p className="text-xs text-blue-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Droplets size={12} />
                  {t.waterOrdered}
                </p>
                <p className="text-xl font-black">
                  {totalWater.toLocaleString()} L
                </p>
              </div>
              <div className="flex-1 border-r border-slate-200 dark:border-slate-600">
                <p className="text-xs text-green-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Recycle size={12} />
                  {t.wasteCollected}
                </p>
                <p className="text-xl font-black">{totalWasteWeight} Bags/Madaberia</p>
              </div>
              <div className="flex-1">
                <p className="text-xs text-purple-500 mb-1 font-bold flex items-center justify-center gap-1">
                  <Building2 size={12} />
                  Branches
                </p>
                <p className="text-xl font-black">{(user?.branches || []).length}</p>
              </div>
            </div>
          )}



          {user?.type === UserType.DRIVER && (
            <div className="flex bg-slate-800/50 rounded-xl p-4 w-full gap-4 text-center">
              <div className="flex-1 border-r border-slate-700">
                <p className="text-xs text-slate-400 mb-1">Deliveries</p>
                <p className="text-xl font-bold font-black">
                  {driverDeliveries.length + 142}
                </p>
              </div>
              <div className="flex-1">
                <p className="text-xs text-slate-400 mb-1">{t.earnings}</p>
                <p className="text-xl font-bold text-green-400 font-black font-mono">
                  {driverEarnings}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Info List */}
        <div className="space-y-3">
          <div
            className={`${isDarkLayout ? "bg-slate-900 border-slate-800" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700"} rounded-2xl p-4 border flex items-center gap-4 shadow-sm`}
          >
            <div
              className={`p-3 rounded-xl text-blue-500 ${isDarkLayout ? "bg-slate-800" : "bg-blue-50 dark:bg-slate-700"}`}
            >
              <Phone size={20} />
            </div>
            <div>
              <p
                className={`text-xs ${isDarkLayout ? "text-slate-400" : "text-slate-500"}`}
              >
                {t.phone}
              </p>
              <p className="font-bold">{user?.phoneNumber}</p>
            </div>
          </div>

          {user?.type === UserType.DRIVER && (
            <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex items-center gap-4">
              <div className="p-3 bg-slate-800 rounded-xl text-purple-400">
                <Car size={20} />
              </div>
              <div>
                <p className="text-xs text-slate-400">{t.vehicle}</p>
                <p className="font-bold text-white">Isuzu FSR - ET-14251</p>
              </div>
            </div>
          )}

          <div
            className={`${isDarkLayout ? "bg-slate-900 border-slate-800" : "bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700"} rounded-2xl p-4 border flex items-center gap-4 shadow-sm`}
          >
            <div
              className={`p-3 rounded-xl text-green-500 ${isDarkLayout ? "bg-slate-800" : "bg-green-50 dark:bg-slate-700"}`}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <p
                className={`text-xs ${isDarkLayout ? "text-slate-400" : "text-slate-500"}`}
              >
                {t.verified}
              </p>
              <p className="font-bold">Since Jan 2024</p>
            </div>
          </div>
        </div>
        </div>

        <div className="space-y-4">
        {/* Account Settings */}
        <div className="pt-2 space-y-3">
          <h3
            className={`text-sm font-bold pl-2 ${isDarkLayout ? "text-slate-400" : "text-slate-500"}`}
          >
            Account Settings
          </h3>

          <ProfileRow
            icon={Globe}
            label={language === "en" ? "App Language" : "የመተግበሪያ ቋንቋ"}
            value={language === "en" ? "English (አማርኛ ለመቀየር ይጫኑ)" : "አማርኛ (Click to switch to English)"}
            onClick={() => {
              const targetLang = language === "en" ? "am" : "en";
              setLanguage(targetLang);
              showToast(targetLang === "en" ? "Language set to English" : "የመተግበሪያው ቋንቋ ወደ አማርኛ ተቀይሯል", "success");
            }}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={Sun}
            label={language === "en" ? "Theme (Black & White)" : "ጭብጥ (ጥቁር እና ነጭ)"}
            value={theme === "dark" ? (language === "en" ? "Black Mode (Dark)" : "ጥቁር ሁነታ") : (language === "en" ? "White Mode (Light)" : "ነጭ ሁነታ")}
            onClick={() => {
              toggleTheme();
              showToast(language === "en" ? "Theme changed successfully!" : "ጭብጥ በተሳካ ሁኔታ ተቀይሯል!", "success");
            }}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={Download}
            label={language === "en" ? "Install App to Home Screen" : "መተግበሪያውን ወደ ስልክዎ ይጫኑ"}
            value={language === "en" ? "Quick launch and receive offline dispatch updates" : "በፍጥነት ለመክፈት እና ከመስመር ውጭ ዝመናዎችን ለማግኘት"}
            onClick={async () => {
              const isIframe = window.self !== window.top;
              if (isIframe) {
                showToast(language === "en" 
                  ? "App is in a preview frame! Click the 'Open in new tab' arrow in the top-right to install directly." 
                  : "መተግበሪያው በቅድመ-ዕይታ ውስጥ ነው። በቀጥታ ለመጫን በቀኝ በኩል ያለውን 'በአዲስ ታብ ክፈት' ምልክት ይጫኑ።", 
                  "info"
                );
                return;
              }
              if ((window as any).triggerPWAInstall) {
                const triggered = await (window as any).triggerPWAInstall();
                if (triggered) {
                  showToast(language === "en" ? "Installation prompt opened!" : "የመጫኛ ጥያቄ ተከፍቷል!", "success");
                } else {
                  showToast(language === "en" ? "Already installed or not supported. Tap Share -> Add to Home Screen in browser menu." : "ቀድሞውኑ ተጭኗል ወይም አልተደገፈም። በአሳሽ ማውጫ ውስጥ 'ወደ መነሻ ማያ ገጽ አክል' ይጫኑ።", "info");
                }
              } else {
                showToast(language === "en" ? "Installation not available right now. Tap Share -> Add to Home Screen in browser menu." : "መጫን አሁን አይገኝም። በአሳሽ ማውጫ ውስጥ 'ወደ መነሻ ማያ ገጽ አክል' ይጫኑ።", "info");
              }
            }}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={Camera}
            label="Change Profile Photo"
            onClick={() => {
              setTempPhotoUrl(user?.profilePicture || "");
              setActiveModal("avatar");
            }}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={Edit2}
            label="Change Display Name"
            value={user?.name}
            onClick={() => {
              setTempValue(user?.name || "");
              setActiveModal("name");
            }}
            isDark={isDarkLayout}
          />

          {(user?.type === UserType.STANDARD ||
            user?.type === UserType.INSTITUTION) && (
            <ProfileRow
              icon={MapPin}
              label="Change Neighborhood (Woreda)"
              value={user?.woreda ? `Woreda ${user.woreda}` : "Not Set"}
              onClick={() => {
                setTempValue(user?.woreda || "");
                setActiveModal("woreda");
              }}
              isDark={isDarkLayout}
            />
          )}

          {user?.type === UserType.INSTITUTION && (
            <>
              <ProfileRow
                icon={Building2}
                label="VAT Registration Number (TIN)"
                value={user?.tinNumber ? `TIN: ${user.tinNumber}` : "TIN Not Set (Click to Set)"}
                onClick={() => {
                  setTempValue(user?.tinNumber || "");
                  setActiveModal("tin");
                }}
                isDark={isDarkLayout}
              />
              <ProfileRow
                icon={CreditCard}
                label="Corporate Credit Limit"
                value={user?.creditLimit ? `${user.creditLimit.toLocaleString()} ETB` : "50,000 ETB (Standard Limit)"}
                onClick={() => {
                  setTempValue((user?.creditLimit || 50000).toString());
                  setActiveModal("creditLimit");
                }}
                isDark={isDarkLayout}
              />
            </>
          )}

          <ProfileRow
            icon={Lock}
            label="Privacy & Security"
            value="Change password, PIN"
            onClick={() => {
              setSecurityPin("");
              setActiveModal("security");
            }}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={LinkIcon}
            label="Linked Accounts"
            value="Connect Google, Apple"
            onClick={() => showToast("Account linking coming soon!", "info")}
            isDark={isDarkLayout}
          />

          <ProfileRow
            icon={Star}
            label="Refer a Friend"
            value="Earn 50 pts per referral"
            onClick={() => {
              navigator.clipboard.writeText("WUH-8821");
              showToast("Referral code copied to clipboard!", "success");
            }}
            isDark={isDarkLayout}
          />
        </div>

        {/* Branches Section for Institutions */}
        {user?.type === UserType.INSTITUTION && (
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-100 dark:border-slate-700 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-xl">
                  <Building2 size={18} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-950 dark:text-white">Corporate Branches</h4>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Configure dispatch points</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setNewBranch({
                    name: "",
                    subCity: "Bole",
                    woreda: "03",
                    lat: 9.01,
                    lng: 38.78,
                    contactPerson: "",
                    phone: "",
                    capacity: 10000,
                  });
                  setIsAddingBranch(true);
                }}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition-all shadow-sm cursor-pointer"
              >
                + Add Branch
              </button>
            </div>

            {(!user.branches || user.branches.length === 0) ? (
              <div className="text-center py-6 text-slate-400 dark:text-slate-500">
                <p className="text-xs font-semibold">No branches configured yet.</p>
                <p className="text-[10px] mt-1">Configure branches to enable streamlined step-by-step order targeting.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {user.branches.map((branch) => (
                  <div key={branch.id} className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 flex justify-between items-start gap-4">
                    <div className="space-y-1 text-left">
                      <h5 className="font-black text-xs text-slate-900 dark:text-white">{branch.name}</h5>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        {branch.subCity}, Woreda {branch.woreda} • GPS: {branch.gps.lat.toFixed(4)}, {branch.gps.lng.toFixed(4)}
                      </p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold">
                        Contact: {branch.contactPerson} ({branch.phone}) {branch.capacity ? `• Cap: ${branch.capacity}L` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const updatedBranches = user.branches?.filter((b) => b.id !== branch.id) || [];
                        updateUser({ branches: updatedBranches });
                        showToast("Branch removed successfully", "success");
                      }}
                      className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors shrink-0 cursor-pointer"
                      title="Remove Branch"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        </div>
        </div>
      </main>

      {/* Name Modal */}
      <Modal
        isOpen={activeModal === "name"}
        onClose={() => setActiveModal(null)}
        title="Change Display Name"
      >
        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
          New Name
        </label>
        <input
          type="text"
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 dark:text-white"
          placeholder="Enter new name"
        />
        <button
          onClick={() => {
            if (tempValue.trim()) updateUser({ name: tempValue.trim() });
            setActiveModal(null);
          }}
          className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors"
        >
          Save Details
        </button>
      </Modal>

      {/* Woreda Modal */}
      <Modal
        isOpen={activeModal === "woreda"}
        onClose={() => setActiveModal(null)}
        title="Change Woreda"
      >
        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
          New Woreda Number
        </label>
        <input
          type="number"
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 dark:text-white"
          placeholder="e.g. 10"
        />
        <button
          onClick={() => {
            if (tempValue.trim()) updateUser({ woreda: tempValue.trim() });
            setActiveModal(null);
          }}
          className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors"
        >
          Save Woreda
        </button>
      </Modal>

      {/* TIN Modal */}
      <Modal
        isOpen={activeModal === "tin"}
        onClose={() => setActiveModal(null)}
        title="Corporate VAT TIN Registration"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Please enter your official 10-digit Tax Identification Number (TIN). This ID will be used to automatically generate compliant VAT invoices for your business transactions and water orders.
          </p>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
            VAT TIN Number
          </label>
          <input
            type="text"
            maxLength={10}
            value={tempValue}
            onChange={(e) => setTempValue(e.target.value.replace(/\D/g, ''))}
            className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono tracking-wider text-center text-lg font-bold text-slate-800 dark:text-white"
            placeholder="e.g. 0012345678"
          />
          <button
            onClick={() => {
              if (tempValue.length === 10) {
                updateUser({ tinNumber: tempValue });
                showToast("TIN Number saved successfully!", "success");
                setActiveModal(null);
              } else {
                showToast("TIN number must be exactly 10 digits", "error");
              }
            }}
            className="w-full p-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors shadow-sm"
          >
            Verify & Save TIN Info
          </button>
        </div>
      </Modal>

      {/* Credit Limit Modal */}
      <Modal
        isOpen={activeModal === "creditLimit"}
        onClose={() => setActiveModal(null)}
        title="Corporate Credit Limit"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">
            Configure the maximum monthly authorized expenditure limit for on-credit/postpaid water deliveries and waste collections.
          </p>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300">
            Credit Limit (ETB Birr)
          </label>
          <input
            type="number"
            value={tempValue}
            onChange={(e) => setTempValue(e.target.value)}
            className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center text-lg font-black text-purple-700 dark:text-purple-400"
            placeholder="e.g. 50000"
          />
          <button
            onClick={() => {
              const num = parseFloat(tempValue);
              if (num > 0) {
                updateUser({ creditLimit: num });
                showToast(`Credit limit updated to ${num.toLocaleString()} ETB!`, "success");
                setActiveModal(null);
              } else {
                showToast("Please enter a valid credit limit", "error");
              }
            }}
            className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors"
          >
            Update Authorized Limit
          </button>
        </div>
      </Modal>

      {/* Avatar Modal */}
      <Modal
        isOpen={activeModal === "avatar"}
        onClose={() => setActiveModal(null)}
        title="Change Avatar"
      >
        <p className="text-sm text-slate-500 mb-4">
          Choose a preset avatar or provide a custom image URL.
        </p>

        <div className="grid grid-cols-5 gap-3 mb-6">
          {AVATAR_PRESETS.map((seed) => (
            <button
              key={seed}
              onClick={() =>
                setTempPhotoUrl(
                  `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}`,
                )
              }
              className={`rounded-full p-1 border-2 transition-all ${tempPhotoUrl.includes(seed) ? "border-blue-500 scale-110" : "border-transparent hover:border-slate-300"}`}
            >
              <img
                src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}`}
                alt={seed}
                className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-full object-cover"
              />
            </button>
          ))}
        </div>

        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
          Or Image URL
        </label>
        <input
          type="text"
          value={tempPhotoUrl}
          onChange={(e) => setTempPhotoUrl(e.target.value)}
          className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4 dark:text-white"
          placeholder="https://..."
        />

        <button
          onClick={() => {
            if (tempPhotoUrl.trim())
              updateUser({ profilePicture: tempPhotoUrl.trim() });
            setActiveModal(null);
          }}
          className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors"
        >
          Apply Avatar
        </button>
      </Modal>

      {/* Security Modal */}
      <Modal
        isOpen={activeModal === "security"}
        onClose={() => setActiveModal(null)}
        title="Privacy & Security"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">
              Change Access PIN
            </label>
            <input
              type="password"
              maxLength={4}
              value={securityPin}
              onChange={(e) => setSecurityPin(e.target.value)}
              className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white font-mono tracking-widest text-center text-lg"
              placeholder="••••"
            />
          </div>

          <button
            onClick={() => {
              showToast("Security settings updated successfully", "success");
              setActiveModal(null);
            }}
            className="w-full p-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 rounded-xl font-bold transition-colors mt-2"
          >
            Update Security
          </button>
        </div>
      </Modal>

      {/* Add Branch Modal with Split Side-by-Side Map Selection */}
      <Modal
        isOpen={isAddingBranch}
        onClose={() => {
          setIsAddingBranch(false);
          setShowInlineMap(false);
        }}
        size={showInlineMap ? "lg" : "sm"}
        title="Create Corporate Branch"
      >
        <div className={`grid grid-cols-1 ${showInlineMap ? "md:grid-cols-2" : ""} gap-6 max-h-[75vh] overflow-y-auto pr-1`}>
          {/* Left Column: Form Details */}
          <div className="space-y-4 text-left">
            <div>
              <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Branch Name</label>
              <input
                type="text"
                value={newBranch.name}
                onChange={(e) => setNewBranch({ ...newBranch, name: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-bold"
                placeholder="e.g., Bole Medhanialem Depot"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Sub-City</label>
                <select
                  value={newBranch.subCity}
                  onChange={(e) => setNewBranch({ ...newBranch, subCity: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-bold"
                >
                  {["Bole", "Kirkos", "Yeka", "Lideta", "Nifas Silk", "Arada", "Kolfe Keranio", "Akaki Kality"].map(sc => (
                    <option key={sc} value={sc}>{sc}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Woreda</label>
                <input
                  type="text"
                  value={newBranch.woreda}
                  onChange={(e) => setNewBranch({ ...newBranch, woreda: e.target.value.replace(/\D/g, '') })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-mono font-bold text-center"
                  placeholder="e.g. 03"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Branch Location</label>
              <button
                type="button"
                onClick={() => setShowInlineMap(!showInlineMap)}
                className={`w-full p-3 rounded-xl border font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  showInlineMap
                    ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                    : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40"
                }`}
              >
                <MapPin size={16} /> {showInlineMap ? "Hide Map Panel" : "Set GPS on Map"}
              </button>
              <p className="text-xs text-green-500 mt-1 font-semibold text-center">
                Location: {newBranch.lat.toFixed(4)}, {newBranch.lng.toFixed(4)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Contact Person</label>
                <input
                  type="text"
                  value={newBranch.contactPerson}
                  onChange={(e) => setNewBranch({ ...newBranch, contactPerson: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-bold"
                  placeholder="e.g., Abebe Kebede"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Water Capacity (L)</label>
                <input
                  type="number"
                  value={newBranch.capacity}
                  onChange={(e) => setNewBranch({ ...newBranch, capacity: parseInt(e.target.value) || 0 })}
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-mono text-center font-bold"
                  placeholder="e.g. 10000"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Branch Phone Number</label>
              <input
                type="text"
                value={newBranch.phone}
                onChange={(e) => setNewBranch({ ...newBranch, phone: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white text-xs font-mono text-center"
                placeholder="e.g., +251911..."
              />
            </div>

            <button
              onClick={() => {
                if (!newBranch.name.trim()) {
                  showToast("Branch Name is required", "error");
                  return;
                }
                if (!newBranch.phone.trim()) {
                  showToast("Contact phone is required", "error");
                  return;
                }
                const branchItem = {
                  id: `branch-${Date.now()}`,
                  name: newBranch.name.trim(),
                  subCity: newBranch.subCity,
                  woreda: newBranch.woreda || "01",
                  gps: { lat: newBranch.lat, lng: newBranch.lng },
                  contactPerson: newBranch.contactPerson.trim() || "Supervisor",
                  phone: newBranch.phone.trim(),
                  capacity: newBranch.capacity || 10000,
                };
                const existingBranches = user?.branches || [];
                updateUser({ branches: [...existingBranches, branchItem] });
                showToast(`Branch "${newBranch.name}" created!`, "success");
                setIsAddingBranch(false);
                setShowInlineMap(false);
              }}
              className="w-full p-3.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition-colors shadow-md text-xs uppercase tracking-wider mt-2 cursor-pointer"
            >
              Save Corporate Branch
            </button>
          </div>

          {/* Right Column: Interactive Map Selection (Side-by-Side) */}
          {showInlineMap && (
            <div className="flex flex-col h-full min-h-[350px] space-y-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800/80">
              <div className="flex justify-between items-center">
                <p className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                  📍 Set Branch GPS Coords
                </p>
                <button
                  type="button"
                  onClick={() => setShowInlineMap(false)}
                  className="text-[10px] text-red-500 hover:underline font-bold"
                >
                  Close Map View
                </button>
              </div>

              <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden relative shadow-inner">
                <MapContainer
                  center={[newBranch.lat || 9.01, newBranch.lng || 38.78]}
                  zoom={12}
                  scrollWheelZoom={true}
                  style={{ height: "100%", width: "100%", zIndex: 0 }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <LocationPicker
                    position={newBranch}
                    setPosition={(pos) => setNewBranch({ ...newBranch, lat: pos.lat, lng: pos.lng })}
                  />
                </MapContainer>
                <div className="absolute bottom-2 left-2 text-[8px] font-bold bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-md text-slate-500 uppercase tracking-widest z-10 pointer-events-none shadow">
                  Click/tap map to move pin
                </div>
              </div>

              <div className="p-3.5 bg-blue-500/5 border border-blue-500/10 rounded-xl">
                <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                  Confirmed Coordinates
                </p>
                <p className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 mt-1">
                  Latitude: {newBranch.lat.toFixed(5)}°<br />
                  Longitude: {newBranch.lng.toFixed(5)}°
                </p>
              </div>
            </div>
          )}
        </div>
      </Modal>


    </div>
  );
};

export default Profile;
