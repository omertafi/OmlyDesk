import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the repository modules the service depends on.
vi.mock('../../src/repositories/licenseRepository.js', () => ({
  licenseRepository: {
    findByCode: vi.fn(),
    countBoundDevices: vi.fn(),
  },
}));
vi.mock('../../src/repositories/deviceRepository.js', () => ({
  deviceRepository: {
    findByUid: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
}));

import { activationService } from '../../src/services/activationService.js';
import { licenseRepository } from '../../src/repositories/licenseRepository.js';
import { deviceRepository } from '../../src/repositories/deviceRepository.js';
import { QuotaExceededError, NotFoundError, BadRequestError } from '../../src/lib/errors.js';

const plan = { id: 'plan1', key: 'basic', name: 'Basic', deviceLimit: 2, dailyMinutes: null };
const activeLicense = {
  id: 'lic1',
  code: 'OMLY-AAAA-BBBB-CCCC',
  userId: null,
  planId: 'plan1',
  deviceLimit: 2,
  status: 'active',
  expiresAt: null,
  plan,
};

const input = { code: 'omly-aaaa-bbbb-cccc', device_uid: 'dev-uid-1', os: 'Windows', name: 'PC-1' };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('activationService.activate', () => {
  it('rejects an unknown code', async () => {
    (licenseRepository.findByCode as any).mockResolvedValue(null);
    await expect(activationService.activate(input)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('rejects an expired license', async () => {
    (licenseRepository.findByCode as any).mockResolvedValue({
      ...activeLicense,
      expiresAt: new Date(Date.now() - 1000),
    });
    await expect(activationService.activate(input)).rejects.toBeInstanceOf(BadRequestError);
  });

  it('binds a new device when under the limit', async () => {
    (licenseRepository.findByCode as any).mockResolvedValue(activeLicense);
    (deviceRepository.findByUid as any).mockResolvedValue(null);
    (licenseRepository.countBoundDevices as any).mockResolvedValue(1);
    (deviceRepository.create as any).mockResolvedValue({ id: 'd1', deviceUid: 'dev-uid-1', licenseId: 'lic1' });

    const result = await activationService.activate(input);
    expect(result.device.id).toBe('d1');
    expect(deviceRepository.create).toHaveBeenCalledOnce();
  });

  it('rejects a new device when the limit is reached', async () => {
    (licenseRepository.findByCode as any).mockResolvedValue(activeLicense);
    (deviceRepository.findByUid as any).mockResolvedValue(null);
    (licenseRepository.countBoundDevices as any).mockResolvedValue(2); // == deviceLimit

    await expect(activationService.activate(input)).rejects.toBeInstanceOf(QuotaExceededError);
    expect(deviceRepository.create).not.toHaveBeenCalled();
  });

  it('is idempotent when the same device re-activates the same license', async () => {
    (licenseRepository.findByCode as any).mockResolvedValue(activeLicense);
    (deviceRepository.findByUid as any).mockResolvedValue({
      id: 'd1',
      deviceUid: 'dev-uid-1',
      licenseId: 'lic1',
    });
    (deviceRepository.update as any).mockResolvedValue({ id: 'd1', deviceUid: 'dev-uid-1', licenseId: 'lic1' });

    const result = await activationService.activate(input);
    expect(result.device.id).toBe('d1');
    // No seat consumed: device-limit was never checked.
    expect(licenseRepository.countBoundDevices).not.toHaveBeenCalled();
  });
});
