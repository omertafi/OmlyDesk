import bcrypt from 'bcryptjs';
import { env } from './env.js';

/**
 * Password hashing helpers. bcrypt cost factor comes from BCRYPT_ROUNDS.
 * Keeping this isolated means the hashing algorithm can be swapped in one place.
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
