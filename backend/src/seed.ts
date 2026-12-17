import type { Prisma, PrismaClient } from './generated/prisma/client.js';
import { hashPassword } from './lib/password.js';
import { runTransaction } from './lib/transaction.js';
import { buildSampleData } from './sample-data.js';

const DEMO_ACCOUNTS = {
  recruiter: { name: 'Demo Recruiter', email: 'recruiter@example.com', role: 'RECRUITER', status: 'ACTIVE' },
  dan: { name: 'Dan', email: 'dan@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  mia: { name: 'Mia', email: 'mia@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  ploy: { name: 'Ploy', email: 'ploy@example.com', role: 'INTERVIEWER', status: 'ACTIVE' },
  nok: { name: 'Nok', email: 'nok@example.com', role: 'INTERVIEWER', status: 'PENDING' },
} as const satisfies Record<string, Omit<Prisma.UserCreateInput, 'passwordHash'>>;

type DemoAccount = (typeof DEMO_ACCOUNTS)[keyof typeof DEMO_ACCOUNTS];

/** Runs every time the server starts. Writes directly to the database, without going through the services. */
export async function seedDatabase(db: PrismaClient, password: string): Promise<void> {
  const { recruiter, dan, mia, ploy, nok } = DEMO_ACCOUNTS;
  const userIds = {
    recruiter: await saveAccount(db, recruiter, password),
    dan: await saveAccount(db, dan, password),
    mia: await saveAccount(db, mia, password),
    ploy: await saveAccount(db, ploy, password),
  };
  await saveAccount(db, nok, password);

  await runTransaction(db, async (tx) => {
    // Two servers can start at the same moment. The second one waits here and then finds the data of the first.
    await tx.$executeRaw`LOCK TABLE candidates IN SHARE ROW EXCLUSIVE MODE`;
    if ((await tx.candidate.count()) > 0) return;

    const rows = buildSampleData(new Date(), userIds);
    await tx.candidate.createMany({ data: rows.candidates });
    await tx.candidateNote.createMany({ data: rows.notes });
    await tx.meeting.createMany({ data: rows.meetings });
    await tx.meetingInterviewer.createMany({ data: rows.interviewers });
    await tx.meetingActivity.createMany({ data: rows.activities });
    await tx.feedback.createMany({ data: rows.feedback });
  });
}

async function saveAccount(db: PrismaClient, account: DemoAccount, password: string): Promise<string> {
  const { role, status } = account;
  const passwordHash = await hashPassword(password);
  const { id } = await db.user.upsert({
    where: { email: account.email },
    create: { ...account, passwordHash },
    // Someone may have disabled a demo account, so every start makes them usable again.
    update: { role, status, passwordHash },
  });
  return id;
}
