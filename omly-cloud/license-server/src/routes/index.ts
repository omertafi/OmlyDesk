import type { FastifyPluginAsync } from 'fastify';
import { authRoutes } from './auth.js';
import { activateRoutes } from './activate.js';
import { deviceRoutes } from './devices.js';
import { adminRoutes } from './admin.js';

/**
 * Mounts all v1 API routes under /api/v1.
 * Public: auth, activate, devices/sessions. Protected: /admin/*.
 */
export const apiV1: FastifyPluginAsync = async (fastify) => {
  await fastify.register(authRoutes);
  await fastify.register(activateRoutes);
  await fastify.register(deviceRoutes);
  await fastify.register(adminRoutes, { prefix: '/admin' });
};
