import { describe, expect, it } from 'vitest';
import { emailRules } from '../../../src/features/auth/rules';

describe('the rules of the email field (SPEC 4.1, 4.6)', () => {
  it('check an email that was never entered without failing', () => {
    // The form gives undefined for a field that was never touched, and hides what a rule throws.
    for (const rule of emailRules) {
      if (typeof rule === 'function' || !rule.transform) continue;
      const { transform } = rule;
      expect(() => {
        transform(undefined);
      }).not.toThrow();
    }
    expect(emailRules.some((rule) => typeof rule !== 'function' && rule.transform)).toBe(true);
  });
});
