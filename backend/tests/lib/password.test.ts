import { describe, expect, it } from 'vitest';
import { COMMON_PASSWORDS } from '../../src/lib/common-passwords.js';
import { PASSWORD_PATTERN, hashPassword } from '../../src/lib/password.js';

describe('hashPassword', () => {
  it('uses Argon2id with 19 MiB, 2 passes and 1 lane', async () => {
    const hash = await hashPassword('Interview#2026');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await hashPassword('Interview#2026')).not.toBe(hash);
  });
});

describe('COMMON_PASSWORDS', () => {
  it('holds only lower case entries that the password rules would accept in another case', () => {
    expect(COMMON_PASSWORDS.size).toBeGreaterThan(100);
    for (const password of COMMON_PASSWORDS) {
      expect(password).toBe(password.toLowerCase());
      expect(password.replace(/[a-z]/, (letter) => letter.toUpperCase())).toMatch(PASSWORD_PATTERN);
    }
  });
});
