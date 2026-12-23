import type { User } from '@prisma/client';
import { userRepository } from '../repositories/userRepository.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { ConflictError, UnauthorizedError } from '../lib/errors.js';
import type { SignupInput, LoginInput, ForgotInput } from '../schemas/authSchemas.js';

/**
 * Account authentication logic for OmlyDesk end-user accounts (not admins).
 *
 * Returns plain domain objects; HTTP concerns (issuing JWTs, status codes)
 * live in the route layer.
 */
export const authService = {
  async signup(input: SignupInput): Promise<User> {
    const email = input.email.toLowerCase();
    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists', 'email_taken');
    }

    const passwordHash = await hashPassword(input.password);
    return userRepository.create({
      name: input.name,
      email,
      passwordHash,
      type: input.type ?? 'public',
      // New accounts start pending; an admin (or activation) moves them to active.
      status: 'pending',
    });
  },

  async login(input: LoginInput): Promise<User> {
    const email = input.email.toLowerCase();
    const user = await userRepository.findByEmail(email);
    // Use a uniform error to avoid leaking which emails exist.
    if (!user) throw new UnauthorizedError('Invalid email or password', 'invalid_credentials');

    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) throw new UnauthorizedError('Invalid email or password', 'invalid_credentials');

    if (user.status === 'suspended') {
      throw new UnauthorizedError('This account is suspended', 'account_suspended');
    }
    return user;
  },

  /**
   * Password reset request.
   *
   * Email delivery is out of scope for this backend (no mailer configured yet),
   * so this always responds success and does not reveal whether the email
   * exists. When a mail provider is wired up, enqueue a reset token here.
   */
  async forgot(input: ForgotInput): Promise<{ email: string }> {
    const email = input.email.toLowerCase();
    // Intentionally no-op beyond lookup to avoid account enumeration.
    await userRepository.findByEmail(email);
    return { email };
  },
};
