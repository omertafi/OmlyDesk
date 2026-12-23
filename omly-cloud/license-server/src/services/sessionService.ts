import type { Session } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { sessionRepository } from '../repositories/sessionRepository.js';
import { deviceRepository } from '../repositories/deviceRepository.js';
import { ForbiddenError, NotFoundError, QuotaExceededError } from '../lib/errors.js';
import { minutesBetween } from '../lib/time.js';

export interface QuotaInfo {
  limited: boolean;
  dailyMinutes: number | null;
  usedToday: number;
  remaining: number | null;
}

/** Resolve the daily-minutes quota for a device via its license's plan. */
async function resolveDailyMinutes(deviceId: string): Promise<number | null> {
  const device = await prisma.device.findUnique({
    where: { id: deviceId },
    include: { license: { include: { plan: true } } },
  });
  return device?.license?.plan.dailyMinutes ?? null;
}

/**
 * Remote-control session tracking with per-day quota enforcement.
 *
 * Plans whose `dailyMinutes` is null are unlimited. Plans with a value
 * (e.g. daily_free = 60) are capped: once the summed minutes for the current
 * UTC day reach the limit, new sessions are denied and running sessions are
 * stopped by `enforceAndMaybeStop`.
 */
export const sessionService = {
  /** Read-only quota snapshot for a device. */
  async quota(deviceId: string, now: Date = new Date()): Promise<QuotaInfo> {
    const dailyMinutes = await resolveDailyMinutes(deviceId);
    const usedToday = await sessionRepository.minutesUsedToday(deviceId, now);
    if (dailyMinutes == null) {
      return { limited: false, dailyMinutes: null, usedToday, remaining: null };
    }
    return {
      limited: true,
      dailyMinutes,
      usedToday,
      remaining: Math.max(0, dailyMinutes - usedToday),
    };
  },

  /**
   * Start a session for a device (identified by uid).
   * Enforces: device exists & not blocked, and daily quota not already exhausted.
   * Idempotent: if an open session already exists it is returned.
   */
  async start(deviceUid: string, now: Date = new Date()): Promise<{ session: Session; quota: QuotaInfo }> {
    const device = await deviceRepository.findByUid(deviceUid);
    if (!device) throw new NotFoundError('Device not found', 'device_not_found');
    if (device.status === 'blocked') {
      throw new ForbiddenError('Device is blocked', 'device_blocked');
    }

    const quota = await this.quota(device.id, now);
    if (quota.limited && quota.remaining !== null && quota.remaining <= 0) {
      throw new QuotaExceededError('Daily time limit reached', 'daily_quota_exceeded', {
        dailyMinutes: quota.dailyMinutes,
        usedToday: quota.usedToday,
      });
    }

    const open = await sessionRepository.findOpenByDevice(device.id);
    if (open) {
      return { session: open, quota };
    }

    const session = await sessionRepository.create({
      device: { connect: { id: device.id } },
      startedAt: now,
      minutes: 0,
    });
    // Mark device online while a session runs.
    await deviceRepository.update(device.id, { status: 'online', lastSeen: now });
    return { session, quota };
  },

  /** Stop a session, recording elapsed minutes. Idempotent for already-stopped sessions. */
  async stop(sessionId: string, now: Date = new Date()): Promise<Session> {
    const session = await sessionRepository.findById(sessionId);
    if (!session) throw new NotFoundError('Session not found', 'session_not_found');
    if (session.endedAt) return session; // already stopped

    const minutes = minutesBetween(session.startedAt, now);
    return sessionRepository.update(session.id, { endedAt: now, minutes });
  },

  /**
   * Enforcement hook (e.g. called on heartbeat): if a limited device has
   * exhausted its quota, stop its open session and report that it was stopped.
   */
  async enforceAndMaybeStop(
    deviceId: string,
    now: Date = new Date(),
  ): Promise<{ stopped: boolean; quota: QuotaInfo }> {
    const quota = await this.quota(deviceId, now);
    if (!quota.limited || quota.remaining === null || quota.remaining > 0) {
      return { stopped: false, quota };
    }
    const open = await sessionRepository.findOpenByDevice(deviceId);
    if (open) {
      await this.stop(open.id, now);
      return { stopped: true, quota: await this.quota(deviceId, now) };
    }
    return { stopped: false, quota };
  },
};
