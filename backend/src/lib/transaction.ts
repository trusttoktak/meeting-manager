import { Prisma, type PrismaClient } from '../generated/prisma/client.js';

const MAX_RETRIES = 3;

/** Waiting for a connection or another booking can take longer than Prisma's default limits of 2 and 5 seconds. */
export const TRANSACTION_LIMITS = { maxWait: 15_000, timeout: 15_000 };

/**
 * Runs `work` in a transaction. Simultaneous bookings can deadlock on the exclusion constraints, and PostgreSQL then
 * cancels one of them (40P01), so that one starts again from the beginning. `work` must not have other side effects.
 */
export async function runTransaction<T>(
  db: PrismaClient,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let retry = 0; ; retry++) {
    try {
      return await db.$transaction(work, TRANSACTION_LIMITS);
    } catch (error) {
      if (!isDeadlock(error) || retry >= MAX_RETRIES) throw error;
    }
  }
}

function isDeadlock(error: unknown): boolean {
  // Prisma reports 40P01 as P2034 from its own queries, and inside P2010 from raw queries.
  return isPrismaError(error) && (error.code === 'P2034' || postgresErrorOf(error)?.originalCode === '40P01');
}

/** The name of the exclusion constraint that PostgreSQL rejected (23P01), if that is what went wrong. */
export function violatedExclusion(error: unknown): string | undefined {
  const cause = isPrismaError(error) ? postgresErrorOf(error) : undefined;
  if (cause?.originalCode !== '23P01') return undefined;
  return /exclusion constraint "([^"]+)"/.exec(cause.originalMessage ?? '')?.[1];
}

export function isUniqueViolation(error: unknown): boolean {
  return isPrismaError(error) && error.code === 'P2002';
}

function isPrismaError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}

interface PostgresError {
  originalCode?: string;
  originalMessage?: string;
}

/** Where the pg adapter keeps the original error. `tests/prisma/constraints.test.ts` checks these fields. */
function postgresErrorOf(error: Prisma.PrismaClientKnownRequestError): PostgresError | undefined {
  const adapterError = error.meta?.driverAdapterError as { cause?: PostgresError } | undefined;
  return adapterError?.cause;
}
