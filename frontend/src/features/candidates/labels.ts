import type { Candidate, Position } from '../../api/types';

export const positionLabels: Record<Position, string> = {
  SOFTWARE_ENGINEER: 'Software Engineer',
  BACKEND_ENGINEER: 'Backend Engineer',
  FRONTEND_ENGINEER: 'Frontend Engineer',
  FULLSTACK_ENGINEER: 'Full Stack Engineer',
  QA_ENGINEER: 'QA Engineer',
  DEVOPS_ENGINEER: 'DevOps Engineer',
};

export const outcomeLabels: Record<Candidate['outcome'], string> = {
  IN_PROGRESS: 'In progress',
  PASSED: 'Passed',
  REJECTED: 'Rejected',
};

export const positionOptions = Object.entries(positionLabels).map(([value, label]) => ({ value: value as Position, label }));

/** Also the title that the API gives to a meeting without one (SPEC 2) */
export const candidateHeading = ({ name, position }: Pick<Candidate, 'name' | 'position'>) => `${name} – ${positionLabels[position]}`;
