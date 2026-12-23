import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { adminService } from '../services/adminService.js';
import {
  idParam,
  assignPlanSchema,
  createLicenseSchema,
  createPlanSchema,
  blockDeviceSchema,
  usersListQuery,
  licensesListQuery,
  devicesListQuery,
} from '../schemas/adminSchemas.js';
import { publicUser, publicLicense, publicDevice } from '../lib/serialize.js';
import type { AdminTokenPayload } from '../plugins/auth.js';

/** The authenticated admin's id, for audit fields (created_by, blocked_by). */
function adminId(request: FastifyRequest): string {
  return (request.user as AdminTokenPayload).sub;
}

/**
 * Admin API. Every route in this plugin requires a valid admin token
 * (enforced by the onRequest hook). A few sensitive mutations additionally
 * require the 'super' role.
 */
export const adminRoutes: FastifyPluginAsync = async (fastify) => {
  // Gate the entire admin surface.
  fastify.addHook('onRequest', fastify.authenticateAdmin);

  // ---------------- Users ----------------
  fastify.get('/users', async (request) => {
    const q = usersListQuery.parse(request.query);
    const { items, total } = await adminService.listUsers(q);
    return {
      items: items.map((u: (typeof items)[number]) => publicUser(u as never)),
      total,
      page: q.page,
      pageSize: q.pageSize,
    };
  });

  fastify.post('/users/:id/activate', async (request) => {
    const { id } = idParam.parse(request.params);
    const user = await adminService.activateUser(id);
    return { user: publicUser(user) };
  });

  fastify.post('/users/:id/suspend', async (request) => {
    const { id } = idParam.parse(request.params);
    const user = await adminService.suspendUser(id);
    return { user: publicUser(user) };
  });

  fastify.post('/users/:id/assign-plan', async (request) => {
    const { id } = idParam.parse(request.params);
    const input = assignPlanSchema.parse(request.body);
    const user = await adminService.assignPlan(id, input);
    return { user: publicUser(user) };
  });

  // ---------------- Licenses ----------------
  fastify.get('/licenses', async (request) => {
    const q = licensesListQuery.parse(request.query);
    const { items, total } = await adminService.listLicenses(q);
    return { items, total, page: q.page, pageSize: q.pageSize };
  });

  fastify.post('/licenses', async (request, reply) => {
    const input = createLicenseSchema.parse(request.body);
    const license = await adminService.createLicense(input, adminId(request));
    return reply.status(201).send({ license: publicLicense(license) });
  });

  // ---------------- Devices ----------------
  fastify.get('/devices', async (request) => {
    const q = devicesListQuery.parse(request.query);
    const { items, total } = await adminService.listDevices(q);
    return { items, total, page: q.page, pageSize: q.pageSize };
  });

  fastify.post('/devices/:id/block', async (request) => {
    const { id } = idParam.parse(request.params);
    const input = blockDeviceSchema.parse(request.body ?? {});
    const device = await adminService.blockDevice(id, input, adminId(request));
    return { device: publicDevice(device) };
  });

  fastify.post('/devices/:id/unblock', async (request) => {
    const { id } = idParam.parse(request.params);
    const device = await adminService.unblockDevice(id);
    return { device: publicDevice(device) };
  });

  // ---------------- Plans ----------------
  fastify.get('/plans', async () => {
    const plans = await adminService.listPlans();
    return { items: plans };
  });

  // Creating a plan changes commercial terms -> super-admin only.
  fastify.post('/plans', { preHandler: fastify.requireRole('super') }, async (request, reply) => {
    const input = createPlanSchema.parse(request.body);
    const plan = await adminService.createPlan(input);
    return reply.status(201).send({ plan });
  });

  // ---------------- Stats ----------------
  fastify.get('/stats', async () => adminService.stats());
};
