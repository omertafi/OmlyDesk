import type { Device } from '@prisma/client';
import { deviceRepository } from '../repositories/deviceRepository.js';
import { ForbiddenError, NotFoundError } from '../lib/errors.js';
import type { RegisterDeviceInput, HeartbeatInput } from '../schemas/deviceSchemas.js';

/**
 * Device lifecycle outside of activation: self-registration (pending until
 * activated/bound) and heartbeats that keep `last_seen` and status fresh.
 */
export const deviceService = {
  /**
   * Register a device by its uid. Idempotent: an existing device is updated,
   * a new one is created in `pending` status. A blocked device stays blocked.
   */
  async register(input: RegisterDeviceInput): Promise<Device> {
    const existing = await deviceRepository.findByUid(input.device_uid);
    if (existing) {
      if (existing.status === 'blocked') {
        throw new ForbiddenError('Device is blocked', 'device_blocked');
      }
      return deviceRepository.update(existing.id, {
        name: input.name,
        os: input.os,
        ip: input.ip ?? existing.ip,
        lastSeen: new Date(),
      });
    }
    return deviceRepository.create({
      deviceUid: input.device_uid,
      name: input.name,
      os: input.os,
      ip: input.ip,
      status: 'pending',
      lastSeen: new Date(),
    });
  },

  /** Heartbeat by device id: refresh last_seen / status. Blocked devices are denied. */
  async heartbeat(deviceId: string, input: HeartbeatInput): Promise<Device> {
    const device = await deviceRepository.findById(deviceId);
    if (!device) throw new NotFoundError('Device not found', 'device_not_found');
    if (device.status === 'blocked') {
      throw new ForbiddenError('Device is blocked', 'device_blocked');
    }
    return deviceRepository.update(device.id, {
      lastSeen: new Date(),
      ip: input.ip ?? device.ip,
      status: input.status ?? 'online',
    });
  },
};
