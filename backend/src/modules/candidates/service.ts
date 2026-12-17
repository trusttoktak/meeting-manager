import type { Candidate, Position, Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import type { CandidateSummary } from './types.js';

/** The names used on screen and in generated meeting titles. */
export const POSITION_LABELS: Record<Position, string> = {
  SOFTWARE_ENGINEER: 'Software Engineer',
  BACKEND_ENGINEER: 'Backend Engineer',
  FRONTEND_ENGINEER: 'Frontend Engineer',
  FULLSTACK_ENGINEER: 'Full Stack Engineer',
  QA_ENGINEER: 'QA Engineer',
  DEVOPS_ENGINEER: 'DevOps Engineer',
};

export function toCandidate({ id, name, email, position, outcome }: CandidateSummary): CandidateSummary {
  return { id, name, email, position, outcome };
}

/** Locks the row until the transaction ends, so that nobody can close the candidate meanwhile (R12, R13). */
export async function lockCandidate(tx: Prisma.TransactionClient, id: string): Promise<Candidate | null> {
  await tx.$queryRaw`SELECT id FROM candidates WHERE id = ${id}::uuid FOR UPDATE`;
  return tx.candidate.findUnique({ where: { id } });
}

/** R14. Call it after the unique constraint on the email has rejected a write, outside that transaction. */
export async function candidateExists(db: PrismaClient, email: string): Promise<AppError> {
  const existing = await db.candidate.findUnique({ where: { email } });
  return new AppError(409, 'CANDIDATE_EXISTS', 'A candidate with this email already exists.', {
    candidate: existing ? toCandidate(existing) : undefined,
  });
}
