import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 no longer reads `.env` by itself. Variables that are already set win over the file.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Falls back to an empty string so that `prisma generate` works without a database.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
