import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Prisma } from '../../src/generated/prisma/client.js';
import { runTransaction } from '../../src/lib/transaction.js';
import { createTestDatabaseClient } from '../helpers/app.js';
import { createCandidate, resetDatabase } from '../helpers/database.js';

const db = createTestDatabaseClient();
beforeEach(() => resetDatabase(db));
afterAll(() => db.$disconnect());

describe('runTransaction', () => {
  it('runs the work again after a real deadlock, so that both sides succeed', async () => {
    const first = await createCandidate(db, 'First');
    const second = await createCandidate(db, 'Second');
    let runs = 0;
    let holding = 0;

    const lockBoth = (ids: [string, string]) =>
      runTransaction(db, async (tx) => {
        runs++;
        await tx.$queryRaw`SELECT id FROM candidates WHERE id = ${ids[0]}::uuid FOR UPDATE`;
        holding++;
        // Both transactions hold one row before either asks for the other.
        while (holding < 2) await new Promise((resolve) => setTimeout(resolve, 5));
        await tx.$queryRaw`SELECT id FROM candidates WHERE id = ${ids[1]}::uuid FOR UPDATE`;
        return 'done';
      });

    expect(await Promise.all([lockBoth([first.id, second.id]), lockBoth([second.id, first.id])])).toEqual([
      'done',
      'done',
    ]);
    expect(runs).toBe(3);
  });

  it('gives up after 3 new attempts', async () => {
    const deadlock = new Prisma.PrismaClientKnownRequestError('deadlock', { code: 'P2034', clientVersion: 'test' });
    let runs = 0;
    const work = () => {
      runs++;
      return Promise.reject(deadlock);
    };
    await expect(runTransaction(db, work)).rejects.toBe(deadlock);
    expect(runs).toBe(4);
  });

  it('does not repeat other errors', async () => {
    let runs = 0;
    const work = () => {
      runs++;
      return Promise.reject(new Error('no'));
    };
    await expect(runTransaction(db, work)).rejects.toThrow('no');
    expect(runs).toBe(1);
  });
});
