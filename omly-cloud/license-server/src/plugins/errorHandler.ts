import type { FastifyPluginAsync, FastifyError } from 'fastify';
import fp from 'fastify-plugin';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../lib/errors.js';
import { isProduction } from '../lib/env.js';

/**
 * Centralised error handling. Every thrown error is mapped to the stable shape:
 *   { error: { code, message, details? } }
 *
 * - AppError            -> its own status/code
 * - ZodError            -> 400 validation_error with field issues
 * - Prisma known errors -> mapped (e.g. P2002 unique -> 409)
 * - anything else       -> 500 internal_error (message hidden in production)
 */
const errorHandlerPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details },
      });
    }

    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'validation_error',
          message: 'Request validation failed',
          details: error.issues.map((i) => ({
            path: i.path.join('.'),
            message: i.message,
          })),
        },
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return reply.status(409).send({
          error: { code: 'unique_violation', message: 'Resource already exists' },
        });
      }
      if (error.code === 'P2025') {
        return reply.status(404).send({
          error: { code: 'not_found', message: 'Resource not found' },
        });
      }
    }

    // Fastify's own validation / rate-limit errors carry a statusCode.
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode && statusCode < 500) {
      return reply.status(statusCode).send({
        error: { code: 'request_error', message: error.message },
      });
    }

    request.log.error({ err: error }, 'Unhandled error');
    return reply.status(500).send({
      error: {
        code: 'internal_error',
        message: isProduction ? 'Internal server error' : error.message,
      },
    });
  });

  fastify.setNotFoundHandler((request, reply) => {
    reply.status(404).send({
      error: { code: 'route_not_found', message: `Route ${request.method} ${request.url} not found` },
    });
  });
};

export default fp(errorHandlerPlugin, { name: 'error-handler' });
