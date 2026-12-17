import type { Prisma, PrismaClient } from './generated/prisma/client.js';
import { hashPassword } from './lib/password.js';

const DEMO_ACCOUNTS = [
  { name: 'Demo Recruiter', email: 'recruiter@example.com', role: 'RECRUITER', status: 'ACTIVE' },
  { name: 'Dan', email: 'dan@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Mia', email: 'mia@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Ploy', email: 'ploy@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  { name: 'Nok', email: 'nok@example.com', role: 'INTERVIEWER', status: 'PENDING' },
] as const satisfies Omit<Prisma.UserCreateInput, 'passwordHash'>[];

/** Runs every time the server starts. Writes directly to the database, without going through the services. */
export async function seedDatabase(db: PrismaClient, password: string): Promise<void> {
  for (const account of DEMO_ACCOUNTS) {
    const { role, status } = account;
    const passwordHash = await hashPassword(password);
    await db.user.upsert({
      where: { email: account.email },
      create: { ...account, passwordHash },
      // Someone may have disabled a demo account, so every start makes them usable again.
      update: { role, status, passwordHash },
    });
  }
}
