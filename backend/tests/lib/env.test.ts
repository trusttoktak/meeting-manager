import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/lib/env.js';

const valid = {
  DATABASE_URL: 'postgresql://user:secret-db-password@localhost:5433/meetings',
  JWT_SECRET: 'x'.repeat(32),
  SEED_USER_PASSWORD: 'Interview#2026',
};

describe('parseEnv', () => {
  it('fills in the defaults', () => {
    expect(parseEnv(valid)).toEqual({
      ...valid,
      PORT: 3000,
      NODE_ENV: 'development',
      TRUST_PROXY: 0,
      COOKIE_SECURE: true,
    });
  });

  it('reads numbers and booleans', () => {
    const env = parseEnv({ ...valid, PORT: '4000', NODE_ENV: 'production', TRUST_PROXY: '5', COOKIE_SECURE: 'false' });
    expect(env).toMatchObject({ PORT: 4000, NODE_ENV: 'production', TRUST_PROXY: 5, COOKIE_SECURE: false });
  });

  it.each(['DATABASE_URL', 'JWT_SECRET', 'SEED_USER_PASSWORD'])('stops when %s is missing', (name) => {
    expect(() => parseEnv({ ...valid, [name]: undefined })).toThrow(name);
  });

  it.each([
    ['JWT_SECRET', 'x'.repeat(31)],
    ['SEED_USER_PASSWORD', 'too-simple'],
    ['SEED_USER_PASSWORD', 'Password1!'],
    ['TRUST_PROXY', 'true'],
    ['TRUST_PROXY', '-1'],
    ['TRUST_PROXY', ''],
    ['COOKIE_SECURE', 'no'],
    ['PORT', 'abc'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => parseEnv({ ...valid, [name]: value })).toThrow(name);
  });

  it('never prints the values', () => {
    const read = () => parseEnv({ ...valid, JWT_SECRET: 'short-secret', SEED_USER_PASSWORD: 'weak-password' });
    expect(read).toThrow(/JWT_SECRET/);
    expect(read).not.toThrow(/short-secret|weak-password|secret-db-password/);
  });
});
