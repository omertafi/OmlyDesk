import { PrismaClient } from '@prisma/client';
import { env, isProduction } from './env.js';

/**
 * Single shared PrismaClient instance (the data-access entry point for the
 * whole app). Repositories receive this instance; nothing else should import
 * PrismaClient directly, keeping a single, unified data-access layer.
 *
 * In development we cache the client on `globalThis` so hot-reload (tsx watch)
 * does not exhaust the connection pool by creating a new client per reload.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: isProduction ? ['error', 'warn'] : ['error', 'warn'],
    datasources: { db: { url: env.DATABASE_URL } },
  });

if (!isProduction) {
  globalForPrisma.prisma = prisma;
}

export type Db = PrismaClient;
