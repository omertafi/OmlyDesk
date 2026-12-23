import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { env, corsOrigins, isTest } from './lib/env.js';
import authPlugin from './plugins/auth.js';
import errorHandlerPlugin from './plugins/errorHandler.js';
import { healthRoutes } from './routes/health.js';
import { apiV1 } from './routes/index.js';

/**
 * Build a fully-wired Fastify instance. Exported (not auto-started) so tests
 * can build an app, inject requests, and close it cleanly.
 */
export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: isTest
      ? false
      : {
          level: env.LOG_LEVEL,
          transport:
            env.NODE_ENV === 'development'
              ? { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } }
              : undefined,
        },
    trustProxy: true,
    disableRequestLogging: isTest,
  });

  // Security headers.
  await app.register(helmet, { contentSecurityPolicy: false });

  // CORS.
  await app.register(cors, {
    origin: corsOrigins(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // Basic rate limiting (per IP). Disabled under test for deterministic runs.
  if (!isTest) {
    await app.register(rateLimit, {
      max: 300,
      timeWindow: '1 minute',
    });
  }

  // Cross-cutting plugins.
  await app.register(errorHandlerPlugin);
  await app.register(authPlugin);

  // Routes.
  await app.register(healthRoutes);
  await app.register(apiV1, { prefix: '/api/v1' });

  return app;
}
