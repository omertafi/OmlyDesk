/* HTTP implementation of AdminApi against the license server (base /api/v1).
   The license server exposes Prisma-shaped payloads (snake_case ids, nested
   relations, server enums). This layer maps them onto the admin UI's view
   model so the screens render real data. */
import { config } from '@/lib/config';
import { session } from '@/lib/session';
import type { AdminApi } from './contract';
import {
  ApiError,
  type AuthUser, type CreateLicenseRequest, type Device, type DevicePlatform,
  type DeviceStatus, type License, type LicenseStatus, type ListResult,
  type LoginRequest, type LoginResponse, type Plan, type Stats,
  type UpsertPlanRequest, type User, type UserStatus,
} from './types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = session.getToken();
  const res = await fetch(`${config.apiBase}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    session.clear();
    throw new ApiError('انتهت الجلسة. يرجى تسجيل الدخول من جديد.', 401);
  }
  if (!res.ok) {
    let message = `فشل الطلب (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error?.message) message = body.error.message;
      else if (body?.message) message = body.message;
    } catch { /* keep default */ }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });

/* ---------- server payload shapes (what the license server returns) ---------- */
interface SrvPlan {
  id: string; key: string; name: string; deviceLimit: number;
  dailyMinutes: number | null; priceAed: string | number | null;
  period: 'month' | 'year' | null; active: boolean;
}
interface SrvUser {
  id: string; name: string; email: string; type: string; status: UserStatus;
  planId: string | null; createdAt: string; plan?: SrvPlan | null;
}
interface SrvLicense {
  id: string; code: string; userId: string | null; planId: string;
  deviceLimit: number; status: string; expiresAt: string | null;
  createdBy: string; createdAt: string; plan?: SrvPlan | null;
  user?: { id: string; name: string; email: string } | null;
}
interface SrvDevice {
  id: string; deviceUid: string; name: string; os: string; ip: string | null;
  ownerUserId: string | null; licenseId: string | null; lastSeen: string | null;
  status: string; blockedReason: string | null; blockedBy: string | null;
  createdAt: string; owner?: { id: string; name: string; email: string } | null;
  license?: { id: string; code: string } | null;
}

/* ---------- mappers (server -> admin view model) ---------- */
const toNum = (v: unknown): number =>
  v == null ? 0 : typeof v === 'number' ? v : Number(v) || 0;

function mapPlatform(os: string): DevicePlatform {
  const s = (os || '').toLowerCase();
  if (s.includes('ios') || s.includes('iphone') || s.includes('ipad')) return 'ios';
  if (s.includes('android')) return 'android';
  if (s.includes('win')) return 'windows';
  if (s.includes('mac') || s.includes('darwin') || s.includes('osx')) return 'macos';
  if (s.includes('linux')) return 'linux';
  return 'windows';
}
function mapDeviceStatus(s: string): DeviceStatus {
  return s === 'online' || s === 'offline' || s === 'blocked' ? s : 'offline';
}
function mapLicenseStatus(s: string): LicenseStatus {
  if (s === 'active' || s === 'expired') return s;
  if (s === 'suspended') return 'revoked';
  return 'unused';
}

function mapPlan(p: SrvPlan): Plan {
  return {
    id: p.id,
    name: p.name,
    priceMonthly: toNum(p.priceAed),
    currency: 'AED',
    maxDevices: p.deviceLimit,
    maxConcurrent: p.deviceLimit,
    features: [],
    activeUsers: 0,
    isPublic: p.key !== 'client_free',
  };
}
function mapUser(u: SrvUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    planId: u.planId,
    planName: u.plan?.name ?? null,
    status: u.status,
    devicesCount: 0,
    createdAt: u.createdAt,
    lastSeenAt: null,
  };
}
function mapLicense(l: SrvLicense): License {
  return {
    id: l.id,
    code: l.code,
    planId: l.planId,
    planName: l.plan?.name ?? '',
    status: mapLicenseStatus(l.status),
    seats: l.deviceLimit,
    usedSeats: 0,
    assignedTo: l.user?.email ?? null,
    createdAt: l.createdAt,
    expiresAt: l.expiresAt,
  };
}
function mapDevice(d: SrvDevice): Device {
  return {
    id: d.id,
    deviceId: d.deviceUid,
    alias: d.name,
    platform: mapPlatform(d.os),
    owner: d.owner?.email ?? '',
    status: mapDeviceStatus(d.status),
    version: '',
    lastConnectAt: d.lastSeen,
    ip: d.ip,
    blockedReason: d.blockedReason,
    blockedAt: null,
  };
}

