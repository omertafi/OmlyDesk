import { z } from 'zod';

export const activateSchema = z.object({
  code: z.string().min(4).max(64),
  device_uid: z.string().min(4).max(200),
  os: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
});
export type ActivateInput = z.infer<typeof activateSchema>;

export const registerDeviceSchema = z.object({
  device_uid: z.string().min(4).max(200),
  name: z.string().min(1).max(120),
  os: z.string().min(1).max(100),
  ip: z.string().max(64).optional(),
});
export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;

export const heartbeatSchema = z.object({
  ip: z.string().max(64).optional(),
  // Optional explicit status hint from the client (online/offline).
  status: z.enum(['online', 'offline']).optional(),
});
export type HeartbeatInput = z.infer<typeof heartbeatSchema>;

export const deviceIdParam = z.object({
  id: z.string().min(1),
});

export const sessionStartSchema = z.object({
  device_uid: z.string().min(4).max(200),
});
export type SessionStartInput = z.infer<typeof sessionStartSchema>;

export const sessionStopSchema = z.object({
  session_id: z.string().min(1),
});
export type SessionStopInput = z.infer<typeof sessionStopSchema>;
