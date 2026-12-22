import { createApp } from './app.js';
import { migrateDatabase, waitForDatabase } from './lib/database.js';
import { parseEnv } from './lib/env.js';
import { closeServer, keepConnectionsOpen } from './lib/http-server.js';
import { logger } from './lib/logger.js';
import { createPrismaClient } from './lib/prisma.js';
import { seedDatabase } from './seed.js';

// Registered before the slow start-up steps: as PID 1 in a container, Node ignores signals without a handler.
let stop = (): void => process.exit(0);
process.once('SIGTERM', () => stop());
process.once('SIGINT', () => stop());

async function start(): Promise<void> {
  const env = parseEnv(process.env);
  const db = createPrismaClient(env.DATABASE_URL);

  await waitForDatabase(db);
  await migrateDatabase(env.DATABASE_URL);
  await seedDatabase(db, env.SEED_USER_PASSWORD);

  const server = createApp(db, env).listen(env.PORT, (error) => {
    if (error) fail(error);
    logger.info({ port: env.PORT }, 'Server is listening');
  });
  keepConnectionsOpen(server);
  stop = () => {
    void closeServer(server)
      .then(() => db.$disconnect())
      .finally(() => process.exit(0));
  };
}

function fail(error: unknown): never {
  logger.fatal({ err: error }, 'Server could not start');
  process.exit(1);
}

start().catch(fail);
