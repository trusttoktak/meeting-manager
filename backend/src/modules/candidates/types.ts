import type { Outcome, Position } from '../../generated/prisma/client.js';

export interface CandidateSummary {
  id: string;
  name: string;
  email: string;
  position: Position;
  outcome: Outcome;
}
