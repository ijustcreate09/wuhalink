import { UserType, Order, OrderStatus, OrderType, User } from "../types";

export const SUBCITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Bole: { lat: 8.9806, lng: 38.8021 },
  Yeka: { lat: 9.0345, lng: 38.8180 },
  Akaki: { lat: 8.8912, lng: 38.7905 },
  Kirkos: { lat: 9.0068, lng: 38.7612 },
  Arada: { lat: 9.0322, lng: 38.7511 },
  Lideta: { lat: 9.0115, lng: 38.7188 }
};

export const DEFAULT_FALLBACK_COORDS = { lat: 9.0054, lng: 38.7636 };

export const STAGING_CREDENTIALS = {
  ADMIN_PHONE: "0000",
  ADMIN_PASSWORD: "admin",
  DEMO_PASSWORD: "1234"
};

export const DEMO_ACCOUNTS: Record<string, User> = {
  "user-0911000001": {
    id: "user-0911000001",
    phoneNumber: "0911000001",
    type: UserType.DRIVER,
    name: "Demo Driver",
    walletBalance: 4500,
    subCity: "Bole",
    woreda: "02",
    status: "ACTIVE",
    driverCapacity: 5000,
    activeSpecialty: "WATER_TANK",
  },
  "user-0911000002": {
    id: "user-0911000002",
    phoneNumber: "0911000002",
    type: UserType.INSTITUTION,
    name: "City Hospital",
    walletBalance: 800,
    subCity: "Yeka",
    woreda: "01",
    status: "ACTIVE",
    tinNumber: "123456789",
    companyName: "City Hospital",
  },
  "user-0911000003": {
    id: "user-0911000003",
    phoneNumber: "0911000003",
    type: UserType.STANDARD,
    name: "Abebe Household",
    walletBalance: 800,
    subCity: "Bole",
    woreda: "02",
    status: "ACTIVE",
  }
};

export const getInitialDemoOrders = (): Order[] => {
  const now = Date.now();
  return [
    {
      id: "order-launch-1",
      creatorId: "user-0911000003",
      creatorType: UserType.STANDARD,
      clientName: "Abebe Household",
      clientPhone: "0911000003",
      type: OrderType.WATER,
      status: OrderStatus.PENDING,
      createdAt: now - 30 * 60 * 1000,
      isEmergency: false,
      synced: true,
      details: {
        quantity: 5000,
        subCity: "Bole",
        woreda: "02",
        landmark: "Near Bole Medhanialem",
      },
      history: [
        { timestamp: now - 30 * 60 * 1000, action: "Order Created", actor: "User" }
      ]
    },
    {
      id: "order-launch-2",
      creatorId: "user-0911000002",
      creatorType: UserType.INSTITUTION,
      clientName: "City Hospital",
      clientPhone: "0911000002",
      type: OrderType.WASTE,
      status: OrderStatus.PENDING,
      createdAt: now - 10 * 60 * 1000,
      isEmergency: true,
      synced: true,
      details: {
        materials: ["Plastic", "Iron", "Regular"],
        weight: 15,
        subCity: "Yeka",
        woreda: "01",
        landmark: "Behind City Hospital main gate",
      },
      history: [
        { timestamp: now - 10 * 60 * 1000, action: "Order Created", actor: "User" }
      ]
    }
  ];
};
