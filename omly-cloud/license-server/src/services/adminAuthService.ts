import type { Admin } from '@prisma/client';
import { adminRepository } from '../repositories/adminRepository.js';
import { verifyPassword } from '../lib/password.js';
import { UnauthorizedError } from '../lib/errors.js';
import type { LoginInput } from '../schemas/authSchemas.js';

/** Admin login (separate principal space from end-user accounts). */
export const adminAuthService = {
  async login(input: LoginInput): Promise<Admin> {
    const email = input.email.toLowerCase();
    const admin = await adminRepository.findByEmail(email);
    if (!admin) throw new UnauthorizedError('Invalid email or password', 'invalid_credentials');
    const ok = await verifyPassword(input.password, admin.passwordHash);
    if (!ok) throw new UnauthorizedError('Invalid email or password', 'invalid_credentials');
    return admin;
  },
};
