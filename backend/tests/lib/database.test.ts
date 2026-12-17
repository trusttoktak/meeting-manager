import { describe, expect, it } from 'vitest';
import { waitForDatabase } from '../../src/lib/database.js';
import { createPrismaClient } from '../../src/lib/prisma.js';
import { getTestDatabaseUrl } from '../helpers/test-database-url.js';

describe('waitForDatabase', () => {
  it('keeps trying until the database answers', async () => {
    const down = createPrismaClient('postgresql://meetings:meetings@127.0.0.1:1/meetings_test');
    const up = createPrismaClient(getTestDatabaseUrl());
    let calls = 0;
    // The first two attempts go to a closed port, the third to the real database.
    const waking: Parameters<typeof waitForDatabase>[0] = {
      $queryRaw: ((...args: Parameters<typeof up.$queryRaw>) =>
        (++calls < 3 ? down : up).$queryRaw(...args)) as typeof up.$queryRaw,
    };

    await waitForDatabase(waking, { delayMs: 1 });

    expect(calls).toBe(3);
    await Promise.all([down.$disconnect(), up.$disconnect()]);
  });

  it('gives up after 5 attempts', async () => {
    const down = createPrismaClient('postgresql://meetings:meetings@127.0.0.1:1/meetings_test');
    let calls = 0;
    const counted: Parameters<typeof waitForDatabase>[0] = {
      $queryRaw: ((...args: Parameters<typeof down.$queryRaw>) => {
        calls++;
        return down.$queryRaw(...args);
      }) as typeof down.$queryRaw,
    };

    await expect(waitForDatabase(counted, { delayMs: 1 })).rejects.toThrow();

    expect(calls).toBe(5);
    await down.$disconnect();
  });
});
