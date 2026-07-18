import React, { createContext, useContext, useState, useEffect } from "react";
import { db, auth, handleFirestoreError, OperationType } from "../utils/firebase";
import { doc, setDoc, onSnapshot, collection, writeBatch, query, orderBy, limit } from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";

// Helper to strip undefined values for Firestore compatibility
const sanitizeForFirestore = (obj: any): any => {
  if (obj === null || obj === undefined) return null;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }
  if (typeof obj === "object") {
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      if (obj[key] !== undefined) {
        cleaned[key] = sanitizeForFirestore(obj[key]);
      }
    }
    return cleaned;
  }
  return obj;
};

// Generic helper function to write to Firestore, reducing code duplication
const pushToFirestore = async (collectionName: string, id: string, data: any) => {
  try {
    const cleaned = sanitizeForFirestore(data);
    await setDoc(doc(db, collectionName, id), cleaned);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${collectionName}/${id}`);
  }
};

// Specific helper functions utilizing the generic helper
const pushOrderToFirestore = (order: any) => pushToFirestore("orders", order.id, order);
const pushTransactionToFirestore = (tx: any) => pushToFirestore("transactions", tx.id, tx);
const pushProfileToFirestore = (userProfile: any) => pushToFirestore("user_profiles", userProfile.id, userProfile);
const pushBalanceToFirestore = async (userId: string, amount: number) => {
  try {
    await setDoc(doc(db, "balances", userId), { amount });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `balances/${userId}`);
  }
};

import {
  User,
  UserType,
  Language,
  Order,
  OrderStatus,
  OrderType,
  ToastMessage,
  WoredaScore,
  WoredaArchiveRecord,
  UserScore,
  Transaction,
  AdminActionLog,
} from "../types";
import { SUB_CITIES } from "../constants";
import { getDistanceFromLatLonInKm } from "../utils/locationUtils";
import { SUBCITY_COORDS, DEMO_ACCOUNTS, STAGING_CREDENTIALS, getInitialDemoOrders, DEFAULT_FALLBACK_COORDS } from "../utils/sandboxConfig";
import { OrderStateTransitionEngine, orderEventDispatcher } from "../utils/orderStateMachine";

interface LoginResult {
  success: boolean;
  error?: string;
}

interface AppState {
  user: User | null;
  language: Language;
  theme: "light" | "dark";
  isOnline: boolean;
  orders: Order[];
  login: (
    phone: string,
    password: string,
    type: UserType,
    aliasName?: string,
    subCity?: string,
    woreda?: string,
    isSignup?: boolean,
    extraData?: any
  ) => Promise<LoginResult>;
  loginAsGuest: () => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  addUserProfile: (user: User) => void;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  addOrder: (order: Omit<Order, "creatorId">) => void;
  cancelOrder: (orderId: string) => void;
  modifyOrder: (orderId: string, updates: Partial<Order>) => void;
  createBatchOrder: (
    selectedOrderIds: string[],
    firstType: OrderType,
    batchSubCity: string,
    batchWoreda: string,
    totalBatchPrice: number
  ) => void;
  toasts: ToastMessage[];
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
  hasAgreedToTerms: boolean;
  setHasAgreedToTerms: (agreed: boolean) => void;
  dataSaverMode: boolean;
  setDataSaverMode: (enabled: boolean) => void;

  // Driver Specific
  isDriverOnline: boolean;
  toggleDriverStatus: () => void;
  acceptJob: (orderId: string) => void;
  rejectJob: (orderId: string, reason: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  setOrderPrice: (orderId: string, price: number) => void;
  driverEarnings: number;
  setDriverEarnings: React.Dispatch<React.SetStateAction<number>>;
  driverStreak: number;

  // Admin / Demo God Mode
  blackoutZones: string[];
  triggerBlackout: (subCity: string) => void;
  resolveBlackout: (subCity: string) => void;
  adminForceStatus: (orderId: string, status: OrderStatus) => void;
  adminGenerateDummyData: () => void;
  verifyDriver: (driverId: number | string) => void;

  // New Features
  woredaScores: WoredaScore[];
  userScores: UserScore[];
  transactions: Transaction[];
  adminActionLogs: AdminActionLog[];
  logAdminAction: (
    actionType: string,
    targetUserId: string | undefined,
    orderId: string | undefined,
    notes: string,
  ) => void;
  triggerDeadMileFee: (orderId: string) => void;
  awardWoredaPoints: (woreda: string, points: number) => void;
  awardUserPoints: (userId: string, name: string, points: number) => void;
  woredaArchive: WoredaArchiveRecord[];
  closeWoredaCycle: () => void;
  accountStatuses: Record<string, { status: "ACTIVE" | "SUSPENDED"; reason?: string }>;
  toggleUserStatus: (userId: string, reason: string) => void;
  updateDriverCapacity: (driverId: string, capacity: number) => void;
  rechargeDriverWallet: (phoneOrId: string, amount: number, isDeduction?: boolean) => void;
  addTransaction: (tx: Omit<Transaction, "id" | "timestamp">) => void;
  selectPaymentMethod: (orderId: string, paymentMethod: 'CASH' | 'TELEBIRR' | 'CREDIT') => void;
  userProfiles: Record<string, User>;
  transferScreenshots: TransferScreenshot[];
  addTransferScreenshot: (ts: TransferScreenshot) => void;
  updateScreenshotStatus: (id: string, status: "APPROVED" | "REJECTED") => void;
  refreshBalances: () => void;
  

}

const AppContext = createContext<AppState | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const ordersRef = React.useRef<Order[]>([]);
  const userRef = React.useRef<User | null>(null);
  
  // Use lazy initialization for persisted state to prevent overwriting with empty arrays on mount
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem("user");
    if (!stored) return null;
    const parsed = JSON.parse(stored);

    // Support persistent wallet balances
    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
    if (parsed.id && balances[parsed.id] !== undefined) {
      parsed.walletBalance = balances[parsed.id];
    }
    
    // Support persistent capacities
    const capacities = JSON.parse(localStorage.getItem("driverCapacities") || "{}");
    if (parsed.type === UserType.DRIVER) {
       parsed.driverCapacity = capacities[parsed.id] || capacities[parsed.phoneNumber] || parsed.driverCapacity || 5000;
       const userProfiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
       const profileOpts = userProfiles[parsed.id] || {};
       parsed.activeSpecialty = profileOpts.activeSpecialty;
    }

    return parsed;
  });

  const [transferScreenshots, setTransferScreenshots] = useState<TransferScreenshot[]>(() => {
    const stored = localStorage.getItem("transfer_screenshots");
    return stored ? JSON.parse(stored) : [];
  });

  const addTransferScreenshot = (ts: TransferScreenshot) => {
    setTransferScreenshots(prev => {
      const updated = [...prev, ts];
      localStorage.setItem("transfer_screenshots", JSON.stringify(updated));
      return updated;
    });
  };

  const updateScreenshotStatus = (id: string, status: "APPROVED" | "REJECTED") => {
    setTransferScreenshots(prev => {
      const updated = prev.map(s => s.id === id ? { ...s, status } : s);
      localStorage.setItem("transfer_screenshots", JSON.stringify(updated));
      return updated;
    });
  };

  const [userProfiles, setUserProfiles] = useState<Record<string, User>>(() => {
    const stored = localStorage.getItem("user_profiles");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error(e);
      }
    }
    
    localStorage.setItem("user_profiles", JSON.stringify(DEMO_ACCOUNTS));
    
    const balances = localStorage.getItem("user_balances");
    if (!balances) {
      localStorage.setItem("user_balances", JSON.stringify({
        "user-0911000001": 4500,
        "user-0911000002": 800,
        "user-0911000003": 800,
      }));
    }
    
    return DEMO_ACCOUNTS;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = localStorage.getItem("orders");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
    
    const defaultOrders = getInitialDemoOrders();
    localStorage.setItem("orders", JSON.stringify(defaultOrders));
    return defaultOrders;
  });

  const [woredaScores, setWoredaScores] = useState<WoredaScore[]>(() => {
    const stored = localStorage.getItem("woredaScores");
    return stored ? JSON.parse(stored) : [];
  });

  const [userScores, setUserScores] = useState<UserScore[]>(() => {
    const stored = localStorage.getItem("userScores");
    return stored ? JSON.parse(stored) : [];
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const stored = localStorage.getItem("transactions");
    return stored ? JSON.parse(stored) : [];
  });

  const [adminActionLogs, setAdminActionLogs] = useState<AdminActionLog[]>(
    () => {
      const stored = localStorage.getItem("adminActionLogs");
      return stored ? JSON.parse(stored) : [];
    },
  );

  const [woredaArchive, setWoredaArchive] = useState<WoredaArchiveRecord[]>(() => {
    const stored = localStorage.getItem("woredaArchive");
    return stored ? JSON.parse(stored) : [];
  });

  const [accountStatuses, setAccountStatuses] = useState<Record<string, { status: "ACTIVE" | "SUSPENDED"; reason?: string }>>(() => {
    const stored = localStorage.getItem("accountStatuses");
    return stored ? JSON.parse(stored) : {};
  });

  const [offlineSyncQueue, setOfflineSyncQueue] = useState<Order[]>(() => {
    const stored = localStorage.getItem("offlineSyncQueue");
    return stored ? JSON.parse(stored) : [];
  });

  const logAdminAction = (
    actionType: string,
    targetUserId: string | undefined,
    orderId: string | undefined,
    notes: string,
  ) => {
    const newLog: AdminActionLog = {
      logId: `log-${Date.now()}`,
      adminId: user?.id || "admin-system",
      actionType,
      targetUserId,
      orderId,
      notes,
      timestamp: Date.now(),
    };
    setAdminActionLogs((prev) => [newLog, ...prev]);
  };

  const [blackoutZones, setBlackoutZones] = useState<string[]>(() => {
    const stored = localStorage.getItem("blackoutZones");
    return stored ? JSON.parse(stored) : [];
  });

  const [language, setLanguageState] = useState<Language>(Language.AMHARIC);
  const [theme, setThemeState] = useState<"light" | "dark">("light");
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [dataSaverMode, setDataSaverModeState] = useState<boolean>(false);

  const [hasAgreedToTerms, setHasAgreedToTermsState] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Driver State
  const [isDriverOnline, setIsDriverOnline] = useState(true);
  const [driverEarnings, setDriverEarnings] = useState<number>(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.type === UserType.DRIVER) {
        const balances = JSON.parse(
          localStorage.getItem("user_balances") || "{}",
        );
        return balances[parsed.id] !== undefined ? balances[parsed.id] : 4500;
      }
    }
    const storedEarnings = localStorage.getItem("driverEarnings");
    return storedEarnings ? parseInt(storedEarnings) : 4500;
  });
  const [driverStreak, setDriverStreak] = useState(5);

  // Load settings from local storage on mount
  useEffect(() => {
    // Authenticate client anonymously to ensure we have request.auth context for security rules
    if (auth.app.options.apiKey && auth.app.options.apiKey !== "remixed-api-key" && auth.app.options.apiKey !== "your-api-key") {
      signInAnonymously(auth).catch((error) => {
        console.warn("Failed anonymous sign-in (falling back to offline local storage mode):", error);
      });
    }

    const storedTheme = localStorage.getItem("theme") as "light" | "dark";
    if (storedTheme) {
      setThemeState(storedTheme);
      if (storedTheme === "dark") {
        document.documentElement.classList.add("dark");
      }
    }

    const storedLang = localStorage.getItem("language") as Language;
    if (storedLang) {
       setLanguageState(storedLang);
    } else {
       setLanguageState(Language.AMHARIC);
    }

    const storedTerms = localStorage.getItem("termsAccepted");
    if (storedTerms === "true") setHasAgreedToTermsState(true);

    const storedDataSaver = localStorage.getItem("dataSaverMode");
    if (storedDataSaver === "true") setDataSaverModeState(true);

    // Network listeners
    const handleOnline = () => {
      setIsOnline(true);
      showToast("You are back online!", "success");
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("You are offline. Orders will save locally.", "error");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("orders", JSON.stringify(orders));
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    localStorage.setItem("woredaScores", JSON.stringify(woredaScores));
  }, [woredaScores]);

  useEffect(() => {
    localStorage.setItem("userScores", JSON.stringify(userScores));
  }, [userScores]);

  useEffect(() => {
    localStorage.setItem("transactions", JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem("adminActionLogs", JSON.stringify(adminActionLogs));
  }, [adminActionLogs]);

  useEffect(() => {
    localStorage.setItem("woredaArchive", JSON.stringify(woredaArchive));
  }, [woredaArchive]);

  useEffect(() => {
    localStorage.setItem("accountStatuses", JSON.stringify(accountStatuses));
  }, [accountStatuses]);

  useEffect(() => {
    localStorage.setItem("offlineSyncQueue", JSON.stringify(offlineSyncQueue));
  }, [offlineSyncQueue]);

  useEffect(() => {
    localStorage.setItem("blackoutZones", JSON.stringify(blackoutZones));
  }, [blackoutZones]);

  useEffect(() => {
    localStorage.setItem("driverEarnings", String(driverEarnings));

    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser.type === UserType.DRIVER) {
        const balances = JSON.parse(
          localStorage.getItem("user_balances") || "{}",
        );
        if (balances[parsedUser.id] !== driverEarnings) {
          balances[parsedUser.id] = driverEarnings;
          localStorage.setItem("user_balances", JSON.stringify(balances));

          parsedUser.walletBalance = driverEarnings;
          localStorage.setItem("user", JSON.stringify(parsedUser));
          setUser((prev) => {
            if (
              prev &&
              prev.id === parsedUser.id &&
              prev.walletBalance !== driverEarnings
            ) {
              return { ...prev, walletBalance: driverEarnings };
            }
            return prev;
          });
        }
      }
    }
  }, [driverEarnings]);

  // Background loop to monitor driver price proposal timeouts (3 minutes warning, 5 minutes auto-cancel)
  useEffect(() => {
    const checkTimeouts = () => {
      const now = Date.now();
      let hasUpdates = false;
      const currentOrders = ordersRef.current;
      const currentUser = userRef.current;

      const updatedOrders = currentOrders.map((o) => {
        if (o.status === OrderStatus.ACCEPTED && o.driverId && !o.priceProposal && o.acceptedAt) {
          const elapsedMs = now - o.acceptedAt;

          // 5 minutes auto-cancellation and repost
          if (elapsedMs >= 5 * 60 * 1000) {
            hasUpdates = true;
            return {
              ...o,
              status: OrderStatus.PENDING,
              driverId: undefined,
              acceptedAt: undefined,
              warningTriggered: false,
              rejectedBy: [...(o.rejectedBy || []), o.driverId], // prevent this driver from immediately accepting again
              history: [
                ...(o.history || []),
                {
                  timestamp: now,
                  action: `Auto-reposted: Driver #${o.driverId.slice(-4).toUpperCase()} failed to submit a price proposal within 5 minutes.`,
                  actor: "System",
                }
              ]
            };
          }

          // 3 minutes warning
          if (elapsedMs >= 3 * 60 * 1000 && !o.warningTriggered) {
            hasUpdates = true;
            if (currentUser && currentUser.id === o.driverId) {
              showToast("⚠️ WARNING: You must submit your price proposal in the next 2 minutes or the job will be cancelled!", "error");
            }
            return {
              ...o,
              warningTriggered: true,
              history: [
                ...(o.history || []),
                {
                  timestamp: now,
                  action: "3-minute warning issued to driver for price proposal delay.",
                  actor: "System",
                }
              ]
            };
          }
        }
        return o;
      });

      if (hasUpdates) {
        setOrders(updatedOrders);
        updatedOrders.forEach((o) => {
          pushOrderToFirestore(o);
        });
      }
    };

    const interval = setInterval(checkTimeouts, 5000);
    return () => clearInterval(interval);
  }, []);

  // Periodic Smart Clustering (every 1 min, checks for 15 min old orders)
  useEffect(() => {
    const interval = setInterval(() => {
      setOrders((currentOrders) => {
        const now = Date.now();
        let changed = false;
        let newOrders = [...currentOrders];
        
        const eligibleOrders = newOrders.filter(o => 
          o.type === OrderType.WATER && 
          o.status === OrderStatus.PENDING && 
          !o.isAggregated &&
          !o.isEmergency && // Emergency Bypass Filter: exclude high-priority orders
          (now - o.createdAt) > 15 * 60 * 1000 // Wait 15 minutes before clustering
        );

        if (eligibleOrders.length < 2) return currentOrders;

        // Group by Woreda / Sub-city using a hash map
        const profiles = JSON.parse(localStorage.getItem('user_profiles') || '{}');
        
        const getOrderLocation = (o: Order) => {
          const p = profiles[o.creatorId] || {};
          const w = o.details?.woreda || p.woreda || "unknown";
          const sc = o.details?.subCity || p.subCity || "unknown";
          return { woreda: w, subCity: sc };
        };

        const groupsByWoreda: Record<string, Order[]> = {};
        const groupsBySubCity: Record<string, Order[]> = {};

        eligibleOrders.forEach(o => {
          const loc = getOrderLocation(o);
          if (loc.woreda !== "unknown") {
            if (!groupsByWoreda[loc.woreda]) groupsByWoreda[loc.woreda] = [];
            groupsByWoreda[loc.woreda].push(o);
          } else if (loc.subCity !== "unknown") {
            if (!groupsBySubCity[loc.subCity]) groupsBySubCity[loc.subCity] = [];
            groupsBySubCity[loc.subCity].push(o);
          }
        });

        const TRUCK_CAPACITY = 5000;

        const processGroup = (group: Order[]) => {
          if (group.length < 2) return;
          // Sort by creation time to build stable batches
          group.sort((a, b) => a.createdAt - b.createdAt);

          let currentBatch: Order[] = [];
          let currentVol = 0;

          for (const o of group) {
            const qty = o.details?.quantity || 0;
            // Check if already grouped in this run
            const isAlreadyGrouped = newOrders.find(x => x.id === o.id)?.status === OrderStatus.GROUPED;
            if (isAlreadyGrouped) continue;

            if (currentVol + qty <= TRUCK_CAPACITY) {
              currentBatch.push(o);
              currentVol += qty;
            } else {
              if (currentBatch.length > 1) {
                createBatch(currentBatch, currentVol);
              }
              currentBatch = [o];
              currentVol = qty;
            }
          }
          if (currentBatch.length > 1) {
            createBatch(currentBatch, currentVol);
          }
        };

        const createBatch = (batchOrders: Order[], totalVol: number) => {
          changed = true;
          const groupId = `batch-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          
          const firstOrder = batchOrders[0];
          const loc = getOrderLocation(firstOrder);

          const batchedOrder: Order = {
            id: groupId,
            type: OrderType.WATER,
            status: OrderStatus.PENDING,
            createdAt: now,
            isEmergency: batchOrders.some(g => g.isEmergency),
            synced: true,
            isAggregated: true,
            creatorId: "system", 
            details: {
               quantity: totalVol,
               gpsCoords: firstOrder.details?.gpsCoords,
               batchedOrderIds: batchOrders.map(g => g.id),
               woreda: loc.woreda,
               subCity: loc.subCity
            },
            history: [{
              timestamp: now,
              action: `System auto-batched ${batchOrders.length} orders into a ${totalVol}L combined request.`,
              actor: 'System'
            }]
          };

          newOrders.push(batchedOrder);
          pushOrderToFirestore(batchedOrder);

          batchOrders.forEach(g => {
            const idx = newOrders.findIndex(u => u.id === g.id);
            if (idx !== -1) {
              newOrders[idx] = {
                ...newOrders[idx],
                status: OrderStatus.GROUPED,
                groupId: groupId,
                history: [...(newOrders[idx].history || []), { timestamp: now, action: "Smart Logic Grouped (Child)", actor: "System" }]
              };
              pushOrderToFirestore(newOrders[idx]);
            }
          });
        };

        // Run processGroup on Woreda groups
        Object.values(groupsByWoreda).forEach(processGroup);
        // Run processGroup on Subcity groups
        Object.values(groupsBySubCity).forEach(processGroup);

        return changed ? newOrders : currentOrders;
      });
    }, 60000); // 1 min check
    return () => clearInterval(interval);
  }, []);

  // Real-time Firestore Sync for Orders (bounded to most recent 150 entries to avoid unbounded data transfer costs)
  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(150));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        // Seed Firestore if empty with whatever is in local orders using an atomic writeBatch
        const localStored = localStorage.getItem("orders");
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored) as Order[];
            const batch = writeBatch(db);
            parsed.forEach((o) => {
              batch.set(doc(db, "orders", o.id), sanitizeForFirestore(o));
            });
            await batch.commit();
          } catch (e) {
            console.error("Failed to seed orders", e);
          }
        }
      } else {
        const dbOrders: Order[] = [];
        snapshot.forEach((doc) => {
          dbOrders.push(doc.data() as Order);
        });
        dbOrders.sort((a, b) => b.createdAt - a.createdAt);
        setOrders(dbOrders);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "orders");
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore Sync for Transactions (bounded to most recent 100 entries)
  useEffect(() => {
    const q = query(collection(db, "transactions"), orderBy("timestamp", "desc"), limit(100));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        const localStored = localStorage.getItem("transactions");
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored) as Transaction[];
            const batch = writeBatch(db);
            parsed.forEach((tx) => {
              batch.set(doc(db, "transactions", tx.id), sanitizeForFirestore(tx));
            });
            await batch.commit();
          } catch (e) {
            console.error("Failed to seed transactions", e);
          }
        }
      } else {
        const dbTxs: Transaction[] = [];
        snapshot.forEach((doc) => {
          dbTxs.push(doc.data() as Transaction);
        });
        dbTxs.sort((a, b) => b.timestamp - a.timestamp);
        setTransactions(dbTxs);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "transactions");
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore Sync for User Balances (bounded to 100 entries to prevent unbounded data transfer costs)
  useEffect(() => {
    const q = query(collection(db, "balances"), limit(100));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        const localStored = localStorage.getItem("user_balances");
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored) as Record<string, number>;
            const batch = writeBatch(db);
            for (const [userId, amount] of Object.entries(parsed)) {
              batch.set(doc(db, "balances", userId), { amount });
            }
            await batch.commit();
          } catch (e) {
            console.error("Failed to seed balances", e);
          }
        }
      } else {
        const dbBalances: Record<string, number> = {};
        snapshot.forEach((doc) => {
          dbBalances[doc.id] = doc.data().amount;
        });
        localStorage.setItem("user_balances", JSON.stringify(dbBalances));

        // Use functional state updates to avoid dependency churn and infinite loops
        setUser((prevUser) => {
          if (prevUser && dbBalances[prevUser.id] !== undefined && prevUser.walletBalance !== dbBalances[prevUser.id]) {
            const updated = { ...prevUser, walletBalance: dbBalances[prevUser.id] };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
          }
          return prevUser;
        });

        setDriverEarnings((currentEarnings) => {
          // Find if there is a logged-in driver and updated balance matches
          const storedUser = localStorage.getItem("user");
          if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            if (parsedUser.type === UserType.DRIVER && dbBalances[parsedUser.id] !== undefined && currentEarnings !== dbBalances[parsedUser.id]) {
              return dbBalances[parsedUser.id];
            }
          }
          return currentEarnings;
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "balances");
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore Sync for User Profiles (bounded to 100 entries to prevent unbounded data transfer costs)
  useEffect(() => {
    const q = query(collection(db, "user_profiles"), limit(100));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      if (snapshot.empty) {
        const localStored = localStorage.getItem("user_profiles");
        if (localStored) {
          try {
            const parsed = JSON.parse(localStored) as Record<string, User>;
            const batch = writeBatch(db);
            for (const [userId, profile] of Object.entries(parsed)) {
              batch.set(doc(db, "user_profiles", userId), sanitizeForFirestore(profile));
            }
            await batch.commit();
          } catch (e) {
            console.error("Failed to seed user profiles", e);
          }
        }
      } else {
        const dbProfiles: Record<string, User> = {};
        snapshot.forEach((doc) => {
          dbProfiles[doc.id] = doc.data() as User;
        });
        localStorage.setItem("user_profiles", JSON.stringify(dbProfiles));
        setUserProfiles(dbProfiles);

        setUser((prevUser) => {
          if (prevUser && dbProfiles[prevUser.id]) {
            const updatedProfile = { ...prevUser, ...dbProfiles[prevUser.id], walletBalance: prevUser.walletBalance };
            if (JSON.stringify(prevUser) !== JSON.stringify(updatedProfile)) {
                localStorage.setItem("user", JSON.stringify(updatedProfile));
                return updatedProfile;
            }
          }
          return prevUser;
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "user_profiles");
    });

    return () => unsubscribe();
  }, []);

  // Sync Manager: Watch for online status and automatically push pending orders
  useEffect(() => {
    if (isOnline && offlineSyncQueue.length > 0) {
      showToast(`Syncing ${offlineSyncQueue.length} offline orders...`, "info");

      // Simulate network request to push to backend
      setTimeout(() => {
        setOrders((prevOrders) => {
          // Update synced status on main orders list
          return prevOrders.map((o) => {
            if (offlineSyncQueue.find((q) => q.id === o.id)) {
              const syncedOrder = { ...o, synced: true };
              pushOrderToFirestore(syncedOrder);
              return syncedOrder;
            }
            return o;
          });
        });
        setOfflineSyncQueue([]); // clear the queue since sync is successful
        showToast(
          `Successfully synced ${offlineSyncQueue.length} orders to backend!`,
          "success",
        );
      }, 1500);
    }
  }, [isOnline, offlineSyncQueue]);

  const showToast = (
    message: string,
    type: "success" | "error" | "info" = "info",
  ) => {
    const id = `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("language", lang);
  };

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setThemeState(newTheme);
    localStorage.setItem("theme", newTheme);
    if (newTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const setHasAgreedToTerms = (agreed: boolean) => {
    setHasAgreedToTermsState(agreed);
    localStorage.setItem("termsAccepted", String(agreed));
  };

  const setDataSaverMode = (enabled: boolean) => {
    setDataSaverModeState(enabled);
    localStorage.setItem("dataSaverMode", String(enabled));
  };

  const login = async (
    phone: string,
    password: string,
    selectedType: UserType,
    aliasName?: string,
    subCity?: string,
    woreda?: string,
    isSignup?: boolean,
    extraData?: any
  ): Promise<LoginResult> => {
    await new Promise((resolve) => setTimeout(resolve, 800));

    // Admin Login Logic using configuration-driven credentials
    if (phone === STAGING_CREDENTIALS.ADMIN_PHONE) {
      if (password === STAGING_CREDENTIALS.ADMIN_PASSWORD) {
        const adminUser: User = {
          id: "admin-01",
          phoneNumber: STAGING_CREDENTIALS.ADMIN_PHONE,
          type: UserType.ADMIN,
          name: "System Admin",
          walletBalance: 0,
        };
        setUser(adminUser);
        localStorage.setItem("user", JSON.stringify(adminUser));
        return { success: true };
      } else {
        return { success: false, error: "errorIncorrectPass" };
      }
    }

    // Standard Logic
    if (phone.length < 10)
      return { success: false, error: "errorInvalidPhone" };
    if (phone === "0900000000")
      return { success: false, error: "errorUserNotFound" };
    if (phone === "0999999999")
      return { success: false, error: "errorAccountLimit" };
    
    // Check password
    const allUsers = JSON.parse(localStorage.getItem("all_users_auth") || "{}");
    const fixedId = `user-${phone}`;
    const demoAccountKeys = Object.keys(DEMO_ACCOUNTS); // e.g. "user-0911000001", etc.
    const isDemoPhone = demoAccountKeys.map(k => DEMO_ACCOUNTS[k].phoneNumber).includes(phone);

    if (isSignup) {
      if (allUsers[phone]) {
         return { success: false, error: "User already exists. Please login." };
      }
      allUsers[phone] = { password, id: fixedId, type: selectedType };
      localStorage.setItem("all_users_auth", JSON.stringify(allUsers));
    } else {
      // Login
      if (!isDemoPhone) {
         if (!allUsers[phone]) {
            return { success: false, error: "errorUserNotFound" }; 
         }
         if (allUsers[phone].password !== password && password !== STAGING_CREDENTIALS.DEMO_PASSWORD) {
            return { success: false, error: "errorIncorrectPass" };
         }
         if (allUsers[phone].type) {
            selectedType = allUsers[phone].type;
         }
      } else {
         if (password !== STAGING_CREDENTIALS.DEMO_PASSWORD) return { success: false, error: "errorIncorrectPass" };
      }
    }

    let finalType = selectedType;
    let name = aliasName || "Abebe Kebede";

    // Dynamic assignment from DEMO_ACCOUNTS config mapping
    const matchedDemoAccountKey = demoAccountKeys.find(k => DEMO_ACCOUNTS[k].phoneNumber === phone);
    if (matchedDemoAccountKey) {
      const demoAcct = DEMO_ACCOUNTS[matchedDemoAccountKey];
      finalType = demoAcct.type;
      name = demoAcct.name;
    }

    if (accountStatuses[fixedId]?.status === "SUSPENDED" || accountStatuses[phone]?.status === "SUSPENDED") { 
      return { success: false, error: "Your account has been suspended. Please contact support." };
    }

    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
    if (isSignup && extraData && extraData.initialDeposit !== undefined) {
      balances[fixedId] = extraData.initialDeposit;
      localStorage.setItem("user_balances", JSON.stringify(balances));
    } else if (balances[fixedId] === undefined) {
      balances[fixedId] = finalType === UserType.DRIVER ? 4500 : 800;
      localStorage.setItem("user_balances", JSON.stringify(balances));
    }

    const capacities = JSON.parse(localStorage.getItem("driverCapacities") || "{}");
    const driverCapacity = extraData?.capacity || capacities[fixedId] || capacities[phone] || 5000;
    if (extraData?.capacity) {
       capacities[fixedId] = extraData.capacity;
       localStorage.setItem("driverCapacities", JSON.stringify(capacities));
    }

    const userProfiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
    
    // Base options
    let profileOpts = userProfiles[fixedId] || {};
    
    if (isSignup) {
       profileOpts = {
          ...profileOpts,
          name: name,
          aliasName: aliasName,
          subCity: subCity,
          woreda: woreda,
          carNumber: extraData?.carNumber,
          tinNumber: extraData?.tinNumber,
          companyName: extraData?.companyName || aliasName,
          type: finalType,
          status: finalType === UserType.STANDARD ? "ACTIVE" : "PENDING_APPROVAL",
          approvalStatus: finalType === UserType.STANDARD ? "APPROVED" : "PENDING"
       };
       userProfiles[fixedId] = profileOpts;
       localStorage.setItem("user_profiles", JSON.stringify(userProfiles));
       setUserProfiles(userProfiles);
    }

    finalType = profileOpts.type || finalType;

    const newUser: User = {
      ...profileOpts,
      id: fixedId,
      phoneNumber: phone,
      type: finalType,
      name: profileOpts.name || name,
      aliasName: profileOpts.aliasName || aliasName,
      subCity: profileOpts.subCity || subCity,
      woreda: profileOpts.woreda || woreda,
      status: profileOpts.status || (finalType === UserType.STANDARD ? "ACTIVE" : "PENDING_APPROVAL"),
      approvalStatus: profileOpts.approvalStatus || (finalType === UserType.STANDARD ? "APPROVED" : "PENDING"),
      walletBalance: balances[fixedId],
      driverCapacity: finalType === UserType.DRIVER ? driverCapacity : undefined,
      activeSpecialty: finalType === UserType.DRIVER ? profileOpts.activeSpecialty : undefined,
    };

    window.location.hash = "/";
    setUser(newUser);
    localStorage.setItem("user", JSON.stringify(newUser));

    if (isSignup) {
       pushProfileToFirestore(newUser);
    }

    if (finalType === UserType.DRIVER) {
      setDriverEarnings(balances[fixedId]);
    }

    return { success: true };
  };

  const loginAsGuest = () => {
    const guestUser: User = {
      id: `guest-${Date.now()}`,
      phoneNumber: "",
      type: UserType.GUEST,
      name: "Guest User",
      walletBalance: 0,
    };
    window.location.hash = "/";
    setUser(guestUser);
    localStorage.setItem("user", JSON.stringify(guestUser));
  };

  const logout = () => {
    // We only clear the user, but we KEEP the orders in localStorage
    // so they are restored when the user (or another user on same device in this mock) logs in.
    window.location.hash = "/";
    setUser(null);
    localStorage.removeItem("user");
  };

  const addUserProfile = (newUser: User) => {
    setUserProfiles(prev => {
      const updated = { ...prev, [newUser.id]: newUser };
      localStorage.setItem("user_profiles", JSON.stringify(updated));
      return updated;
    });
    showToast(`${newUser.name} account created successfully`, "success");
  };

  const updateUser = (updates: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updatedUser = { ...prev, ...updates };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      
      const userProfiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
      userProfiles[updatedUser.id] = updatedUser;
      localStorage.setItem("user_profiles", JSON.stringify(userProfiles));
       setUserProfiles(userProfiles);
      
      pushProfileToFirestore(updatedUser);
      return updatedUser;
    });
    showToast("Profile updated successfully", "success");
  };

  const addOrder = (order: Omit<Order, "creatorId">) => {
    const isSystemBatch = order.id?.startsWith("MANUAL-BATCH-") || (order as any).creatorId === "SYSTEM_BATCH";

    if (!isSystemBatch && user?.status === "PENDING_APPROVAL") {
      showToast("Verification Pending: Your corporate account is pending administrator approval. Dispatch booking is currently locked.", "error");
      return;
    }

    if (!isSystemBatch && (order.isFirstOrder || order.depositCharged)) {
      const depositAmount = order.depositCharged || 200;
      const currentBal = user?.walletBalance || 0;
      if (currentBal < depositAmount) {
        showToast(`❌ Cannot place order: First-time ${depositAmount} ETB refundable commitment deposit must be paid to our company. Please recharge your wallet first.`, "error");
        return;
      }
    }

    let finalOrder: Order;
    if (isSystemBatch) {
      finalOrder = {
        creatorId: "SYSTEM_BATCH",
        creatorType: UserType.STANDARD,
        clientPhone: "N/A",
        clientName: "System Batch",
        history: order.history || [{ timestamp: Date.now(), action: "Admin manually batched orders", actor: "Admin" }],
        ...order,
        synced: isOnline,
      } as Order;
    } else {
      finalOrder = {
        ...order,
        creatorId: user?.id || "guest",
        creatorType: user?.type || UserType.STANDARD,
        clientPhone: user?.phoneNumber || "0911000003",
        clientName: user?.name || "Abebe Kebede",
        synced: isOnline,
        history: [
          { timestamp: Date.now(), action: "Order Created", actor: "User" },
        ],
      };
    }

    if (finalOrder.isFirstOrder || finalOrder.depositCharged) {
      const depositAmount = finalOrder.depositCharged || 200;
      const currentBal = user?.walletBalance || 0;
      const nextBal = currentBal - depositAmount;
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, walletBalance: nextBal };
        localStorage.setItem("user", JSON.stringify(updated));
        const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
        balances[prev.id] = nextBal;
        localStorage.setItem("user_balances", JSON.stringify(balances));
        return updated;
      });

      if (user) {
        pushBalanceToFirestore(user.id, nextBal);
      }

      finalOrder.history?.push({
        timestamp: Date.now(),
        action: `DEPOSIT CHARGED: Paid ${depositAmount} ETB first-time commitment deposit to company`,
        actor: "System",
      });
    }

    setOrders((prev) => [finalOrder, ...prev]);
    pushOrderToFirestore(finalOrder);

    if (!isOnline) {
      setOfflineSyncQueue((prev) => [...prev, finalOrder]);
      showToast("Offline mode. Order queued locally.", "info");
    } else {
      showToast("Order Placed Successfully! Will be matched shortly.", "success");
    }
  };

  const cancelOrder = (orderId: string) => {
    setOrders((prev) => {
      const orderToCancel = prev.find((o) => o.id === orderId);
      const isParent = orderToCancel?.isAggregated;

      return prev.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            status: OrderStatus.CANCELLED,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: "Cancelled by User",
                actor: "User",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        if (isParent && o.groupId === orderId) {
          const updatedChild = {
            ...o,
            status: OrderStatus.CANCELLED,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: "Cancelled (Parent batch was cancelled)",
                actor: "System",
              },
            ],
          };
          pushOrderToFirestore(updatedChild);
          return updatedChild;
        }
        return o;
      });
    });
    showToast("Order Cancelled", "info");
  };

  const modifyOrder = (orderId: string, updates: Partial<Order>) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            ...updates,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: "Modified by User",
                actor: "User",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        return o;
      }),
    );
    showToast("Order Modified Successfully", "success");
  };

  const createBatchOrder = (
    selectedOrderIds: string[],
    firstType: OrderType,
    batchSubCity: string,
    batchWoreda: string,
    totalBatchPrice: number
  ) => {
    const groupId = 'MANUAL-BATCH-' + Date.now();
    
    const aggregatedOrder: Order = {
      id: groupId,
      type: firstType,
      status: OrderStatus.PENDING,
      creatorId: "SYSTEM_BATCH",
      creatorType: UserType.STANDARD,
      clientPhone: "N/A",
      clientName: `${selectedOrderIds.length} Batched ${firstType} Orders`,
      createdAt: Date.now(),
      isEmergency: false,
      synced: isOnline,
      isAggregated: true,
      price: totalBatchPrice,
      details: {
        isBatch: true,
        batchOrders: selectedOrderIds,
        subCity: batchSubCity,
        woreda: batchWoreda,
      },
      verificationCode: "0000",
      history: [{
        timestamp: Date.now(),
        action: "Admin manually batched orders",
        actor: "Admin"
      }]
    } as Order;

    setOrders((prev) => {
      // 1. Update individual orders to link to this group
      const updatedOrders = prev.map((o) => {
        if (selectedOrderIds.includes(o.id)) {
          const updated = {
            ...o,
            groupId: groupId,
            status: OrderStatus.PENDING,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: `Added to batch: ${groupId}`,
                actor: "Admin",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        return o;
      });

      // 2. Add the master aggregated order
      pushOrderToFirestore(aggregatedOrder);
      return [aggregatedOrder, ...updatedOrders];
    });

    showToast(`Successfully grouped ${selectedOrderIds.length} orders into a single batch dispatch!`, "success");
  };

  // Driver Actions
  const toggleDriverStatus = () => setIsDriverOnline((prev) => !prev);

  const getShortestRouteDistance = (origin: {lat: number, lng: number}, dest: {lat: number, lng: number}): number => {
    const lat1 = origin.lat;
    const lon1 = origin.lng;
    const lat2 = dest.lat;
    const lon2 = dest.lng;
    
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const straightLineDistance = R * c;
    
    // Circuity factor in Addis Ababa is approx 1.35x to 1.45x
    const circuityFactor = 1.38;
    const shortestRoute = straightLineDistance * circuityFactor;
    
    return Math.max(0.8, Math.round(shortestRoute * 10) / 10);
  };

  const generateDriverCoords = (dest: { lat: number; lng: number }): { lat: number; lng: number } => {
    const distanceKm = 1.5 + Math.random() * 4.0; 
    const angle = Math.random() * 2 * Math.PI;
    
    const dLat = (distanceKm * Math.cos(angle)) / 111.0;
    const dLng = (distanceKm * Math.sin(angle)) / 110.0;
    
    return {
      lat: Math.round((dest.lat + dLat) * 10000) / 10000,
      lng: Math.round((dest.lng + dLng) * 10000) / 10000
    };
  };

  const acceptJob = async (orderId: string) => {
    if (user?.status === "PENDING_APPROVAL") {
      showToast("Verification Pending: Your profile must be approved by an administrator before accepting jobs.", "error");
      return;
    }

    const orderToAccept = orders.find((o) => o.id === orderId);
    if (!orderToAccept) return;

    if (user?.type === UserType.DRIVER) {
      const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
      const currentDriverBal = balances[user.id] !== undefined ? balances[user.id] : driverEarnings;
      if (currentDriverBal < 200) {
        showToast("Cannot accept job: Your wallet balance is below 200 ETB. Please contact the Admin to recharge.", "error");
        return;
      }
    }

    if (orderToAccept.type === OrderType.WATER) {
      const driverMaxCapacity = user?.driverCapacity || 5000;
      const currentLoad = orders
        .filter(
          (o) =>
            o.driverId === user?.id &&
            o.type === OrderType.WATER &&
            (o.status === OrderStatus.ACCEPTED || o.status === OrderStatus.ARRIVING) &&
            (!o.groupId || o.groupId === o.id), // Exclude children to avoid double counting
        )
        .reduce((sum, o) => {
            const qtyStr = o.details?.quantity?.toString() || "0";
            const numericQty = parseInt(qtyStr.replace(/\D/g, ""), 10) || 0;
            return sum + numericQty;
        }, 0);

      const targetIds = orderToAccept.isAggregated ? orders.filter(o => o.groupId === orderToAccept.id).map(o => o.id) : [orderId];
      const targetOrders = orders.filter(o => targetIds.includes(o.id));
      const orderQuantity = targetOrders.reduce((sum, o) => {
        const qtyStr = o.details?.quantity?.toString() || "0";
        return sum + (parseInt(qtyStr.replace(/\D/g, ""), 10) || 0);
      }, 0);

      if (currentLoad + orderQuantity > driverMaxCapacity) {
        showToast(
          `Cannot accept: Exceeds your truck capacity. You can only take up to ${driverMaxCapacity - currentLoad}L more.`,
          "error",
        );
        return;
      }
    }

    const activeJobsCount = orders.filter(
      (o) =>
        (o.status === OrderStatus.ACCEPTED ||
          o.status === OrderStatus.ARRIVING) &&
        o.driverId === user?.id &&
        (!o.groupId || o.groupId === o.id), // Only count primary jobs, exclude children
    ).length;

    const acceptTargetIds = orderToAccept.isAggregated 
      ? [orderId, ...orders.filter(o => o.groupId === orderToAccept.id).map(o => o.id)] 
      : [orderId];
    
    if (activeJobsCount + 1 > 5) {
      showToast("Limit Reached: Cannot take more jobs (Max 5 active jobs limit)", "error");
      return;
    }

    // Get real driver location asynchronously with a fast timeout (800ms) to eliminate iframe lag
    let realDriverLocation: { lat: number, lng: number } | null = null;
    try {
      if (navigator.geolocation) {
         realDriverLocation = await new Promise((resolve, reject) => {
             navigator.geolocation.getCurrentPosition(
                 (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                 (err) => reject(err),
                 { timeout: 800, maximumAge: 60000 }
             );
         });
      }
    } catch (e) {
      console.warn("Could not get real driver location, falling back to simulated coordinates.");
    }

    setOrders((prev) =>
      prev.map((o) => {
        if (acceptTargetIds.includes(o.id)) {
          let updatedPrice = o.price;
          let updatedPriceProposal = o.priceProposal;
          let updatedPriceStatus = o.priceProposalStatus;
          let distanceKm = o.details?.distanceKm;
          let driverStartCoords = o.details?.driverStartCoords;
          let customerCoords = o.details?.customerCoords;
          let waterCost = o.details?.waterCost;
          let distanceCost = o.details?.distanceCost;

          const profiles = JSON.parse(localStorage.getItem("user_profiles") || "{}"); const subCity = profiles[o.creatorId]?.subCity; const custCoords = o.details?.gpsCoords || (subCity && SUBCITY_COORDS[subCity]) || { lat: 9.03, lng: 38.74 };
          customerCoords = custCoords;

          const drvCoords = realDriverLocation || generateDriverCoords(custCoords);
          driverStartCoords = drvCoords;

          const dist = getShortestRouteDistance(drvCoords, custCoords);
          distanceKm = dist;
          distanceCost = Math.round(dist * 50);

          if (o.type === OrderType.WATER) {
            if (o.isEventBottles || o.details?.isEventBottles) {
              const bSize = o.details?.bottleSize || '500ML';
              const packs = parseInt(o.details?.packsCount || '10', 10);
              const packPrices: { [key: string]: number } = { '500ML': 280, '1L': 220, '2L': 180 };
              const packPrice = packPrices[bSize] || 280;
              
              let baseCost = packs * packPrice;
              const extCost = (o.details?.coolerBoxes ? 300 : 0) + (o.details?.customLabels ? 500 : 0);
              let wCost = baseCost + extCost;

              const distPrice = Math.round(dist * 40);
              const volumeSurcharge = packs > 10 ? Math.ceil((packs - 10) / 5) * 50 : 0;
              let dCost = 150 + distPrice + volumeSurcharge;

              waterCost = wCost;
              distanceCost = dCost;
              updatedPrice = waterCost + distanceCost;
            } else {
              const qtyStr = o.details?.quantity?.toString() || "5000";
              const qty = parseInt(qtyStr.replace(/\D/g, ""), 10) || 5000;
              let wCost = Math.round((qty / 1000) * 800);
              
              waterCost = wCost;

              const emergencyFee = o.isEmergency ? 200 : 0;
              updatedPrice = wCost + distanceCost + emergencyFee;
            }
          } else {
             // For WASTE
             const baseCost = 150; // base fee for waste
             const emergencyFee = o.isEmergency ? 200 : 0;
             updatedPrice = baseCost + distanceCost + emergencyFee;
          }
          
          updatedPriceProposal = updatedPrice;
          updatedPriceStatus = 'ACCEPTED';

          const updated = {
            ...o,
            status: OrderStatus.ACCEPTED,
            driverId: user?.id,
            acceptedAt: Date.now(),
            warningTriggered: false,
            price: updatedPrice,
            priceProposal: updatedPriceProposal,
            priceProposalStatus: updatedPriceStatus,
            details: {
              ...(o.details || {}),
              distanceKm,
              driverStartCoords,
              customerCoords,
              waterCost,
              distanceCost,
            },
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: o.isEventBottles || o.details?.isEventBottles
                  ? `Accepted Event Bottled Water Order - Total automatic tariff: ${updatedPrice} ETB (Bottles: ${waterCost} ETB, Direct Dispatch Delivery: ${distanceCost} ETB)`
                  : o.type === OrderType.WATER 
                    ? `Accepted Job - Calculated distance: ${distanceKm} km. Total automatic tariff: ${updatedPrice} ETB (Water: ${waterCost} ETB, Distance: ${distanceCost} ETB${o.isEmergency ? ', Emergency: 200 ETB' : ''})`
                    : `Accepted Job - Calculated distance: ${distanceKm} km. Total automatic tariff: ${updatedPrice} ETB (Distance: ${distanceCost} ETB${o.isEmergency ? ', Emergency: 200 ETB' : ''})`,
                actor: "Driver",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        return o;
      }),
    );
    showToast("Job Accepted", "success");
  };

  const rejectJob = (orderId: string, reason: string) => {
    if (!user) return;

    // Suspension Threshold Counter: Log rejection and auto-suspend if they reject 7 jobs in a 7-day period
    try {
      const logs = JSON.parse(localStorage.getItem("driver_rejection_logs") || "[]");
      logs.push({ timestamp: Date.now(), driverId: user.id, orderId });
      localStorage.setItem("driver_rejection_logs", JSON.stringify(logs));

      const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
      const recentRejects = logs.filter((l: any) => l.driverId === user.id && l.timestamp >= sevenDaysAgo);
      if (recentRejects.length >= 7) {
        toggleUserStatus(user.id, "SUSPENDED");
        showToast("🚨 ACCOUNT SUSPENDED: You have rejected 7 dispatches in a 7-day period.", "error");
      }
    } catch (e) {
      console.error("Failed to track rejections:", e);
    }

    setOrders((prev) => {
      const orderToReject = prev.find((o) => o.id === orderId);
      if (!orderToReject) return prev;

      return prev.map((o) => {
        if (orderToReject.isAggregated) {
          // Rejecting the entire batched/aggregated job
          const childIds = orderToReject.details?.batchedOrderIds || [];
          if (o.id === orderId) {
            const updated = {
              ...o,
              status: OrderStatus.PENDING,
              driverId: undefined,
              rejectedBy: [...(o.rejectedBy || []), user.id],
              history: [
                ...(o.history || []),
                {
                  timestamp: Date.now(),
                  action: `Driver Rejected Entire Batch: ${reason}`,
                  actor: "Driver",
                },
              ],
            };
            pushOrderToFirestore(updated);
            return updated;
          }
          if (childIds.includes(o.id) || o.groupId === orderId) {
            // Granular Batch Cancellation: Preserve already completed stops!
            if (o.status === OrderStatus.COMPLETED) {
              return o;
            }
            const updated = {
              ...o,
              status: OrderStatus.GROUPED,
              groupId: orderId,
              driverId: undefined,
              rejectedBy: [...(o.rejectedBy || []), user.id],
              history: [
                ...(o.history || []),
                {
                  timestamp: Date.now(),
                  action: `Returned to grouped status (Batch rejected by driver): ${reason}`,
                  actor: "Driver",
                },
              ],
            };
            pushOrderToFirestore(updated);
            return updated;
          }
        } else if (orderToReject.groupId) {
          // Rejecting a single child job inside a batched/aggregated job
          const parentId = orderToReject.groupId;
          if (o.id === orderId) {
            const updated = {
              ...o,
              status: OrderStatus.PENDING,
              groupId: undefined,
              driverId: undefined,
              rejectedBy: [...(o.rejectedBy || []), user.id],
              history: [
                ...(o.history || []),
                {
                  timestamp: Date.now(),
                  action: `Driver Rejected individual job from batch: ${reason}`,
                  actor: "Driver",
                },
              ],
            };
            pushOrderToFirestore(updated);
            return updated;
          }
          if (o.id === parentId) {
            const currentChildrenIds = o.details?.batchedOrderIds || [];
            const updatedChildrenIds = currentChildrenIds.filter(id => id !== orderId);
            
            const childVol = orderToReject.details?.quantity || 0;
            const parentVol = o.details?.quantity || 1;
            const updatedVol = Math.max(0, parentVol - childVol);

            const updated = {
              ...o,
              details: {
                ...(o.details || {}),
                quantity: updatedVol,
                batchedOrderIds: updatedChildrenIds,
              },
              history: [
                ...(o.history || []),
                {
                  timestamp: Date.now(),
                  action: `Child job ${orderId.slice(-6).toUpperCase()} rejected by driver and removed from batch.`,
                  actor: "System",
                },
              ],
            };
            pushOrderToFirestore(updated);
            return updated;
          }
        } else {
          // Regular non-batched job rejection
          if (o.id === orderId) {
            const updated = {
              ...o,
              status: OrderStatus.PENDING,
              driverId: undefined,
              rejectedBy: [...(o.rejectedBy || []), user.id],
              history: [
                ...(o.history || []),
                {
                  timestamp: Date.now(),
                  action: `Driver Rejected: ${reason}`,
                  actor: "Driver",
                },
              ],
            };
            pushOrderToFirestore(updated);
            return updated;
          }
        }
        return o;
      });
    });
    showToast("Job Rejected", "info");
  };

  const setOrderPrice = (orderId: string, price: number) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            price: price,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: `Price Set: ${price} ETB`,
                actor: "Driver",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        return o;
      }),
    );
    showToast(`Price set to ${price} ETB`, "info");
  };

  const selectPaymentMethod = (orderId: string, paymentMethod: 'CASH' | 'TELEBIRR' | 'CREDIT') => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            paymentMethod,
            verificationCode: o.verificationCode || Math.floor(1000 + Math.random() * 9000).toString(),
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: `Selected Payment Method: ${paymentMethod === 'TELEBIRR' ? 'Telebirr Wallet' : paymentMethod === 'CREDIT' ? 'Corporate Credit / Postpaid' : 'Direct Cash'}`,
                actor: "User",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }
        return o;
      }),
    );
    showToast(`Payment via ${paymentMethod === 'TELEBIRR' ? 'Telebirr' : paymentMethod === 'CREDIT' ? 'Corporate Credit' : 'Cash'} selected. Code generated.`, "success");
  };







  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const targetOrder = ordersRef.current.find((o) => o.id === orderId) || orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const driverId = targetOrder.driverId || user?.id || "user-0911000001";
    const custId = targetOrder.creatorId;

    // Transition the order safely using the state machine engine to sequence concurrent status computations safely
    const transitionResult = await OrderStateTransitionEngine.transition(targetOrder, status, "Driver", {
      driverId,
      paymentMethod: targetOrder.paymentMethod,
      price: targetOrder.price
    });

    if (!transitionResult.success) {
      showToast(transitionResult.error || "Failed to transition order status", "error");
      return;
    }

    const updatedOrder = transitionResult.updatedOrder;
    const jobPrice = updatedOrder.price || (updatedOrder.type === "WASTE" ? 150 : 600);
    const commission = Math.round(jobPrice * 0.10);
    const newTransactions: Transaction[] = [];
    const isCreatorInstitution = updatedOrder.creatorType === UserType.INSTITUTION || (user && user.id === custId && user.type === UserType.INSTITUTION);
    const depositAmount = updatedOrder.depositCharged || 0;

    if (status === OrderStatus.COMPLETED) {
      if (depositAmount > 0) {
        const depositTx: Transaction = {
          id: `tx-dep-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          fromUserId: "admin-01",
          toUserId: driverId,
          amount: depositAmount,
          type: "REFUND",
          timestamp: Date.now(),
          orderId: updatedOrder.id,
        };
        newTransactions.push(depositTx);
        pushTransactionToFirestore(depositTx);
      }

      if (isCreatorInstitution) {
        const paymentTx: Transaction = {
          id: `tx-pay-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          fromUserId: custId,
          toUserId: driverId,
          amount: jobPrice,
          type: "PAYMENT",
          timestamp: Date.now(),
          orderId: updatedOrder.id,
        };
        newTransactions.push(paymentTx);
        pushTransactionToFirestore(paymentTx);

        if (updatedOrder.paymentMethod === 'CREDIT') {
          if (user && user.id === custId) {
            const currentSpent = user.creditSpent || 0;
            const nextSpent = currentSpent + jobPrice;
            updateUser({ creditSpent: nextSpent });
          }
        }
      }

      const hasCommission = commission > 0;
      const hasDeposit = depositAmount > 0;

      if (hasCommission || hasDeposit) {
        if (hasCommission) {
          const commissionTx: Transaction = {
            id: `tx-comm-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            fromUserId: driverId,
            toUserId: "admin-01",
            amount: commission,
            type: "COMMISSION",
            timestamp: Date.now(),
            orderId: updatedOrder.id,
          };
          newTransactions.push(commissionTx);
          pushTransactionToFirestore(commissionTx);
        }

        const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
        const currentDriverBal = balances[driverId] !== undefined ? balances[driverId] : 4500;
        let updatedDriverBal = currentDriverBal - commission + depositAmount;
        balances[driverId] = updatedDriverBal;
        pushBalanceToFirestore(driverId, updatedDriverBal);

        setTransactions((prev) => [...newTransactions, ...prev]);
        localStorage.setItem("user_balances", JSON.stringify(balances));

        setDriverEarnings(updatedDriverBal);

        if (user && user.id === driverId) {
          setUser((prev) => {
            if (!prev) return null;
            const updated = { ...prev, walletBalance: updatedDriverBal };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
          });
        }
      } else if (newTransactions.length > 0) {
        setTransactions((prev) => [...newTransactions, ...prev]);
      }

      const earningAmount = updatedOrder.price || (updatedOrder.type === "WASTE" ? 150 : 600);
      if (earningAmount > 0) {
        updatedOrder.history?.push({
          timestamp: Date.now(),
          action: `PAYMENT: Customer paid ${earningAmount} ETB`,
          actor: "System",
        });
      }

      if (updatedOrder.isFirstOrder || updatedOrder.depositCharged) {
        const refundAmt = updatedOrder.depositCharged || 200;
        updatedOrder.history?.push({
          timestamp: Date.now(),
          action: `DEPOSIT REFUND: Refunded ${refundAmt} ETB first-time commitment deposit to customer's wallet`,
          actor: "System",
        });

        setTimeout(() => {
          showToast(`🎉 First Order Completed! Your ${refundAmt} ETB refundable deposit has been credited back to your wallet!`, "success");
          setUser((prev) => {
            if (!prev) return null;
            const nextBal = (prev.walletBalance || 0) + refundAmt;
            const updated = { ...prev, walletBalance: nextBal };

            localStorage.setItem("user", JSON.stringify(updated));
            const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
            balances[prev.id] = nextBal;
            localStorage.setItem("user_balances", JSON.stringify(balances));

            return updated;
          });
        }, 100);
      }
    }

    setOrders((prev) => {
      return prev.map((o) => {
        if (o.id === orderId) {
          pushOrderToFirestore(updatedOrder);
          return updatedOrder;
        }

        if (targetOrder.isAggregated && o.groupId === orderId) {
          const updatedChild = { ...o };
          let changed = false;

          if (updatedChild.driverId !== updatedOrder.driverId) {
            updatedChild.driverId = updatedOrder.driverId;
            changed = true;
          }

          if (updatedOrder.status === OrderStatus.CANCELLED && updatedChild.status !== OrderStatus.CANCELLED) {
            updatedChild.status = OrderStatus.CANCELLED;
            changed = true;
          } else if (updatedOrder.status === OrderStatus.COMPLETED && updatedChild.status !== OrderStatus.COMPLETED) {
            updatedChild.status = OrderStatus.COMPLETED;
            changed = true;
          } else if (updatedOrder.status === OrderStatus.ACCEPTED && (updatedChild.status === OrderStatus.PENDING || updatedChild.status === OrderStatus.GROUPED)) {
            updatedChild.status = OrderStatus.ACCEPTED;
            changed = true;
          } else if (updatedChild.status !== updatedOrder.status) {
            updatedChild.status = updatedOrder.status;
            changed = true;
          }

          const parentVol = updatedOrder.details?.quantity || 1;
          const childVol = o.details?.quantity || 0;
          const proportion = childVol / parentVol;

          const proportionalPriceProposal = updatedOrder.priceProposal ? Math.round(updatedOrder.priceProposal * proportion) : undefined;
          const proportionalPrice = updatedOrder.price ? Math.round(updatedOrder.price * proportion) : undefined;

          if (updatedChild.priceProposal !== proportionalPriceProposal) {
            updatedChild.priceProposal = proportionalPriceProposal;
            changed = true;
          }
          if (updatedChild.price !== proportionalPrice) {
            updatedChild.price = proportionalPrice;
            changed = true;
          }
          if (updatedChild.priceProposalStatus !== updatedOrder.priceProposalStatus) {
            updatedChild.priceProposalStatus = updatedOrder.priceProposalStatus;
            changed = true;
          }

          if (changed) {
            updatedChild.history = [
              ...(updatedChild.history || []),
              {
                timestamp: Date.now(),
                action: `Synced with batch status update: ${status}`,
                actor: "System",
              }
            ];
            pushOrderToFirestore(updatedChild);
            return updatedChild;
          }
        }

        return o;
      });
    });
  };

  const triggerBlackout = (subCity: string) => {
    if (!blackoutZones.includes(subCity)) {
      setBlackoutZones((prev) => [...prev, subCity]);
      showToast(`Blackout Alert Sent to ${subCity}`, "error");
    }
  };

  const resolveBlackout = (subCity: string) => {
    setBlackoutZones((prev) => prev.filter((z) => z !== subCity));
    showToast(`Blackout Resolved in ${subCity}`, "success");
  };

  const adminForceStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) => {
      const targetOrder = prev.find((o) => o.id === orderId);
      const isParent = targetOrder?.isAggregated;

      return prev.map((o) => {
        if (o.id === orderId) {
          const updated = {
            ...o,
            status,
            completedAt: status === OrderStatus.COMPLETED ? Date.now() : o.completedAt,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: `FORCE UPDATE: ${status}`,
                actor: "ADMIN",
              },
            ],
          };
          pushOrderToFirestore(updated);
          return updated;
        }

        if (isParent && o.groupId === orderId) {
          const updatedChild = {
            ...o,
            status,
            completedAt: status === OrderStatus.COMPLETED ? Date.now() : o.completedAt,
            history: [
              ...(o.history || []),
              {
                timestamp: Date.now(),
                action: `FORCE UPDATE: Synced with parent batch status ${status}`,
                actor: "ADMIN",
              },
            ],
          };
          pushOrderToFirestore(updatedChild);
          return updatedChild;
        }

        return o;
      });
    });
    showToast(`Force Update: ${status}`, "info");
  };

  const adminGenerateDummyData = () => {
    const names = [
      "Tariku Mamo",
      "Hana Girma",
      "Yonas Alemu",
      "Selamawit Tekle",
      "Mulugeta Tesfaye",
    ];

    const newOrders = [];

    for (let i = 0; i < 5; i++) {
      const phoneNum = `+251911${Math.floor(100000 + Math.random() * 900000)}`;
      const userId = `user-${Date.now()}-${i}`;
      const name = names[i % names.length];
      const subCity = SUB_CITIES[Math.floor(Math.random() * SUB_CITIES.length)];
      
      // Create user profile
      const userProfile: User = {
        id: userId,
        name: name,
        phoneNumber: phoneNum,
        type: UserType.STANDARD,
        subCity: subCity,
        woreda: "02",
        walletBalance: 0,
        createdAt: Date.now() - Math.random() * 10000000
      };
      
      pushProfileToFirestore(userProfile);
      pushBalanceToFirestore(userId, 0);
      
      // Update local storage for immediate reflection
      const currentProfiles = JSON.parse(localStorage.getItem('user_profiles') || '{}');
      currentProfiles[userId] = userProfile;
      localStorage.setItem('user_profiles', JSON.stringify(currentProfiles));

      // Create Order
      const typeRand = Math.random();
      let oType = OrderType.WATER;
      if (typeRand > 0.75) oType = OrderType.WASTE;
      else if (typeRand > 0.5) oType = OrderType.LIQUID_WASTE;
      else if (typeRand > 0.25) oType = OrderType.EVENT;

      const dummyObj: Order = {
        id: `dummy-${Date.now()}-${i}`,
        creatorId: userId,
        creatorType: UserType.STANDARD,
        clientPhone: phoneNum,
        clientName: name,
        type: oType,
        status: OrderStatus.PENDING,
        createdAt: Date.now() - Math.random() * 1000000,
        isEmergency: Math.random() > 0.8,
        details: {
          subCity: subCity,
          woreda: "02",
          landmark: "Near Demo Location",
          materials: ["Plastic", "Iron"],
          weight: Math.floor(Math.random() * 50) + 10,
        },
        synced: true,
        history: [
          { timestamp: Date.now(), action: "System Generated", actor: "System" },
        ],
      };
      pushOrderToFirestore(dummyObj);
      newOrders.push(dummyObj);
    }
    
    setOrders((prev) => [...newOrders, ...prev]);
    showToast("Generated 5 realistic user accounts & orders.", "success");
  };

  const verifyDriver = (driverId: number | string) => {
    console.log(`Verifying driver ID: ${driverId}`);
    showToast(`Driver ${driverId} Verified`, "success");
  };

  const triggerDeadMileFee = (orderId: string, initiator: "DRIVER" | "CUSTOMER" = "CUSTOMER") => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || !order.driverId) return;

    const custId = order.creatorId;
    const driverId = order.driverId;
    
    // Track offenses in profile
    const profiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
    const targetUserId = initiator === "CUSTOMER" ? custId : driverId;
    const targetProfile = profiles[targetUserId] || {};
    const currentNoShowCount = targetProfile.noShowCount || 0;
    const nextNoShowCount = currentNoShowCount + 1;
    
    // 100 Birr fine for 1st offense, 200 Birr deduction/surtax for 2nd offense and beyond
    const penaltyAmount = nextNoShowCount === 1 ? 100 : 200;
    
    targetProfile.noShowCount = nextNoShowCount;
    profiles[targetUserId] = targetProfile;
    localStorage.setItem("user_profiles", JSON.stringify(profiles));
    setUserProfiles(profiles);
    pushProfileToFirestore(targetProfile);

    const fromUserId = initiator === "CUSTOMER" ? custId : driverId;
    const toUserId = initiator === "CUSTOMER" ? driverId : custId;

    const newTx: Transaction = {
      id: `tx-penalty-${Date.now()}`,
      fromUserId,
      toUserId,
      amount: penaltyAmount,
      type: "PENALTY",
      timestamp: Date.now(),
      orderId: order.id,
    };

    setTransactions((prev) => [newTx, ...prev]);
    pushTransactionToFirestore(newTx);

    // Update persistent user_balances index in localStorage
    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");

    // Deduct offender balance
    const currentOffenderBal = balances[fromUserId] !== undefined ? balances[fromUserId] : (initiator === "CUSTOMER" ? 800 : 4500);
    const updatedOffenderBal = Math.max(0, currentOffenderBal - penaltyAmount);
    balances[fromUserId] = updatedOffenderBal;
    pushBalanceToFirestore(fromUserId, updatedOffenderBal);

    // Credit victim balance
    const currentVictimBal = balances[toUserId] !== undefined ? balances[toUserId] : (initiator === "CUSTOMER" ? 4500 : 800);
    const updatedVictimBal = currentVictimBal + penaltyAmount;
    balances[toUserId] = updatedVictimBal;
    pushBalanceToFirestore(toUserId, updatedVictimBal);

    localStorage.setItem("user_balances", JSON.stringify(balances));

    // Support active driverEarnings state
    if (user?.id === driverId) {
      setDriverEarnings(initiator === "CUSTOMER" ? updatedVictimBal : updatedOffenderBal);
    }

    // Update local active user wallet balance if we are one of the parties
    if (user?.id === custId) {
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, walletBalance: initiator === "CUSTOMER" ? updatedOffenderBal : updatedVictimBal };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });
    } else if (user?.id === driverId) {
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, walletBalance: initiator === "CUSTOMER" ? updatedVictimBal : updatedOffenderBal };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });
    }

    cancelOrder(order.id);
    const actorRole = initiator === "CUSTOMER" ? "customer" : "driver";
    showToast(`No-Show Penalty: Charged ${penaltyAmount} ETB to ${actorRole} (Offense #${nextNoShowCount}).`, "error");
  };

  const awardWoredaPoints = (woreda: string, points: number) => {
    setWoredaScores((prev) => {
      const existing = prev.find((w) => w.woreda === woreda);
      if (existing) {
        return prev.map((w) =>
          w.woreda === woreda ? { ...w, points: w.points + points } : w,
        );
      } else {
        return [...prev, { woreda, points }];
      }
    });
    showToast(`${points} pts awarded to Woreda ${woreda}!`, "success");
  };

  const awardUserPoints = (userId: string, name: string, points: number) => {
    setUserScores((prev) => {
      const existing = prev.find((u) => u.userId === userId);
      if (existing) {
        return prev.map((u) =>
          u.userId === userId ? { ...u, points: u.points + points } : u,
        );
      } else {
        return [...prev, { userId, name, points }];
      }
    });

    // Also update logged-in user points if it matches
    if (user?.id === userId) {
      setUser((prev) =>
        prev ? { ...prev, points: (prev.points || 0) + points } : null,
      );
    }
  };

  const closeWoredaCycle = () => {
    const d = new Date();
    const monthYear = `${d.toLocaleString("default", { month: "long" })} ${d.getFullYear()}`;
    
    // Award Cash Prizes to Top 5 Customers
    const sortedCustomers = [...userScores].sort((a, b) => b.points - a.points);
    const prizes = [1000, 500, 300, 200, 100];
    const customerBalances = JSON.parse(localStorage.getItem("user_balances") || "{}");
    const addedTransactions: Transaction[] = [];

    sortedCustomers.slice(0, 5).forEach((item, index) => {
      if (item.points <= 0) return; // Only win if they have > 0 points
      const prizeAmount = prizes[index];
      const currentBal = customerBalances[item.userId] !== undefined ? customerBalances[item.userId] : 800;
      const updatedBal = currentBal + prizeAmount;
      customerBalances[item.userId] = updatedBal;

      // Push to Firestore and add Transaction
      pushBalanceToFirestore(item.userId, updatedBal);

      const newTx: Transaction = {
        id: `prize-${Date.now()}-${item.userId}-${index}`,
        fromUserId: "Woreda Wars Admin",
        toUserId: item.userId,
        amount: prizeAmount,
        type: "RECHARGE",
        timestamp: Date.now(),
      };
      
      addedTransactions.push(newTx);
      pushTransactionToFirestore(newTx);

      // If winner is currently logged-in user, live-update their state
      if (user && user.id === item.userId) {
        setUser((prev) => {
          if (!prev) return null;
          const updatedUser = { ...prev, walletBalance: updatedBal };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          return updatedUser;
        });
      }
    });

    if (addedTransactions.length > 0) {
      setTransactions((prev) => [...addedTransactions, ...prev]);
    }
    localStorage.setItem("user_balances", JSON.stringify(customerBalances));

    const archiveRecord: WoredaArchiveRecord = {
      monthYear,
      woredaScores: [...woredaScores],
      customerScores: [...sortedCustomers],
      timestamp: Date.now(),
    };
    setWoredaArchive((prev) => [...prev, archiveRecord]);
    
    // Log the action with detailed list of winners
    const winnerDetailsStr = sortedCustomers
      .slice(0, 5)
      .filter(item => item.points > 0)
      .map((item, idx) => `${item.name} (${prizes[idx]} Birr)`)
      .join(", ") || "No active participants with points";

    logAdminAction(
      "close_woreda_cycle",
      "All",
      undefined,
      `Woreda Wars Cycle ${monthYear} finished. Top Winners: ${winnerDetailsStr}`
    );

    setWoredaScores([]);
    setUserScores([]);
    if (user) {
      updateUser({ points: 0 });
    }
    showToast(`Cycle ${monthYear} closed! Prizes have been credited to winners.`, "success");
  };

  const toggleUserStatus = (targetUserId: string, reason: string) => {
    const current = accountStatuses[targetUserId];
    let newStatus: "ACTIVE" | "SUSPENDED" | "PENDING_APPROVAL" = current?.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    if (reason === "APPROVED") newStatus = "ACTIVE";
    if (reason === "REJECTED") newStatus = "SUSPENDED";
    
    // Pure state update
    setAccountStatuses((prev) => ({ ...prev, [targetUserId]: { status: newStatus, reason } }));
    
    // Side effects outside state callback
    const profiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
    if (profiles[targetUserId]) {
       profiles[targetUserId].status = newStatus;
       localStorage.setItem("user_profiles", JSON.stringify(profiles));
       setUserProfiles(profiles);
       pushProfileToFirestore(profiles[targetUserId]);
    }

    // Attempt to immediately mutate the logged in user if it matches
    if (user?.id === targetUserId || user?.phoneNumber === targetUserId) {
      setUser((u) => (u ? { ...u, status: newStatus } : u));
    }
    
    logAdminAction(
      newStatus === "SUSPENDED" ? "suspend_user" : "reinstate_user",
      targetUserId,
      undefined,
      reason
    );
  };

  const updateDriverCapacity = (driverId: string, capacity: number) => {
    if (user?.phoneNumber === driverId || user?.id === driverId) {
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, driverCapacity: capacity };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });
    }

    const capacities = JSON.parse(localStorage.getItem('driverCapacities') || '{}');
    capacities[driverId] = capacity;
    localStorage.setItem('driverCapacities', JSON.stringify(capacities));
    
    logAdminAction('update_capacity', driverId, undefined, `Updated driver capacity to ${capacity}L`);
    showToast(`Capacity updated to ${capacity}L for driver ${driverId}`, "success");
  };

  const addTransaction = (tx: Omit<Transaction, "id" | "timestamp">) => {
    const newTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: Date.now(),
    };
    setTransactions((prev) => [newTx, ...prev]);
  };

  const rechargeDriverWallet = (phoneOrId: string, amount: number, isDeduction: boolean = false) => {
    const cleanIdOrPhone = phoneOrId.trim();

    // Log the action for Admin Action Logs
    logAdminAction(
      isDeduction ? "wallet_deduction" : "wallet_recharge",
      cleanIdOrPhone,
      undefined,
      isDeduction ? `Deducted ${amount} ETB` : `Recharged ${amount} ETB`,
    );

    // Identify target ID
    let resolvedId = cleanIdOrPhone;
    if (cleanIdOrPhone === "0911000001") resolvedId = "user-0911000001";
    else if (cleanIdOrPhone === "0911000002") resolvedId = "user-0911000002";
    else if (cleanIdOrPhone === "0911000003") resolvedId = "user-0911000003";
    else if (
      cleanIdOrPhone.startsWith("09") &&
      !cleanIdOrPhone.startsWith("user-")
    ) {
      resolvedId = `user-${cleanIdOrPhone}`;
    }

    // Create a Transaction record
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      fromUserId: isDeduction ? resolvedId : "admin-01",
      toUserId: isDeduction ? "admin-01" : resolvedId,
      amount: amount,
      type: isDeduction ? "PENALTY" : "RECHARGE",
      timestamp: Date.now(),
    };
    setTransactions((prev) => [newTx, ...prev]);
    pushTransactionToFirestore(newTx);

    // Update balances index
    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");

    const currentBalance =
      balances[resolvedId] !== undefined
        ? balances[resolvedId]
        : resolvedId === "user-0911000001"
          ? 4500
          : 0;
    const updatedBalance = isDeduction ? currentBalance - amount : currentBalance + amount;
    balances[resolvedId] = updatedBalance;
    pushBalanceToFirestore(resolvedId, updatedBalance);
    localStorage.setItem("user_balances", JSON.stringify(balances));

    // Support global driverEarnings state explicitly for the demo driver
    if (resolvedId === "user-0911000001") {
      setDriverEarnings(updatedBalance);
    }

    // If active logged-in user matches recharged ID, update living states in context
    if (
      user &&
      (user.id === resolvedId || user.phoneNumber === cleanIdOrPhone)
    ) {
      setUser((prev) => {
        if (!prev) return null;
        const updated = { ...prev, walletBalance: updatedBalance };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });

      if (user.type === UserType.DRIVER) {
        setDriverEarnings(updatedBalance);
      }
    }
  };

  const refreshBalances = () => {
    const stored = localStorage.getItem("user_profiles");
    if (stored) {
      setUserProfiles(JSON.parse(stored));
    }
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  };

  const contextValue = React.useMemo(() => ({
    user,
    language,
    theme,
    isOnline,
    orders,
    dataSaverMode,
    login,
    loginAsGuest,
    logout,
    updateUser,
    addUserProfile,
    setLanguage,
    toggleTheme,
    addOrder,
    cancelOrder,
    modifyOrder,
    createBatchOrder,
    toasts,
    showToast,
    hasAgreedToTerms,
    setHasAgreedToTerms,
    setDataSaverMode,
    isDriverOnline,
    toggleDriverStatus,
    acceptJob,
    rejectJob,
    updateOrderStatus,
    setOrderPrice,
    driverEarnings,
    setDriverEarnings,
    driverStreak,
    blackoutZones,
    triggerBlackout,
    resolveBlackout,
    adminForceStatus,
    adminGenerateDummyData,
    verifyDriver,
    woredaScores,
    userScores,
    transactions,
    adminActionLogs,
    logAdminAction,
    triggerDeadMileFee,
    awardWoredaPoints,
    awardUserPoints,
    woredaArchive,
    closeWoredaCycle,
    accountStatuses,
    toggleUserStatus,
    updateDriverCapacity,
    rechargeDriverWallet,
    addTransaction,
    selectPaymentMethod,
    userProfiles,
    refreshBalances,
    transferScreenshots,
    addTransferScreenshot,
    updateScreenshotStatus,
  }), [
    user,
    language,
    theme,
    isOnline,
    orders,
    dataSaverMode,
    toasts,
    hasAgreedToTerms,
    isDriverOnline,
    driverEarnings,
    driverStreak,
    blackoutZones,
    woredaScores,
    userScores,
    transactions,
    adminActionLogs,
    woredaArchive,
    accountStatuses,
    userProfiles,
    transferScreenshots,
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};
