import { z } from 'zod';

/** Pagination shared by list endpoints. */
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
export type Pagination = z.infer<typeof paginationQuery>;

export const idParam = z.object({ id: z.string().min(1) });

export const assignPlanSchema = z.object({
  plan_id: z.string().min(1),
});
export type AssignPlanInput = z.infer<typeof assignPlanSchema>;

export const createLicenseSchema = z.object({
  plan_id: z.string().min(1),
  user_id: z.string().min(1).optional(),
  // Optional override; defaults to the plan's device_limit.
  device_limit: z.coerce.number().int().min(1).max(100).optional(),
  // ISO date string; optional (perpetual if omitted).
  expires_at: z.string().datetime().optional(),
});
export type CreateLicenseInput = z.infer<typeof createLicenseSchema>;

export const blockDeviceSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
});
export type BlockDeviceInput = z.infer<typeof blockDeviceSchema>;

export const createPlanSchema = z.object({
  key: z.string().min(1).max(60),
  name: z.string().min(1).max(120),
  device_limit: z.coerce.number().int().min(1).max(100),
  daily_minutes: z.coerce.number().int().min(1).max(100000).nullable().optional(),
  price_aed: z.coerce.number().min(0).nullable().optional(),
  period: z.enum(['month', 'year']).nullable().optional(),
  active: z.boolean().optional(),
});
export type CreatePlanInput = z.infer<typeof createPlanSchema>;

export const usersListQuery = paginationQuery.extend({
  status: z.enum(['pending', 'active', 'suspended']).optional(),
  type: z.enum(['client', 'public']).optional(),
});

export const licensesListQuery = paginationQuery.extend({
  status: z.enum(['active', 'expired', 'suspended']).optional(),
});

export const devicesListQuery = paginationQuery.extend({
  status: z.enum(['online', 'offline', 'pending', 'blocked']).optional(),
});
