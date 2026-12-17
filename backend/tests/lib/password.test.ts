import { describe, expect, it } from 'vitest';
import { hashPassword } from '../../src/lib/password.js';

describe('hashPassword', () => {
  it('uses Argon2id with 19 MiB, 2 passes and 1 lane', async () => {
    const hash = await hashPassword('Interview#2026');
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(await hashPassword('Interview#2026')).not.toBe(hash);
  });
});
