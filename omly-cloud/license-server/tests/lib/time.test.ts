import { describe, it, expect } from 'vitest';
import { startOfUtcDay, startOfNextUtcDay, minutesBetween } from '../../src/lib/time.js';

describe('time helpers', () => {
  it('computes start of UTC day', () => {
    const d = new Date('2026-12-24T15:42:10.000Z');
    expect(startOfUtcDay(d).toISOString()).toBe('2026-12-24T00:00:00.000Z');
  });

  it('computes start of next UTC day', () => {
    const d = new Date('2026-12-24T15:42:10.000Z');
    expect(startOfNextUtcDay(d).toISOString()).toBe('2026-12-25T00:00:00.000Z');
  });

  it('floors minutes between two instants', () => {
    const a = new Date('2026-12-24T10:00:00.000Z');
    const b = new Date('2026-12-24T10:45:59.000Z');
    expect(minutesBetween(a, b)).toBe(45);
  });

  it('never returns negative minutes', () => {
    const a = new Date('2026-12-24T10:00:00.000Z');
    const b = new Date('2026-12-24T09:00:00.000Z');
    expect(minutesBetween(a, b)).toBe(0);
  });
});
