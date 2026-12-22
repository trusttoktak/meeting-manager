import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// The adapter sends and reads times without their offset, so they are only right when the connection uses UTC.
const UTC = '-c TimeZone=UTC';

export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: addToOptions(connectionString),
      options: UTC,
      // Prisma 7 ignores `connect_timeout` in the URL, and the adapter waits forever by default.
      connectionTimeoutMillis: 15_000,
    }),
  });
}

/** When the URL has options of its own, even empty ones, `pg` uses only those, so ours have to be in the URL too. */
function addToOptions(connectionString: string): string {
  const url = URL.parse(connectionString);
  const options = url?.searchParams.get('options') ?? null;
  if (!url || options === null) return connectionString;

  url.searchParams.set('options', `${options} ${UTC}`);
  return url.href;
}
