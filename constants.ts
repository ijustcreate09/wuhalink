import { Language } from './types';

export const SYSTEM_USER_ID = "system";
export const ADMIN_USER_ID = "admin-01";
export const DEFAULT_DRIVER_ID = "user-0911000001";

export const SUB_CITIES = ['Bole', 'Yeka', 'Akaki', 'Kirkos', 'Arada', 'Lideta'];
export const WOREDAS = ['01', '02', '03', '04', '05', '06'];
export const WASTE_MATERIALS = ['Plastic', 'Iron', 'Regular', 'Glass'];

export interface WaterScheduleInfo {
  flowDays: string[];
  flowHours: string;
  sourcePipeSize: string;
  pressureLevel: 'HIGH' | 'MEDIUM' | 'LOW';
}

export const WATER_SCHEDULES: { [subCity: string]: { [woreda: string]: WaterScheduleInfo } } = {
  Bole: {
    '01': { flowDays: ['Mon', 'Tue'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '02': { flowDays: ['Tue', 'Wed'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '03': { flowDays: ['Wed', 'Thu'], flowHours: '06:00 AM - 08:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'MEDIUM' },
    '04': { flowDays: ['Thu', 'Fri'], flowHours: '07:00 AM - 11:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '05': { flowDays: ['Fri', 'Sat'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '06': { flowDays: ['Sat', 'Sun'], flowHours: '08:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' }
  },
  Yeka: {
    '01': { flowDays: ['Wed', 'Sun'], flowHours: '06:00 AM - 11:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '02': { flowDays: ['Thu', 'Mon'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '03': { flowDays: ['Fri', 'Tue'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '04': { flowDays: ['Sat', 'Wed'], flowHours: '07:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'MEDIUM' },
    '05': { flowDays: ['Sun', 'Thu'], flowHours: '06:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '06': { flowDays: ['Mon', 'Fri'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' }
  },
  Akaki: {
    '01': { flowDays: ['Tue', 'Sat'], flowHours: '04:00 AM - 08:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '02': { flowDays: ['Wed', 'Sun'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '03': { flowDays: ['Thu', 'Mon'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '04': { flowDays: ['Fri', 'Tue'], flowHours: '06:00 AM - 11:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'MEDIUM' },
    '05': { flowDays: ['Sat', 'Wed'], flowHours: '07:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '06': { flowDays: ['Sun', 'Thu'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' }
  },
  Kirkos: {
    '01': { flowDays: ['Mon', 'Fri'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '02': { flowDays: ['Tue', 'Sat'], flowHours: '06:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '03': { flowDays: ['Wed', 'Sun'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '04': { flowDays: ['Thu', 'Mon'], flowHours: '07:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '05': { flowDays: ['Fri', 'Tue'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '06': { flowDays: ['Sat', 'Wed'], flowHours: '08:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'MEDIUM' }
  },
  Arada: {
    '01': { flowDays: ['Thu', 'Sat'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '02': { flowDays: ['Fri', 'Sun'], flowHours: '07:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '03': { flowDays: ['Sat', 'Mon'], flowHours: '06:00 AM - 11:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '04': { flowDays: ['Sun', 'Tue'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '05': { flowDays: ['Mon', 'Wed'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '06': { flowDays: ['Tue', 'Thu'], flowHours: '08:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' }
  },
  Lideta: {
    '01': { flowDays: ['Wed', 'Fri'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '02': { flowDays: ['Thu', 'Sat'], flowHours: '07:00 AM - 10:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '03': { flowDays: ['Fri', 'Sun'], flowHours: '05:00 AM - 09:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'LOW' },
    '04': { flowDays: ['Sat', 'Mon'], flowHours: '06:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' },
    '05': { flowDays: ['Sun', 'Tue'], flowHours: '06:00 AM - 09:00 PM', sourcePipeSize: '4" high pressure', pressureLevel: 'HIGH' },
    '06': { flowDays: ['Mon', 'Wed'], flowHours: '08:00 AM - 10:00 PM', sourcePipeSize: '3" standard', pressureLevel: 'MEDIUM' }
  }
};

export const getDayOfWeekString = (date: Date): string => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
};

export const isWaterFlowingToday = (subCity: string, woreda: string): boolean => {
  const schedule = WATER_SCHEDULES[subCity]?.[woreda];
  if (!schedule) return false;
  const todayStr = getDayOfWeekString(new Date());
  return schedule.flowDays.includes(todayStr);
};

export const getMockPhoto = (type: string, materials: string[] = []): string => {
  if (type === 'WATER') {
    return 'https://images.unsplash.com/photo-1548839130-3fd0380aaee8?auto=format&fit=crop&w=600&q=80';
  }
  // For WASTE
  if (materials.includes('Plastic') && materials.includes('Iron')) {
    return 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80'; // Mixed recyclables
  }
  if (materials.includes('Plastic')) {
    return 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=600&q=80'; // Plastic bottles
  }
  if (materials.includes('Iron')) {
    return 'https://images.unsplash.com/photo-1505705694340-019e1e335916?auto=format&fit=crop&w=600&q=80'; // Iron scrap
  }
  if (materials.includes('Regular')) {
    return 'https://images.unsplash.com/photo-1550009158-9ebf6d2d216c?auto=format&fit=crop&w=600&q=80'; // Regular waste layout image or something else, but doesn't matter much.
  }
  if (materials.includes('Glass')) {
    return 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80'; // Glass
  }
  return 'https://images.unsplash.com/photo-1528190336454-13cd56b45b5a?auto=format&fit=crop&w=600&q=80'; // General Sorting Bin
};

export const TRANSLATIONS = {
  [Language.ENGLISH]: {
    welcome: "Welcome to WuhaLink",
    login: "Login",
    phone: "Phone Number",
    password: "Password",
    water: "Water",
    waste: "Waste",
    dashboard: "Dashboard",
    settings: "Settings",
    orderWater: "Order Water",
    orderWaste: "Schedule Pickup",
    subCity: "Sub-City",
    woreda: "Woreda",
    landmark: "Specific Landmark",
    landmarkPlaceholder: "e.g., Behind St. George Church, Green Gate",
    emergency: "Emergency (+200 Birr)",
    hospitalPriority: "Hospital Priority (Free)",
    standard: "Standard Delivery",
    estimatedPrice: "Estimated Range: 600-800 Birr. Final price calculated automatically based on 50 ETB/km dispatch tariff.",
    submitOrder: "Place Order",
    materials: "Select Materials",
    weight: "Waste Bags (Madaberia)",
    glassWarning: "Must be unbroken bottles only.",
    offline: "You are offline. Order will save locally.",
    terms: "Terms of Service",
    agree: "I Agree",
    pending: "Pending",
    accepted: "Accepted",
    arriving: "Arriving",
    completed: "Completed",
    code: "Verification Code",
    driverHere: "Driver is here!",
    language: "Language",
    calendar: "Calendar",
    darkMode: "Dark Mode",
    logout: "Logout",
    connection: "Connection",
    loading: "Loading...",
    loginError: "Invalid credentials.", // Fallback
    errorInvalidPhone: "Phone number must be at least 10 digits.",
    errorUserNotFound: "User account not found.",
    errorIncorrectPass: "Incorrect password. Try '1234'.",
    errorAccountLimit: "Account limit reached for this device.",
    continueGuest: "Continue as Guest",
    // New Features
    recordAudio: "Record Audio Note",
    recording: "Recording...",
    audioSaved: "Audio Note Saved",
    reorder: "Order Again",
    share: "Share",
    shareMessage: "Tracking WuhaLink Order",
    copied: "Copied to clipboard",
    playStatus: "Read Status",
    // Driver Specific
    acceptJob: "Accept Job",
    navigate: "Navigate",
    arrived: "I've Arrived",
    completeJob: "Complete Job",
    callUser: "Call User",
    enterOtp: "Enter Customer OTP",
    otpError: "Incorrect Code",
    breakdown: "Report Issue",
    finalPrice: "Final Agreed Price (Birr)",
    earnings: "Wallet",
    online: "Online",
    busy: "Busy",
    streak: "Streak",
    reliableBadge: "Reliable Badge",
    driverDashboard: "Driver Board",
    woredaWarsLeaderboard: "Woreda Wars Leaderboard",
    woredaWarsDesc: "Top neighborhoods this month for waste segregation!",
    viewFull: "View Full",
    noPoints: "No points awarded this month yet.",
    pts: "pts",
    faqTitle: "Frequently Asked Questions",
    faq1Q: "What are the water tanker capacities?",
    faq1A: "Our platform connects you to standard tankers. The primary capacities available are typically 5,000L and 10,000L. You will get connected to the closest available truck size.",
    faq2Q: "How do I dispose of different materials?",
    faq2A: "We support Paper, Plastic, Metal, Glass, and Regular waste. Please place them in separated bags if possible. Sharp items (glass) should be securely boxed to protect our drivers.",
    faq3Q: "How does Woreda Wars work?",
    faq3A: "Every time you complete a waste or water delivery order, you earn 10 points for yourself and your neighborhood! Check your standing on the Leaderbarods page from the main dashboard.",
    faq4Q: "How can I track my truck?",
    faq4A: "Once a driver accepts your assignment, your Active Jobs screen provides an estimated ETA (often under 25 minutes depending on traffic), license plate verification, and a direct call button to the driver.",
    leaderboards: "Leaderboards",
    neighborhoods: "Neighborhoods (Woredas)",
    topCitizens: "Top Citizens",
    myNeighborhood: "My Neighborhood",
    myIndividualStats: "My Individual Stats",
    currentRank: "Current Rank",
    globalRank: "Global Rank",
    nextTier: "Next Tier",
    charityWaterRewards: "Charity Water Rewards",
    charityWaterRewardsDesc: "Top winning Woredas each cycle get bulk fresh water supplied directly to local community centers and charities:",
    ecoCitizenCashPrizes: "Eco Citizen Cash Prizes",
    ecoCitizenCashPrizesDesc: "On monthly cycle termination, the top 5 citizens on the rankings are automatically awarded direct cash wallet balances:",
    woredaRankings: "Neighborhood Rankings",
    winningNeighborhood: "Winning Neighborhood"
  },
  [Language.AMHARIC]: {
    welcome: "እንኳን ወደ ውሃሊንክ በደህና መጡ",
    login: "ግባ",
    phone: "ስልክ ቁጥር",
    password: "የይለፍ ቃል",
    water: "ውሃ",
    waste: "ቆሻሻ",
    dashboard: "ዳሽቦርድ",
    settings: "ቅንብሮች",
    orderWater: "ውሃ እዘዝ",
    orderWaste: "ቆሻሻ አሰባሰብ",
    subCity: "ክፍለ ከተማ",
    woreda: "ወረዳ",
    landmark: "ልዩ ምልክት",
    landmarkPlaceholder: "ምሳሌ፡ ቅዱስ ጊዮርጊስ ቤተክርስቲያን ጀርባ",
    emergency: "አስቸኳይ (+200 ብር)",
    hospitalPriority: "የሆስፒታል ቅድሚያ (ነጻ)",
    standard: "መደበኛ",
    estimatedPrice: "የተገመተ ዋጋ፡ 600-800 ብር። የመጨረሻ ዋጋ በርቀት ይሰላል።",
    submitOrder: "እዘዝ",
    materials: "ቁሳቁስ ይምረጡ",
    weight: "የቆሻሻ ከረጢት/ማዳበሪያ",
    glassWarning: "ያልተሰበሩ ጠርሙሶች ብቻ።",
    offline: "ከመስመር ውጭ ነዎት። ትዕዛዙ በስልክዎ ይቀመጣል።",
    terms: "የአገልግሎት ውል",
    agree: "ተስማምቻለሁ",
    pending: "በመጠባበቅ ላይ",
    accepted: "ተቀባይነት አግኝቷል",
    arriving: "እየመጣ ነው",
    completed: "ተጠናቀቀ",
    code: "ማረጋገጫ ኮድ",
    driverHere: "ሾፌሩ ደርሷል!",
    language: "ቋንቋ",
    calendar: "ቀን አቆጣጠር",
    darkMode: "ጨለማ ሁነታ",
    logout: "ውጣ",
    connection: "ግንኙነት",
    loading: "በመጫን ላይ...",
    loginError: "የተሳሳተ መረጃ",
    errorInvalidPhone: "ስልክ ቁጥር ቢያንስ 10 አሃዝ መሆን አለበት።",
    errorUserNotFound: "ተጠቃሚው አልተገኘም።",
    errorIncorrectPass: "የይለፍ ቃል ተሳስቷል። '1234' ይሞክሩ።",
    errorAccountLimit: "የመለያ ገደብ ላይ ደርሰዋል።",
    continueGuest: "እንደ እንግዳ ቀጥል",
    // New Features
    recordAudio: "የድምጽ መልእክት ይቅረጹ",
    recording: "በመቅረጽ ላይ...",
    audioSaved: "ድምጽ ተቀምጧል",
    reorder: "እንደገና እዘዝ",
    share: "ያጋሩ",
    shareMessage: "የውሃሊንክ ትዕዛዝ ክትትል",
    copied: "ተቀድቷል",
    playStatus: "ሁኔታውን ያንብቡ",
    // Driver Specific
    acceptJob: "ሥራ ተቀበል",
    navigate: "መሪ",
    arrived: "ደርሻለሁ",
    completeJob: "ሥራ ጨርስ",
    callUser: "ደንበኛ ይደውሉ",
    enterOtp: "የደንበኛ ኮድ ያስገቡ",
    otpError: "የተሳሳተ ኮድ",
    breakdown: "ችግር ሪፖርት አድርግ",
    finalPrice: "የመጨረሻ ዋጋ (ብር)",
    earnings: "የዛሬ ገቢ",
    online: "መስመር ላይ",
    busy: "ሥራ ላይ",
    streak: "ተከታታይ",
    reliableBadge: "ታማኝ",
    driverDashboard: "የሾፌር ሰሌዳ",
    woredaWarsLeaderboard: "የወረዳ ውድድር ሰሌዳ",
    woredaWarsDesc: "ለቆሻሻ አያያዝ በዚህ ወር ግንባር ቀደም ሰፈሮች!",
    viewFull: "ሙሉውን ይመልከቱ",
    noPoints: "በዚህ ወር ገና ምንም ነጥብ አልተሰጠም።",
    pts: "ነጥቦች",
    faqTitle: "በብዛት የሚጠየቁ ጥያቄዎች (FAQ)",
    faq1Q: "የውሃ ቦቴዎች (ታንከሮች) መጠን ምን ያህል ነው?",
    faq1A: "የእኛ መተግበሪያ ከመደበኛ ቦቴዎች ጋር ያገናኝዎታል። በብዛት የሚገኙት 5,000 ሊትር እና 10,000 ሊትር ናቸው። ለአካባቢዎ ቅርብ ከሆነው የቦቴ መጠን ጋር እንዲገናኙ እናደርጋለን።",
    faq2Q: "የተለያዩ የቆሻሻ አይነቶችን እንዴት ልጣል?",
    faq2A: "የወረቀት፣ ፕላስቲክ፣ ብረት፣ ብርጭቆ እና መደበኛ ቆሻሻዎችን እናስተናግዳለን። በተቻለ መጠን ለየብቻ በከረጢት ያድርጓቸው። ስለታም ነገሮች (ብርጭቆ) አሽከርካሪዎቻችንን እንዳይጎዱ በካርቶን ታሽገው መቀመጥ አለባቸው።",
    faq3Q: "የወረዳ ውድድር (Woreda Wars) እንዴት ነው የሚሰራው?",
    faq3A: "የቆሻሻ ወይም የውሃ ማድረስ ትዕዛዝ ባጠናቀቁ ቁጥር፣ ለእርስዎ እና ለሰፈርዎ 10 ነጥብ ያገኛሉ! በዳሽቦርዱ ላይ የሰፈርዎን ደረጃ ማየት ይችላሉ።",
    faq4Q: "ትዕዛዜን እንዴት መከታተል እችላለሁ?",
    faq4A: "አንድ ሾፌር የርስዎን ትዕዛዝ ሲቀበል፣ መቼ እንደሚደርስ ግምታዊ ሰዓት (አብዛኛውን ጊዜ ከ25 ደቂቃ በታች)፣ የሰሌዳ ቁጥር ማረጋገጫ፣ እና ለሾፌሩ በቀጥታ መደወያ ቁልፍ ይታይዎታል።",
    leaderboards: "የደረጃ ሰሌዳዎች",
    neighborhoods: "ሰፈሮች (ወረዳዎች)",
    topCitizens: "ምርጥ ዜጎች",
    myNeighborhood: "የእኔ ወረዳ/ሰፈር",
    myIndividualStats: "የእኔ የግል ስታቲስቲክስ",
    currentRank: "የአሁኑ ደረጃ",
    globalRank: "አጠቃላይ ደረጃ",
    nextTier: "ቀጣይ ደረጃ",
    charityWaterRewards: "የውሃ በጎ አድራጎት ሽልማቶች",
    charityWaterRewardsDesc: "በእያንዳንዱ ዙር ከፍተኛ ውጤት ያስመዘገቡ ወረዳዎች በቀጥታ ለአካባቢ ማህበረሰብ ማእከላት እና በጎ አድራጎት ድርጅቶች ንጹህ ውሃ ይቀርብላቸዋል፦",
    ecoCitizenCashPrizes: "የአካባቢ ጥበቃ ዜጋ የገንዘብ ሽልማት",
    ecoCitizenCashPrizesDesc: "በወርሃዊው ዙር ማጠናቀቂያ ላይ በደረጃው ውስጥ ያሉ ምርጥ 5 ዜጎች በራስ-ሰር የገንዘብ ሽልማት በኪሳቸው ውስጥ ይገባላቸዋል፦",
    woredaRankings: "የወረዳዎች ደረጃዎች",
    winningNeighborhood: "አሸናፊ ወረዳ"
  }
};