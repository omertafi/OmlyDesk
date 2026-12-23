import type { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma.js';

/** Liveness and readiness probes. */
export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  // Liveness: process is up.
  fastify.get('/health', async () => ({ status: 'ok', time: new Date().toISOString() }));

  // Readiness: can reach the database.
  fastify.get('/ready', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'ready' };
    } catch {
      return reply.status(503).send({ status: 'not_ready' });
    }
  });
};
