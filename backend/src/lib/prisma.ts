import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

export function createPrismaClient(connectionString: string): PrismaClient {
  return new PrismaClient({
    // Prisma 7 ignores `connect_timeout` in the URL, and the adapter waits forever by default.
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 15_000 }),
  });
}
