import type { CandidateSummary } from './types.js';

export function toCandidate({ id, name, email, position, outcome }: CandidateSummary): CandidateSummary {
  return { id, name, email, position, outcome };
}
