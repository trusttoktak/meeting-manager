import { migrateDatabase, waitForDatabase } from '../src/lib/database.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { getTestDatabaseUrl } from './helpers/test-database-url.js';

export default async function setup(): Promise<void> {
  const url = getTestDatabaseUrl();
  await createDatabaseIfMissing(url);
  await migrateDatabase(url);
  await removeLeftovers(url);
}

/** Some tests make a write fail or change the time zone. That stays behind when someone stops the tests halfway. */
async function removeLeftovers(url: string): Promise<void> {
  const db = createPrismaClient(url);
  try {
    await db.$executeRaw`ALTER TABLE meeting_activities DROP CONSTRAINT IF EXISTS always_fails`;
    await db.$executeRaw`ALTER TABLE feedback DROP CONSTRAINT IF EXISTS always_fails`;
    await db.$executeRaw`
      DO $$ BEGIN EXECUTE format('ALTER DATABASE %I RESET timezone', current_database()); END $$`;
  } finally {
    await db.$disconnect();
  }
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
