import type { Prisma, User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

/**
 * Data access for `users`. The service layer calls these methods and never
 * touches PrismaClient directly, so query logic lives in one place per entity.
 */
export const userRepository = {
  findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  },

  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  create(data: Prisma.UserCreateInput): Promise<User> {
    return prisma.user.create({ data });
  },

  update(id: string, data: Prisma.UserUpdateInput): Promise<User> {
    return prisma.user.update({ where: { id }, data });
  },

  list(params: { skip?: number; take?: number; status?: User['status']; type?: User['type'] } = {}) {
    const { skip = 0, take = 50, status, type } = params;
    const where: Prisma.UserWhereInput = {};
    if (status) where.status = status;
    if (type) where.type = type;
    return prisma.$transaction([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { plan: true },
      }),
      prisma.user.count({ where }),
    ]);
  },

  count(where: Prisma.UserWhereInput = {}): Promise<number> {
    return prisma.user.count({ where });
  },
};
