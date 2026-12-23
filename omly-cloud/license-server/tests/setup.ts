/**
 * Test environment bootstrap. Runs before any test module is imported, so the
 * validated `env` (src/lib/env.ts) sees sane values and never touches a real DB.
 * Repositories/prisma are mocked per-test, so DATABASE_URL just needs to exist.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-value-at-least-16-chars-long';
process.env.DATABASE_URL = 'postgresql://user:pass@localhost:5432/test?schema=public';
process.env.DIRECT_URL = process.env.DATABASE_URL;
process.env.BCRYPT_ROUNDS = '4';
process.env.SUPER_ADMIN_PASSWORD = 'test-password';
process.env.LICENSE_CODE_PREFIX = 'OMLY';
