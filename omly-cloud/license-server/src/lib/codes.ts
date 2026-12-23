import { randomBytes } from 'node:crypto';
import { env } from './env.js';

/**
 * License code generation.
 *
 * Format: <PREFIX>-XXXX-XXXX-XXXX  (e.g. OMLY-7F3A-9K21-QP4M)
 * Characters are drawn from an unambiguous alphabet (no 0/O/1/I) using a CSPRNG.
 */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, no O/0/I/1
const GROUPS = 3;
const GROUP_LEN = 4;

function randomGroup(): string {
  const bytes = randomBytes(GROUP_LEN);
  let out = '';
  for (let i = 0; i < GROUP_LEN; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

/** Generate a single license code string using the configured prefix. */
export function generateLicenseCode(prefix: string = env.LICENSE_CODE_PREFIX): string {
  const groups = Array.from({ length: GROUPS }, randomGroup);
  return [prefix, ...groups].join('-');
}

/** Normalise a user-entered code: trim, uppercase. */
export function normalizeLicenseCode(code: string): string {
  return code.trim().toUpperCase();
}
