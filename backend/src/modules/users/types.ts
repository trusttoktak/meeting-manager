import type { Role } from '../../generated/prisma/client.js';

export interface InterviewerResponse {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** `null` when no time was sent */
  available: boolean | null;
}
