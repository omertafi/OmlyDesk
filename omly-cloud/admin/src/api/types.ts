/* ============================================================
   Domain types — shared contract with the OmlyDesk license server.
   Kept in one place so screens, client and mocks stay in sync.
   ============================================================ */

export type ID = string;

/* ---------- Auth ---------- */
export interface LoginRequest {
  email: string;
  password: string;
}
export interface AuthUser {
  id: ID;
  name: string;
  email: string;
  role: 'super_admin' | 'admin';
}
export interface LoginResponse {
  token: string;
  user: AuthUser;
}

/* ---------- Users ---------- */
export type UserStatus = 'active' | 'suspended' | 'pending';
export interface User {
  id: ID;
  name: string;
  email: string;
  planId: ID | null;
  planName: string | null;
  status: UserStatus;
  devicesCount: number;
  createdAt: string; // ISO
  lastSeenAt: string | null;
}

/* ---------- Licenses / codes ---------- */
export type LicenseStatus = 'active' | 'unused' | 'expired' | 'revoked';
export interface License {
  id: ID;
  code: string;          // e.g. OMLY-7F3A-9K2D-QX01
  planId: ID;
  planName: string;
  status: LicenseStatus;
  seats: number;
  usedSeats: number;
  assignedTo: string | null; // user email or null
  createdAt: string;
  expiresAt: string | null;
}
export interface CreateLicenseRequest {
  planId: ID;
  seats: number;
  quantity: number;          // how many codes to generate
  expiresAt?: string | null;
}

/* ---------- Devices ---------- */
export type DeviceStatus = 'online' | 'offline' | 'blocked';
export type DevicePlatform = 'windows' | 'macos' | 'linux' | 'android' | 'ios';
export interface Device {
  id: ID;             // OmlyDesk device id (9-digit style)
  deviceId: string;   // human id shown in client, e.g. 583 912 004
  alias: string;      // user-set name
  platform: DevicePlatform;
  owner: string;      // user email
  status: DeviceStatus;
  version: string;    // client version
  lastConnectAt: string | null;
  ip: string | null;
  blockedReason?: string | null;
  blockedAt?: string | null;
}

/* ---------- Plans ---------- */
export interface Plan {
  id: ID;
  name: string;
  priceMonthly: number;   // AED
  currency: 'AED';
  maxDevices: number;
  maxConcurrent: number;
  features: string[];
  activeUsers: number;
  isPublic: boolean;
}
export interface UpsertPlanRequest {
  id?: ID;
  name: string;
  priceMonthly: number;
  maxDevices: number;
  maxConcurrent: number;
  features: string[];
  isPublic: boolean;
}

/* ---------- Dashboard stats ---------- */
export interface TrendPoint {
  label: string;  // short date label
  value: number;
}
export interface Stats {
  totalUsers: number;
  activeUsers: number;
  onlineDevices: number;
  totalDevices: number;
  blockedDevices: number;
  activeLicenses: number;
  unusedLicenses: number;
  monthlyRevenue: number; // AED
  connectionsTrend: TrendPoint[];
  recentActivity: ActivityItem[];
}
export interface ActivityItem {
  id: ID;
  kind: 'login' | 'block' | 'unblock' | 'license' | 'signup' | 'connect';
  text: string;
  at: string;
}

/* ---------- Generic list envelope ---------- */
export interface ListResult<T> {
  items: T[];
  total: number;
}

/* ---------- API error ---------- */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}
