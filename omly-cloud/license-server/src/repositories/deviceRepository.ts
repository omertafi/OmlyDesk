import type { Device, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

/** Data access for `devices`. */
export const deviceRepository = {
  findById(id: string): Promise<Device | null> {
    return prisma.device.findUnique({ where: { id } });
  },

  findByUid(deviceUid: string): Promise<Device | null> {
    return prisma.device.findUnique({ where: { deviceUid } });
  },

  create(data: Prisma.DeviceCreateInput): Promise<Device> {
    return prisma.device.create({ data });
  },

  update(id: string, data: Prisma.DeviceUpdateInput): Promise<Device> {
    return prisma.device.update({ where: { id }, data });
  },

  list(params: { skip?: number; take?: number; status?: Device['status'] } = {}) {
    const { skip = 0, take = 50, status } = params;
    const where: Prisma.DeviceWhereInput = {};
    if (status) where.status = status;
    return prisma.$transaction([
      prisma.device.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          owner: { select: { id: true, name: true, email: true } },
          license: { select: { id: true, code: true } },
        },
      }),
      prisma.device.count({ where }),
    ]);
  },

  count(where: Prisma.DeviceWhereInput = {}): Promise<number> {
    return prisma.device.count({ where });
  },
};
