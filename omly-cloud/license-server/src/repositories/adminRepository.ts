import type { Admin, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

/** Data access for `admins`. */
export const adminRepository = {
  findById(id: string): Promise<Admin | null> {
    return prisma.admin.findUnique({ where: { id } });
  },

  findByEmail(email: string): Promise<Admin | null> {
    return prisma.admin.findUnique({ where: { email } });
  },

  create(data: Prisma.AdminCreateInput): Promise<Admin> {
    return prisma.admin.create({ data });
  },

  upsertByEmail(email: string, create: Prisma.AdminCreateInput, update: Prisma.AdminUpdateInput) {
    return prisma.admin.upsert({ where: { email }, create, update });
  },
};
