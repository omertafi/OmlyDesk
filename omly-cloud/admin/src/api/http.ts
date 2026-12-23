/* HTTP implementation of AdminApi against the license server (base /api/v1). */
import { config } from '@/lib/config';
import { session } from '@/lib/session';
import type { AdminApi } from './contract';
import {
  ApiError,
  type CreateLicenseRequest, type Device, type License, type ListResult,
  type AuthUser, type LoginRequest, type LoginResponse, type Plan, type Stats,
  type UpsertPlanRequest, type User,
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
      if (body?.message) message = body.message;
    } catch { /* keep default */ }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });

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

  getUsers: () => request<ListResult<User>>('/admin/users'),
  activateUser: (id) => post<User>(`/admin/users/${id}/activate`),
  suspendUser: (id) => post<User>(`/admin/users/${id}/suspend`),
  assignPlan: (id, planId) => post<User>(`/admin/users/${id}/assign-plan`, { planId }),

  getLicenses: () => request<ListResult<License>>('/admin/licenses'),
  createLicenses: (body: CreateLicenseRequest) => post<License[]>('/admin/licenses', body),

  getDevices: () => request<ListResult<Device>>('/admin/devices'),
  blockDevice: (id, reason) => post<Device>(`/admin/devices/${id}/block`, { reason }),
  unblockDevice: (id) => post<Device>(`/admin/devices/${id}/unblock`),

  getPlans: () => request<ListResult<Plan>>('/admin/plans'),
  upsertPlan: (body: UpsertPlanRequest) => post<Plan>('/admin/plans', body),
};