function slugifyKey(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return base || `plan-${Date.now()}`;
}

export const httpApi: AdminApi = {
  login: async (body: LoginRequest): Promise<LoginResponse> => {
    const res = await post<{ admin: { id: string; name: string; email: string; role: string }; token: string }>(
      '/auth/admin/login',
      body,
    );
    const role: AuthUser['role'] = res.admin.role === 'super' ? 'super_admin' : 'admin';
    return { token: res.token, user: { id: res.admin.id, name: res.admin.name, email: res.admin.email, role } };
  },

  getStats: async (): Promise<Stats> => {
    const s = await request<{
      users: { total: number; active: number; pending: number; suspended: number };
      licenses: { total: number; active: number };
      devices: { total: number; online: number; blocked: number };
      sessions: { startedToday: number };
    }>('/admin/stats');
    return {
      totalUsers: s.users.total,
      activeUsers: s.users.active,
      onlineDevices: s.devices.online,
      totalDevices: s.devices.total,
      blockedDevices: s.devices.blocked,
      activeLicenses: s.licenses.active,
      unusedLicenses: Math.max(0, s.licenses.total - s.licenses.active),
      monthlyRevenue: 0,
      connectionsTrend: [],
      recentActivity: [],
    };
  },

  getUsers: async (): Promise<ListResult<User>> => {
    const r = await request<{ items: SrvUser[]; total: number }>('/admin/users');
    return { items: r.items.map(mapUser), total: r.total };
  },
  activateUser: async (id) => mapUser((await post<{ user: SrvUser }>(`/admin/users/${id}/activate`)).user),
  suspendUser: async (id) => mapUser((await post<{ user: SrvUser }>(`/admin/users/${id}/suspend`)).user),
  assignPlan: async (id, planId) =>
    mapUser((await post<{ user: SrvUser }>(`/admin/users/${id}/assign-plan`, { plan_id: planId })).user),

  getLicenses: async (): Promise<ListResult<License>> => {
    const r = await request<{ items: SrvLicense[]; total: number }>('/admin/licenses');
    return { items: r.items.map(mapLicense), total: r.total };
  },
  createLicenses: async (body: CreateLicenseRequest): Promise<License[]> => {
    const quantity = Math.max(1, body.quantity ?? 1);
    const expiresAt = body.expiresAt ? new Date(body.expiresAt).toISOString() : undefined;
    const out: License[] = [];
    for (let i = 0; i < quantity; i++) {
      const r = await post<{ license: SrvLicense }>('/admin/licenses', {
        plan_id: body.planId,
        device_limit: body.seats,
        ...(expiresAt ? { expires_at: expiresAt } : {}),
      });
      out.push(mapLicense(r.license));
    }
    return out;
  },

  getDevices: async (): Promise<ListResult<Device>> => {
    const r = await request<{ items: SrvDevice[]; total: number }>('/admin/devices');
    return { items: r.items.map(mapDevice), total: r.total };
  },
  blockDevice: async (id, reason) =>
    mapDevice((await post<{ device: SrvDevice }>(`/admin/devices/${id}/block`, { reason })).device),
  unblockDevice: async (id) =>
    mapDevice((await post<{ device: SrvDevice }>(`/admin/devices/${id}/unblock`)).device),

  getPlans: async (): Promise<ListResult<Plan>> => {
    const r = await request<{ items: SrvPlan[] }>('/admin/plans');
    return { items: r.items.map(mapPlan), total: r.items.length };
  },
  upsertPlan: async (body: UpsertPlanRequest): Promise<Plan> => {
    const r = await post<{ plan: SrvPlan }>('/admin/plans', {
      key: slugifyKey(body.name),
      name: body.name,
      device_limit: body.maxDevices,
      ...(body.priceMonthly > 0 ? { price_aed: body.priceMonthly, period: 'month' as const } : {}),
    });
    return mapPlan(r.plan);
  },
};
