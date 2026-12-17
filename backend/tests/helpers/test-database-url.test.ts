import { describe, expect, it } from 'vitest';
import { getTestDatabaseUrl } from './test-database-url.js';

describe('getTestDatabaseUrl', () => {
  it('refuses a database whose name does not end with _test', () => {
    expect(() => getTestDatabaseUrl('postgresql://u:p@localhost:5433/meetings')).toThrow('_test');
    expect(() => getTestDatabaseUrl('postgresql://u:p@localhost:5433/meetings?x=_test')).toThrow('_test');
  });

  it('accepts a test database', () => {
    const url = 'postgresql://u:p@db:5432/ci_test';
    expect(getTestDatabaseUrl(url)).toBe(url);
  });
});
