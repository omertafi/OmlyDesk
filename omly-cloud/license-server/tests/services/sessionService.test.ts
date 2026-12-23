import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock prisma (used by sessionService.resolveDailyMinutes) and the repositories.
vi.mock('../../src/lib/prisma.js', () => ({
  prisma: {
    device: { findUnique: vi.fn() },
  },
}));
vi.mock('../../src/repositories/sessionRepository.js', () => ({
  sessionRepository: {
    minutesUsedToday: vi.fn(),
    findOpenByDevice: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    update: vi.fn(),
  },
}));
vi.mock('../../src/repositories/deviceRepository.js', () => ({
  deviceRepository: {
    findByUid: vi.fn(),
    update: vi.fn(),
  },
}));

import { sessionService } from '../../src/services/sessionService.js';
import { prisma } from '../../src/lib/prisma.js';
import { sessionRepository } from '../../src/repositories/sessionRepository.js';
import { deviceRepository } from '../../src/repositories/deviceRepository.js';
import { QuotaExceededError, ForbiddenError, NotFoundError } from '../../src/lib/errors.js';

const now = new Date('2026-12-24T12:00:00.000Z');

function withPlan(dailyMinutes: number | null) {
  (prisma.device.findUnique as any).mockResolvedValue({
    id: 'd1',
    license: { plan: { dailyMinutes } },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  (deviceRepository.findByUid as any).mockResolvedValue({ id: 'd1', deviceUid: 'u1', status: 'offline' });
  (deviceRepository.update as any).mockResolvedValue({ id: 'd1' });
});

describe('sessionService.quota', () => {
  it('reports unlimited for plans without a daily cap', async () => {
    withPlan(null);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(120);
    const q = await sessionService.quota('d1', now);
    expect(q.limited).toBe(false);
    expect(q.remaining).toBeNull();
  });

  it('computes remaining minutes for capped plans', async () => {
    withPlan(60);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(45);
    const q = await sessionService.quota('d1', now);
    expect(q).toMatchObject({ limited: true, dailyMinutes: 60, usedToday: 45, remaining: 15 });
  });
});

describe('sessionService.start', () => {
  it('starts a session when quota remains', async () => {
    withPlan(60);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(10);
    (sessionRepository.findOpenByDevice as any).mockResolvedValue(null);
    (sessionRepository.create as any).mockResolvedValue({ id: 's1', deviceId: 'd1' });

    const { session } = await sessionService.start('u1', now);
    expect(session.id).toBe('s1');
    expect(sessionRepository.create).toHaveBeenCalledOnce();
  });

  it('denies a new session when the daily quota is exhausted', async () => {
    withPlan(60);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(60);
    await expect(sessionService.start('u1', now)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(sessionRepository.create).not.toHaveBeenCalled();
  });

  it('returns the existing open session (idempotent)', async () => {
    withPlan(null);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(0);
    (sessionRepository.findOpenByDevice as any).mockResolvedValue({ id: 'open1', deviceId: 'd1' });
    const { session } = await sessionService.start('u1', now);
    expect(session.id).toBe('open1');
    expect(sessionRepository.create).not.toHaveBeenCalled();
  });

  it('rejects a blocked device', async () => {
    (deviceRepository.findByUid as any).mockResolvedValue({ id: 'd1', status: 'blocked' });
    await expect(sessionService.start('u1', now)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('rejects an unknown device', async () => {
    (deviceRepository.findByUid as any).mockResolvedValue(null);
    await expect(sessionService.start('nope', now)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe('sessionService.stop', () => {
  it('records elapsed minutes', async () => {
    (sessionRepository.findById as any).mockResolvedValue({
      id: 's1',
      startedAt: new Date('2026-12-24T11:30:00.000Z'),
      endedAt: null,
    });
    (sessionRepository.update as any).mockImplementation((_id: string, data: any) => ({ id: 's1', ...data }));
    const stopped: any = await sessionService.stop('s1', now);
    expect(stopped.minutes).toBe(30);
    expect(stopped.endedAt).toEqual(now);
  });

  it('is idempotent for an already-stopped session', async () => {
    const ended = { id: 's1', startedAt: now, endedAt: now, minutes: 5 };
    (sessionRepository.findById as any).mockResolvedValue(ended);
    const result = await sessionService.stop('s1', now);
    expect(result).toBe(ended);
    expect(sessionRepository.update).not.toHaveBeenCalled();
  });
});

describe('sessionService.enforceAndMaybeStop', () => {
  it('stops an open session when quota is exhausted', async () => {
    withPlan(60);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(60);
    (sessionRepository.findOpenByDevice as any).mockResolvedValue({ id: 's1', startedAt: now, endedAt: null });
    (sessionRepository.findById as any).mockResolvedValue({ id: 's1', startedAt: now, endedAt: null });
    (sessionRepository.update as any).mockResolvedValue({ id: 's1', endedAt: now, minutes: 0 });

    const res = await sessionService.enforceAndMaybeStop('d1', now);
    expect(res.stopped).toBe(true);
  });

  it('does nothing for unlimited plans', async () => {
    withPlan(null);
    (sessionRepository.minutesUsedToday as any).mockResolvedValue(999);
    const res = await sessionService.enforceAndMaybeStop('d1', now);
    expect(res.stopped).toBe(false);
  });
});
