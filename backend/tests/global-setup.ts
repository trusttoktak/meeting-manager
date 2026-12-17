import { migrateDatabase, waitForDatabase } from '../src/lib/database.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { getTestDatabaseUrl } from './helpers/test-database-url.js';

export default async function setup(): Promise<void> {
  const url = getTestDatabaseUrl();
  await createDatabaseIfMissing(url);
  await migrateDatabase(url);
}

async function createDatabaseIfMissing(url: string): Promise<void> {
  const adminUrl = new URL(url);
  const name = adminUrl.pathname.slice(1);
  adminUrl.pathname = '/postgres';

  const admin = createPrismaClient(adminUrl.toString());
  try {
    await waitForDatabase(admin);
    const found = await admin.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${name}`;
    if (found.length === 0) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${name.replaceAll('"', '""')}"`);
    }
  } finally {
    await admin.$disconnect();
  }
}
