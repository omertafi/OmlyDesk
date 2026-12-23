import type { FastifyPluginAsync } from 'fastify';
import { activationService } from '../services/activationService.js';
import { activateSchema } from '../schemas/deviceSchemas.js';
import { publicDevice, publicLicense } from '../lib/serialize.js';

/**
 * POST /activate
 * Validates a license code, enforces the device limit, binds the device, and
 * returns a device-scoped JWT the OmlyDesk client can use for heartbeats and
 * session calls.
 */
export const activateRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post('/activate', async (request, reply) => {
    const input = activateSchema.parse(request.body);
    const { device, license, plan } = await activationService.activate(input);

    // Device-scoped token (kind 'user', carrying the plan owner type if any).
    const token = fastify.signToken({
      sub: device.id,
      kind: 'user',
      type: 'client',
    });

    return reply.status(200).send({
      token,
      device: publicDevice(device),
      license: publicLicense(license),
      plan: {
        id: plan.id,
        key: plan.key,
        name: plan.name,
        deviceLimit: plan.deviceLimit,
        dailyMinutes: plan.dailyMinutes,
      },
    });
  });
};
