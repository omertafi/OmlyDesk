import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  // `type` is optional; public self-signups default to 'public'.
  type: z.enum(['client', 'public']).optional(),
});
export type SignupInput = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotSchema = z.object({
  email: z.string().email().max(200),
});
export type ForgotInput = z.infer<typeof forgotSchema>;
