import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import type { PrismaClient } from '../generated/prisma/client.js';

const run = promisify(execFile);
const require = createRequire(import.meta.url);

/** Waits for a database that is still starting or waking up. Throws the last error when it never answers. */
export async function waitForDatabase(
  db: Pick<PrismaClient, '$queryRaw'>,
  { attempts = 5, delayMs = 2_000 }: { attempts?: number; delayMs?: number } = {},
): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await db.$queryRaw`SELECT 1`;
      return;
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

/** Applies pending migrations once. A broken migration must stop the start-up, so there is no retry. */
export async function migrateDatabase(databaseUrl: string): Promise<void> {
  await run(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}
