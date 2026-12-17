import { parseEnv } from '../src/lib/env.js';
import { createPrismaClient } from '../src/lib/prisma.js';
import { seedDatabase } from '../src/seed.js';

// `npm run db:seed`. The server also seeds by itself when it starts.
const env = parseEnv(process.env);
const db = createPrismaClient(env.DATABASE_URL);
try {
  await seedDatabase(db, env.SEED_USER_PASSWORD);
} finally {
  await db.$disconnect();
}
