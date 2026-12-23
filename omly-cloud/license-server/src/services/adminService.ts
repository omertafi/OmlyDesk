import type { License } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { userRepository } from '../repositories/userRepository.js';
import { licenseRepository } from '../repositories/licenseRepository.js';
import { deviceRepository } from '../repositories/deviceRepository.js';
import { planRepository } from '../repositories/planRepository.js';
import { generateLicenseCode } from '../lib/codes.js';
import { BadRequestError, ConflictError, NotFoundError } from '../lib/errors.js';
import type {
  AssignPlanInput,
  CreateLicenseInput,
  CreatePlanInput,
  BlockDeviceInput,
} from '../schemas/adminSchemas.js';

const MAX_CODE_ATTEMPTS = 5;

/**
 * Admin-facing operations. These assume the caller has already been
 * authenticated and authorized as an admin by the route guard.
 */
export const adminService = {
  // ---------------- Users ----------------
  async listUsers(params: { page: number; pageSize: number; status?: any; type?: any }) {
    const skip = (params.page - 1) * params.pageSize;
    const [items, total] = await userRepository.list({
      skip,
      take: params.pageSize,
      status: params.status,
      type: params.type,
    });
    return { items, total };
  },

  async activateUser(id: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found', 'user_not_found');
    return userRepository.update(id, { status: 'active' });
  },

  async suspendUser(id: string) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found', 'user_not_found');
    return userRepository.update(id, { status: 'suspended' });
  },

  async assignPlan(id: string, input: AssignPlanInput) {
    const user = await userRepository.findById(id);
    if (!user) throw new NotFoundError('User not found', 'user_not_found');
    const plan = await planRepository.findById(input.plan_id);
    if (!plan) throw new NotFoundError('Plan not found', 'plan_not_found');
    return userRepository.update(id, { plan: { connect: { id: plan.id } } });
  },

  // ---------------- Licenses ----------------
  async listLicenses(params: { page: number; pageSize: number; status?: any }) {
    const skip = (params.page - 1) * params.pageSize;
    const [items, total] = await licenseRepository.list({
      skip,
      take: params.pageSize,
      status: params.status,
    });
    return { items, total };
  },

  async createLicense(input: CreateLicenseInput, createdBy: string): Promise<License> {
    const plan = await planRepository.findById(input.plan_id);
    if (!plan) throw new NotFoundError('Plan not found', 'plan_not_found');

    if (input.user_id) {
      const user = await userRepository.findById(input.user_id);
      if (!user) throw new NotFoundError('User not found', 'user_not_found');
    }

    // Generate a unique code, retrying on the rare collision.
    let code = '';
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const candidate = generateLicenseCode();
      const clash = await licenseRepository.findByCode(candidate);
      if (!clash) {
        code = candidate;
        break;
      }
    }
    if (!code) {
      throw new ConflictError('Could not generate a unique license code', 'code_generation_failed');
    }

    return licenseRepository.create({
      code,
      plan: { connect: { id: plan.id } },
      deviceLimit: input.device_limit ?? plan.deviceLimit,
      status: 'active',
      expiresAt: input.expires_at ? new Date(input.expires_at) : null,
      createdBy,
      ...(input.user_id ? { user: { connect: { id: input.user_id } } } : {}),
    });
  },

  // ---------------- Devices ----------------
  async listDevices(params: { page: number; pageSize: number; status?: any }) {
    const skip = (params.page - 1) * params.pageSize;
    const [items, total] = await deviceRepository.list({
      skip,
      take: params.pageSize,
      status: params.status,
    });
    return { items, total };
  },

  async blockDevice(id: string, input: BlockDeviceInput, blockedBy: string) {
    const device = await deviceRepository.findById(id);
    if (!device) throw new NotFoundError('Device not found', 'device_not_found');
    return deviceRepository.update(id, {
      status: 'blocked',
      blockedReason: input.reason ?? null,
      blockedBy,
    });
  },

  async unblockDevice(id: string) {
    const device = await deviceRepository.findById(id);
    if (!device) throw new NotFoundError('Device not found', 'device_not_found');
    if (device.status !== 'blocked') {
      throw new BadRequestError('Device is not blocked', 'device_not_blocked');
    }
    return deviceRepository.update(id, {
      status: 'offline',
      blockedReason: null,
      blockedBy: null,
    });
  },

  // ---------------- Plans ----------------
  async listPlans() {
    return planRepository.list(false);
  },

  async createPlan(input: CreatePlanInput) {
    const existing = await planRepository.findByKey(input.key);
    if (existing) throw new ConflictError('A plan with this key already exists', 'plan_key_taken');
    return planRepository.create({
      key: input.key,
      name: input.name,
      deviceLimit: input.device_limit,
      dailyMinutes: input.daily_minutes ?? null,
      priceAed: input.price_aed ?? null,
      period: input.period ?? null,
      active: input.active ?? true,
    });
  },

  // ---------------- Stats ----------------
  async stats() {
    const [
      usersTotal,
      usersActive,
      usersPending,
      usersSuspended,
      licensesTotal,
      licensesActive,
      devicesTotal,
      devicesOnline,
      devicesBlocked,
      sessionsToday,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'active' } }),
      prisma.user.count({ where: { status: 'pending' } }),
      prisma.user.count({ where: { status: 'suspended' } }),
      prisma.license.count(),
      prisma.license.count({ where: { status: 'active' } }),
      prisma.device.count(),
      prisma.device.count({ where: { status: 'online' } }),
      prisma.device.count({ where: { status: 'blocked' } }),
      prisma.session.count({
        where: { startedAt: { gte: new Date(new Date().setUTCHours(0, 0, 0, 0)) } },
      }),
    ]);

    return {
      users: {
        total: usersTotal,
        active: usersActive,
        pending: usersPending,
        suspended: usersSuspended,
      },
      licenses: { total: licensesTotal, active: licensesActive },
      devices: { total: devicesTotal, online: devicesOnline, blocked: devicesBlocked },
      sessions: { startedToday: sessionsToday },
    };
  },
};
