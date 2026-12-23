import type { FastifyPluginAsync } from 'fastify';
import { authService } from '../services/authService.js';
import { adminAuthService } from '../services/adminAuthService.js';
import { signupSchema, loginSchema, forgotSchema } from '../schemas/authSchemas.js';
import { publicUser, publicAdmin } from '../lib/serialize.js';

/**
 * Account auth routes (end-user accounts) plus admin login.
 * Routes parse+validate input with Zod, delegate to services, then sign JWTs.
 */
export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /auth/signup
  fastify.post('/auth/signup', async (request, reply) => {
    const input = signupSchema.parse(request.body);
    const user = await authService.signup(input);
    const token = fastify.signToken({ sub: user.id, kind: 'user', type: user.type });
    return reply.status(201).send({ user: publicUser(user), token });
  });

  // POST /auth/login
  fastify.post('/auth/login', async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const user = await authService.login(input);
    const token = fastify.signToken({ sub: user.id, kind: 'user', type: user.type });
    return reply.send({ user: publicUser(user), token });
  });

  // POST /auth/forgot
  fastify.post('/auth/forgot', async (request, reply) => {
    const input = forgotSchema.parse(request.body);
    await authService.forgot(input);
    // Always generic to avoid account enumeration.
    return reply.send({
      message: 'If an account exists for this email, a reset link will be sent.',
    });
  });

  // POST /auth/admin/login — admin principal space.
  fastify.post('/auth/admin/login', async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const admin = await adminAuthService.login(input);
    const token = fastify.signToken({ sub: admin.id, kind: 'admin', role: admin.role });
    return reply.send({ admin: publicAdmin(admin), token });
  });
};
