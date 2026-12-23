import type { FastifyPluginAsync } from 'fastify';
import { deviceService } from '../services/deviceService.js';
import { sessionService } from '../services/sessionService.js';
import {
  registerDeviceSchema,
  heartbeatSchema,
  deviceIdParam,
  sessionStartSchema,
  sessionStopSchema,
} from '../schemas/deviceSchemas.js';
import { publicDevice, publicSession } from '../lib/serialize.js';

/**
 * Device + session routes used by the OmlyDesk client.
 *
 * On heartbeat we also run quota enforcement: if a limited device has used up
 * its daily minutes, any open session is stopped and the response says so.
 */
export const deviceRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /devices/register
  fastify.post('/devices/register', async (request, reply) => {
    const input = registerDeviceSchema.parse(request.body);
    // Capture client IP if not supplied.
    const device = await deviceService.register({ ...input, ip: input.ip ?? request.ip });
    return reply.status(201).send({ device: publicDevice(device) });
  });

  // POST /devices/:id/heartbeat
  fastify.post('/devices/:id/heartbeat', async (request, reply) => {
    const { id } = deviceIdParam.parse(request.params);
    const input = heartbeatSchema.parse(request.body ?? {});
    const device = await deviceService.heartbeat(id, { ...input, ip: input.ip ?? request.ip });
    const enforcement = await sessionService.enforceAndMaybeStop(id);
    return reply.send({
      device: publicDevice(device),
      quota: enforcement.quota,
      sessionStopped: enforcement.stopped,
    });
  });

  // POST /sessions/start
  fastify.post('/sessions/start', async (request, reply) => {
    const input = sessionStartSchema.parse(request.body);
    const { session, quota } = await sessionService.start(input.device_uid);
    return reply.status(201).send({ session: publicSession(session), quota });
  });

  // POST /sessions/stop
  fastify.post('/sessions/stop', async (request, reply) => {
    const input = sessionStopSchema.parse(request.body);
    const session = await sessionService.stop(input.session_id);
    return reply.send({ session: publicSession(session) });
  });
};
