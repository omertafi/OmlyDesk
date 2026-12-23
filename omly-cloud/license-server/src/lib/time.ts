/**
 * Time helpers for daily-quota enforcement.
 *
 * "Today" is computed in UTC so the quota window is deterministic and testable.
 * If OMLY later wants Gulf Standard Time (UTC+4) day boundaries, change these
 * two functions only.
 */

/** Start of the current UTC day (00:00:00.000). */
export function startOfUtcDay(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Start of the next UTC day. */
export function startOfNextUtcDay(now: Date = new Date()): Date {
  const start = startOfUtcDay(now);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

/** Whole minutes between two instants (floored, never negative). */
export function minutesBetween(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  if (ms <= 0) return 0;
  return Math.floor(ms / 60000);
}
