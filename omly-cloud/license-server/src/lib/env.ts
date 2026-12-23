import { z } from 'zod';

/**
 * Centralised, validated environment configuration.
 *
 * All process.env access in the codebase goes through `env` so that a missing
 * or malformed variable fails fast at boot with a clear message, and the rest
 * of the code works with typed values.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  CORS_ORIGINS: z.string().default('*'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),

  SUPER_ADMIN_NAME: z.string().default('OMLY Super Admin'),
  SUPER_ADMIN_EMAIL: z.string().email().default('admin@omly.finance'),
  SUPER_ADMIN_PASSWORD: z.string().min(8).optional(),

  LICENSE_CODE_PREFIX: z.string().default('OMLY'),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate the current process environment.
 * Exported as a function so tests can inject a custom environment.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}

export const env = loadEnv();

export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';

/** Parse CORS_ORIGINS into either `true` (allow all) or a list of origins. */
export function corsOrigins(): true | string[] {
  if (env.CORS_ORIGINS.trim() === '*') return true;
  return env.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}
