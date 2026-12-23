import type { Plan, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

/** Data access for `plans`. */
export const planRepository = {
  findById(id: string): Promise<Plan | null> {
    return prisma.plan.findUnique({ where: { id } });
  },

  findByKey(key: string): Promise<Plan | null> {
    return prisma.plan.findUnique({ where: { key } });
  },

  list(onlyActive = false): Promise<Plan[]> {
    return prisma.plan.findMany({
      where: onlyActive ? { active: true } : undefined,
      orderBy: { createdAt: 'asc' },
    });
  },

  create(data: Prisma.PlanCreateInput): Promise<Plan> {
    return prisma.plan.create({ data });
  },

  upsertByKey(key: string, create: Prisma.PlanCreateInput, update: Prisma.PlanUpdateInput) {
    return prisma.plan.upsert({ where: { key }, create, update });
  },
};
