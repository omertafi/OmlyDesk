import { describe, it, expect } from 'vitest';
import { generateLicenseCode, normalizeLicenseCode } from '../../src/lib/codes.js';

describe('license codes', () => {
  it('matches the OMLY-XXXX-XXXX-XXXX format', () => {
    const code = generateLicenseCode('OMLY');
    expect(code).toMatch(/^OMLY-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  it('never contains ambiguous characters (0 O 1 I)', () => {
    for (let i = 0; i < 200; i++) {
      const groups = generateLicenseCode().split('-').slice(1).join('');
      expect(groups).not.toMatch(/[01OI]/);
    }
  });

  it('is reasonably unique across many generations', () => {
    const set = new Set<string>();
    for (let i = 0; i < 1000; i++) set.add(generateLicenseCode());
    expect(set.size).toBe(1000);
  });

  it('respects a custom prefix', () => {
    expect(generateLicenseCode('DESK').startsWith('DESK-')).toBe(true);
  });

  it('normalizes codes to trimmed uppercase', () => {
    expect(normalizeLicenseCode('  omly-ab12-cd34-ef56 ')).toBe('OMLY-AB12-CD34-EF56');
  });
});
