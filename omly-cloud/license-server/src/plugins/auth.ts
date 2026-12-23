import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import { env } from '../lib/env.js';
import { ForbiddenError, UnauthorizedError } from '../lib/errors.js';

/**
 * JWT token payloads.
 * `kind` separates the two principal spaces (end-user accounts vs admins) so a
 * user token can never be used on admin routes and vice-versa.
 */
export interface UserTokenPayload {
  sub: string;
  kind: 'user';
  type: 'client' | 'public';
}

export interface AdminTokenPayload {
  sub: string;
  kind: 'admin';
  role: 'super' | 'staff';
}

export type TokenPayload = UserTokenPayload | AdminTokenPayload;

/**
 * Registers @fastify/jwt and exposes auth helpers as decorators:
 *  - fastify.signToken(payload)       -> signs a JWT
 *  - fastify.authenticateUser         -> preHandler, requires a 'user' token
 *  - fastify.authenticateAdmin        -> preHandler, requires an 'admin' token
 *  - fastify.requireRole('super')     -> preHandler factory, admin + role check
 */
const authPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(fastifyJwt, {
    secret: env.JWT_SECRET,
    sign: { expiresIn: env.JWT_EXPIRES_IN },
  });

  fastify.decorate('signToken', function (payload: TokenPayload): string {
    return fastify.jwt.sign(payload);
  });

  async function verify(request: FastifyRequest): Promise<TokenPayload> {
    try {
      await request.jwtVerify();
    } catch {
      throw new UnauthorizedError('Missing or invalid token', 'invalid_token');
    }
    return request.user as TokenPayload;
  }

  fastify.decorate('authenticateUser', async function (request: FastifyRequest) {
    const payload = await verify(request);
    if (payload.kind !== 'user') {
      throw new ForbiddenError('User token required', 'wrong_principal');
    }
  });

  fastify.decorate('authenticateAdmin', async function (request: FastifyRequest) {
    const payload = await verify(request);
    if (payload.kind !== 'admin') {
      throw new ForbiddenError('Admin token required', 'wrong_principal');
    }
  });

  fastify.decorate('requireRole', function (role: AdminTokenPayload['role']) {
    return async function (request: FastifyRequest) {
      const payload = await verify(request);
      if (payload.kind !== 'admin') {
        throw new ForbiddenError('Admin token required', 'wrong_principal');
      }
      // 'super' can do everything; 'staff' only passes a 'staff' requirement.
      if (role === 'super' && payload.role !== 'super') {
        throw new ForbiddenError('Super-admin role required', 'insufficient_role');
      }
    };
  });
};

export default fp(authPlugin, { name: 'auth' });
