import type { License, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

/** Data access for `licenses`. */
export const licenseRepository = {
  findById(id: string): Promise<License | null> {
    return prisma.license.findUnique({ where: { id } });
  },

  findByCode(code: string) {
    return prisma.license.findUnique({
      where: { code },
      include: { plan: true },
    });
  },

  create(data: Prisma.LicenseCreateInput): Promise<License> {
    return prisma.license.create({ data });
  },

  update(id: string, data: Prisma.LicenseUpdateInput): Promise<License> {
    return prisma.license.update({ where: { id }, data });
  },

  /** Count devices currently bound to a license (used for device-limit checks). */
  countBoundDevices(licenseId: string): Promise<number> {
    return prisma.device.count({ where: { licenseId } });
  },

  list(params: { skip?: number; take?: number; status?: License['status'] } = {}) {
    const { skip = 0, take = 50, status } = params;
    const where: Prisma.LicenseWhereInput = {};
    if (status) where.status = status;
    return prisma.$transaction([
      prisma.license.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { plan: true, user: { select: { id: true, name: true, email: true } } },
      }),
      prisma.license.count({ where }),
    ]);
  },
};
