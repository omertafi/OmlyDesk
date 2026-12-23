/* In-memory mock implementation of AdminApi. Lets the whole app run and
   demo before the real license server exists. Toggled by VITE_USE_MOCKS. */
import type { AdminApi } from './contract';
import * as fx from './fixtures';
import {
  ApiError,
  type ActivityItem, type CreateLicenseRequest, type Device, type License,
  type ListResult, type LoginRequest, type LoginResponse, type Plan,
  type Stats, type TrendPoint, type UpsertPlanRequest, type User,
} from './types';

// Clone fixtures so mutations stay within this session only.
const db = {
  users: structuredClone(fx.users) as User[],
  devices: structuredClone(fx.devices) as Device[],
  licenses: structuredClone(fx.licenses) as License[],
  plans: structuredClone(fx.plans) as Plan[],
};

const wait = (ms = 320) => new Promise((r) => setTimeout(r, ms));

function randSeg(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function buildTrend(): TrendPoint[] {
  const days = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const base = [142, 168, 155, 181, 196, 174, 88];
  return days.map((label, i) => ({ label, value: base[i] }));
}

const activity: ActivityItem[] = [
  { id: 'a1', kind: 'connect', text: 'اتصل جهاز «مكتب المحاسبة — الرئيسي» بجلسة جديدة', at: '2026-12-24T06:41:00Z' },
  { id: 'a2', kind: 'signup', text: 'انضمّت مريم القاسمي عبر الباقة المجانية', at: '2026-12-20T09:15:00Z' },
  { id: 'a3', kind: 'block', text: 'تم حظر جهاز «جهاز مُنتحل» لإصدار عميل مشبوه', at: '2026-12-10T02:20:00Z' },
  { id: 'a4', kind: 'license', text: 'تم إنشاء كودَي ترخيص للباقة الاحترافية', at: '2026-12-15T09:00:00Z' },
  { id: 'a5', kind: 'login', text: 'سجّلت فاطمة الزرعوني الدخول من جهاز الإدارة', at: '2026-12-23T22:18:00Z' },
];

function computeStats(): Stats {
  const onlineDevices = db.devices.filter((d) => d.status === 'online').length;
  const blockedDevices = db.devices.filter((d) => d.status === 'blocked').length;
  const activeUsers = db.users.filter((u) => u.status === 'active').length;
  const activeLicenses = db.licenses.filter((l) => l.status === 'active').length;
  const unusedLicenses = db.licenses.filter((l) => l.status === 'unused').length;
  const revenue = db.users.reduce((sum, u) => {
    const plan = db.plans.find((p) => p.id === u.planId);
    return sum + (u.status === 'active' && plan ? plan.priceMonthly : 0);
  }, 0);
  return {
    totalUsers: db.users.length,
    activeUsers,
    onlineDevices,
    totalDevices: db.devices.length,
    blockedDevices,
    activeLicenses,
    unusedLicenses,
    monthlyRevenue: revenue,
    connectionsTrend: buildTrend(),
    recentActivity: activity,
  };
}

function findUser(id: string): User {
  const u = db.users.find((x) => x.id === id);
  if (!u) throw new ApiError('المستخدم غير موجود', 404);
  return u;
}
function findDevice(id: string): Device {
  const d = db.devices.find((x) => x.id === id);
  if (!d) throw new ApiError('الجهاز غير موجود', 404);
  return d;
}

export const mockApi: AdminApi = {
  async login(body: LoginRequest): Promise<LoginResponse> {
    await wait(420);
    if (!body.email || !body.password) {
      throw new ApiError('يرجى إدخال البريد وكلمة المرور', 400);
    }
    return {
      token: `mock.${btoa(body.email)}.${Date.now()}`,
      user: { id: 'usr_admin', name: 'مدير النظام', email: body.email, role: 'super_admin' },
    };
  },

  async getStats() { await wait(); return computeStats(); },

  async getUsers(): Promise<ListResult<User>> {
    await wait();
    return { items: structuredClone(db.users), total: db.users.length };
  },
  async activateUser(id) {
    await wait();
    const u = findUser(id); u.status = 'active';
    return structuredClone(u);
  },
  async suspendUser(id) {
    await wait();
    const u = findUser(id); u.status = 'suspended';
    return structuredClone(u);
  },
  async assignPlan(id, planId) {
    await wait();
    const u = findUser(id);
    const plan = db.plans.find((p) => p.id === planId);
    if (!plan) throw new ApiError('الباقة غير موجودة', 404);
    u.planId = plan.id; u.planName = plan.name;
    return structuredClone(u);
  },

  async getLicenses(): Promise<ListResult<License>> {
    await wait();
    return { items: structuredClone(db.licenses), total: db.licenses.length };
  },
  async createLicenses(body: CreateLicenseRequest): Promise<License[]> {
    await wait(500);
    const plan = db.plans.find((p) => p.id === body.planId);
    if (!plan) throw new ApiError('الباقة غير موجودة', 404);
    const created: License[] = [];
    const qty = Math.max(1, Math.min(50, body.quantity));
    for (let i = 0; i < qty; i++) {
      const lic: License = {
        id: `lic_${Date.now()}_${i}`,
        code: `OMLY-${randSeg()}-${randSeg()}-${randSeg()}`,
        planId: plan.id,
        planName: plan.name,
        status: 'unused',
        seats: body.seats,
        usedSeats: 0,
        assignedTo: null,
        createdAt: new Date().toISOString(),
        expiresAt: body.expiresAt ?? null,
      };
      db.licenses.unshift(lic);
      created.push(lic);
    }
    return structuredClone(created);
  },

  async getDevices(): Promise<ListResult<Device>> {
    await wait();
    return { items: structuredClone(db.devices), total: db.devices.length };
  },
  async blockDevice(id, reason) {
    await wait();
    const d = findDevice(id);
    d.status = 'blocked';
    d.blockedReason = reason || 'حظر يدوي من المدير';
    d.blockedAt = new Date().toISOString();
    return structuredClone(d);
  },
  async unblockDevice(id) {
    await wait();
    const d = findDevice(id);
    d.status = 'offline';
    d.blockedReason = null;
    d.blockedAt = null;
    return structuredClone(d);
  },

  async getPlans(): Promise<ListResult<Plan>> {
    await wait();
    return { items: structuredClone(db.plans), total: db.plans.length };
  },
  async upsertPlan(body: UpsertPlanRequest): Promise<Plan> {
    await wait();
    if (body.id) {
      const p = db.plans.find((x) => x.id === body.id);
      if (!p) throw new ApiError('الباقة غير موجودة', 404);
      Object.assign(p, {
        name: body.name, priceMonthly: body.priceMonthly, maxDevices: body.maxDevices,
        maxConcurrent: body.maxConcurrent, features: body.features, isPublic: body.isPublic,
      });
      return structuredClone(p);
    }
    const plan: Plan = {
      id: `pln_${Date.now()}`,
      name: body.name,
      priceMonthly: body.priceMonthly,
      currency: 'AED',
      maxDevices: body.maxDevices,
      maxConcurrent: body.maxConcurrent,
      features: body.features,
      activeUsers: 0,
      isPublic: body.isPublic,
    };
    db.plans.push(plan);
    return structuredClone(plan);
  },
};
