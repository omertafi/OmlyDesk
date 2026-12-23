import type { Prisma, Session } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { startOfUtcDay, startOfNextUtcDay } from '../lib/time.js';

/** Data access for `sessions` (remote-control sessions, used for quota). */
export const sessionRepository = {
  findById(id: string): Promise<Session | null> {
    return prisma.session.findUnique({ where: { id } });
  },

  create(data: Prisma.SessionCreateInput): Promise<Session> {
    return prisma.session.create({ data });
  },

  update(id: string, data: Prisma.SessionUpdateInput): Promise<Session> {
    return prisma.session.update({ where: { id }, data });
  },

  /** The most recent still-open session for a device, if any. */
  findOpenByDevice(deviceId: string): Promise<Session | null> {
    return prisma.session.findFirst({
      where: { deviceId, endedAt: null },
      orderBy: { startedAt: 'desc' },
    });
  },

  /**
   * Sum of minutes used by a device so far today (UTC day).
   * Includes closed sessions' recorded minutes plus live time of any open one.
   */
  async minutesUsedToday(deviceId: string, now: Date = new Date()): Promise<number> {
    const dayStart = startOfUtcDay(now);
    const dayEnd = startOfNextUtcDay(now);

    const sessions = await prisma.session.findMany({
      where: {
        deviceId,
        startedAt: { gte: dayStart, lt: dayEnd },
      },
      select: { startedAt: true, endedAt: true, minutes: true },
    });

    let total = 0;
    for (const s of sessions) {
      if (s.endedAt) {
        total += s.minutes;
      } else {
        // Open session: count elapsed minutes up to now.
        const elapsed = Math.floor((now.getTime() - s.startedAt.getTime()) / 60000);
        total += Math.max(0, elapsed);
      }
    }
    return total;
  },
};
