export enum UserType {
  STANDARD = 'STANDARD',
  INSTITUTION = 'INSTITUTION',
  GUEST = 'GUEST',
  DRIVER = 'DRIVER',
  ADMIN = 'ADMIN'
}

export enum Language {
  ENGLISH = 'en',
  AMHARIC = 'am'
}

export interface Branch {
  id: string;
  name: string;
  subCity: string;
  woreda: string;
  gps: {
    lat: number;
    lng: number;
  };
  contactPerson: string;
  phone: string;
  capacity?: number;
}

export interface User {
  id: string;
  phoneNumber: string;
  type: UserType;
  name: string;
  walletBalance: number;
  woreda?: string;
  subCity?: string;
  aliasName?: string;
  isAutoOrderEnabled?: boolean;
  points?: number; // For woreda wars
  profilePicture?: string;
  antiSpamDeposit?: number; // Refundable deposit to prevent spam orders
  status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_APPROVAL';
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  driverCapacity?: number; // Truck capacity in litres
  activeSpecialty?: 'WATER_TANK' | 'EVENT_PROVIDER' | 'SOLID_WASTE' | 'LIQUID_WASTE';
  cooldownUntil?: number; // Cooldown until epoch timestamp
  carNumber?: string;
  // Institution Specific Properties
  tinNumber?: string;
  companyName?: string;
  creditLimit?: number; // Max amount they can spend on credit
  creditSpent?: number; // How much credit they've used this month
  branches?: Branch[];
  createdAt?: number;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  ARRIVING = 'ARRIVING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  GROUPED = 'GROUPED'
}

export enum OrderType {
  WATER = 'WATER',
  WASTE = 'WASTE',
  LIQUID_WASTE = 'LIQUID_WASTE',
  EVENT = 'EVENT'
}

export interface OrderHistory {
  timestamp: number;
  action: string;
  actor: string; // 'System', 'Driver', 'Admin'
  note?: string;
}

export interface Order {
  id: string;
  creatorId: string; // To ensure users only see their own orders
  creatorType?: UserType;
  type: OrderType;
  status: OrderStatus;
  createdAt: number; // Timestamp
  details: OrderDetails;
  isEmergency?: boolean;
  price?: number;
  verificationCode?: string;
  synced: boolean;
  driverId?: string;
  rejectedBy?: string[]; // List of driver IDs who canceled/rejected this specific job
  history?: OrderHistory[]; // For Audit Logs
  
  // Negotiation Features
  priceProposal?: number;
  priceProposalStatus?: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  priceRejectCount?: number;
  rejectedDrivers?: string[]; // Driver IDs whose price proposals were rejected by user
  acceptedAt?: number; // Timestamp when driver accepted the job
  completedAt?: number; // Timestamp when order was completed
  warningTriggered?: boolean; // Flag to track if 3 min warning was shown/triggered
  
  // New Features
  hasAudioNote?: boolean;
  audioUrl?: string;
  isAggregated?: boolean;
  groupId?: string; // For auto-grouped queries
  clientName?: string;
  clientPhone?: string;
  scheduledDate?: string; // Requested delivery/collection date
  paymentMethod?: 'CASH' | 'TELEBIRR' | 'CREDIT';
  
  // First-time customer refundable deposit
  isFirstOrder?: boolean;
  depositCharged?: number;
  
  // Subscription / Regular scheduling
  isSubscription?: boolean;
  subscriptionFrequency?: 'WEEKLY' | 'MONTHLY';
  subscriptionDays?: string[]; // ['Mon', 'Tue', etc.]
  subscriptionMonthDay?: number; // 1 to 31
}

export interface WoredaScore {
  woreda: string;
  points: number;
}

export interface WoredaArchiveRecord {
  monthYear: string;
  woredaScores: WoredaScore[];
  customerScores?: UserScore[];
  timestamp: number;
}

export interface UserScore {
  userId: string;
  name: string;
  points: number;
}

export interface Transaction {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  type: 'PAYMENT' | 'COMMISSION' | 'DEAD_MILE_FEE' | 'PENALTY' | 'REFUND' | 'RECHARGE' | 'CASHOUT';
  timestamp: number;
  orderId?: string;
}

export interface BaseOrderDetails {
  woreda?: string;
  subCity?: string;
  gpsCoords?: {
    lat: number;
    lng: number;
  };
  distanceKm?: number;
  driverStartCoords?: {
    lat: number;
    lng: number;
  };
  customerCoords?: {
    lat: number;
    lng: number;
  };
  distanceCost?: number;
  isEventBottles?: boolean;
}

export interface StandardWaterOrderDetails extends BaseOrderDetails {
  quantity: number; // Litres
  waterCost?: number;
  batchedOrderIds?: string[];
}

export interface EventBottlesOrderDetails extends BaseOrderDetails {
  isEventBottles: true;
  bottleSize: '500ML' | '1L' | '2L';
  packsCount: string;
  coolerBoxes?: boolean;
  customLabels?: boolean;
  waterCost?: number;
}

export interface WasteOrderDetails extends BaseOrderDetails {
  materials: string[];
  weight: number;
}

export type OrderDetails = StandardWaterOrderDetails | EventBottlesOrderDetails | WasteOrderDetails;

export interface AdminActionLog {
  logId: string;
  adminId: string;
  actionType: string; // 'wallet_recharge' | 'suspend_user' | 'reinstate_user' | 'resolve_dispute'
  targetUserId?: string;
  orderId?: string;
  notes: string;
  timestamp: number;
}

// New Toast Notification Type
export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface TransferScreenshot {
  id: string;
  userId: string;
  orderId: string;
  imageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  amount: number;
  createdAt: number;
}
