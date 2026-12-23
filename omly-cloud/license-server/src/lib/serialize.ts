import type { Admin, Device, License, Session, User } from '@prisma/client';

/**
 * Response serializers. Their single job is to strip secrets (password hashes)
 * and present stable, camel-cased JSON. Having them in one place guarantees a
 * hash can never leak through a hand-rolled response object.
 */

export function publicUser(user: User & { plan?: unknown }) {
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

export function publicAdmin(admin: Admin) {
  const { passwordHash: _omit, ...rest } = admin;
  return rest;
}

export function publicDevice(device: Device & Record<string, unknown>) {
  return device;
}

export function publicLicense(license: License & Record<string, unknown>) {
  return license;
}

export function publicSession(session: Session) {
  return session;
}
