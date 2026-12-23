import type { Device, License, Plan } from '@prisma/client';
import { licenseRepository } from '../repositories/licenseRepository.js';
import { deviceRepository } from '../repositories/deviceRepository.js';
import { normalizeLicenseCode } from '../lib/codes.js';
import { BadRequestError, NotFoundError, QuotaExceededError } from '../lib/errors.js';
import type { ActivateInput } from '../schemas/deviceSchemas.js';

export interface ActivationResult {
  device: Device;
  license: License;
  plan: Plan;
}

/**
 * License activation: validate a code, enforce the device limit, and bind the
 * device to the license. A device is identified by its stable `device_uid`.
 *
 * Re-activating with the same code + device_uid is idempotent (does not consume
 * another seat); activating a *new* device beyond the limit is rejected.
 */
export const activationService = {
  async activate(input: ActivateInput): Promise<ActivationResult> {
    const code = normalizeLicenseCode(input.code);
    const license = await licenseRepository.findByCode(code);
    if (!license) throw new NotFoundError('License code not found', 'license_not_found');

    if (license.status !== 'active') {
      throw new BadRequestError(`License is ${license.status}`, 'license_not_active');
    }
    if (license.expiresAt && license.expiresAt.getTime() < Date.now()) {
      throw new BadRequestError('License has expired', 'license_expired');
    }

    const plan = license.plan;
    const existing = await deviceRepository.findByUid(input.device_uid);

    // Already bound to this same license -> idempotent refresh, no new seat.
    if (existing && existing.licenseId === license.id) {
      const device = await deviceRepository.update(existing.id, {
        name: input.name,
        os: input.os,
        status: 'online',
        lastSeen: new Date(),
      });
      return { device, license, plan };
    }

    // Enforce device limit against currently bound devices.
    const bound = await licenseRepository.countBoundDevices(license.id);
    if (bound >= license.deviceLimit) {
      throw new QuotaExceededError(
        `Device limit reached for this license (${license.deviceLimit})`,
        'device_limit_reached',
        { deviceLimit: license.deviceLimit, bound },
      );
    }

    let device: Device;
    if (existing) {
      // Device exists but bound elsewhere / unbound -> rebind to this license.
      device = await deviceRepository.update(existing.id, {
        name: input.name,
        os: input.os,
        status: 'online',
        lastSeen: new Date(),
        license: { connect: { id: license.id } },
        ...(license.userId ? { owner: { connect: { id: license.userId } } } : {}),
      });
    } else {
      device = await deviceRepository.create({
        deviceUid: input.device_uid,
        name: input.name,
        os: input.os,
        status: 'online',
        lastSeen: new Date(),
        license: { connect: { id: license.id } },
        ...(license.userId ? { owner: { connect: { id: license.userId } } } : {}),
      });
    }

    return { device, license, plan };
  },
};
