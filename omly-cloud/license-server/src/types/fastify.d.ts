import '@fastify/jwt';
import type { preHandlerHookHandler } from 'fastify';
import type { TokenPayload, AdminTokenPayload } from '../plugins/auth.js';

declare module 'fastify' {
  interface FastifyInstance {
    signToken(payload: TokenPayload): string;
    authenticateUser: preHandlerHookHandler;
    authenticateAdmin: preHandlerHookHandler;
    requireRole(role: AdminTokenPayload['role']): preHandlerHookHandler;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: TokenPayload;
    user: TokenPayload;
  }
}
