import type { CandidateSummary } from '../modules/candidates/types.js';

/** Codes that this backend sends. The full list is in `docs/openapi.yaml`. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'ACCOUNT_PENDING'
  | 'ACCOUNT_DISABLED'
  | 'NOT_FOUND'
  | 'CANDIDATE_OVERLAP'
  | 'INTERVIEWER_OVERLAP'
  | 'MEETING_CANCELLED'
  | 'MEETING_ENDED'
  | 'MEETING_NOT_STARTED'
  | 'CANDIDATE_CLOSED'
  | 'CANDIDATE_HAS_UPCOMING'
  | 'CANDIDATE_EXISTS'
  | 'EMAIL_TAKEN'
  | 'CANNOT_CHANGE_SELF'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE';

export interface ErrorDetail {
  field: string;
  message: string;
}

interface AppErrorOptions {
  details?: ErrorDetail[] | undefined;
  /** Only with `CANDIDATE_EXISTS` */
  candidate?: CandidateSummary | undefined;
  cause?: unknown;
}

/** An error that is safe to show to the client. */
export class AppError extends Error {
  readonly details: ErrorDetail[] | undefined;
  readonly candidate: CandidateSummary | undefined;

  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    { details, candidate, cause }: AppErrorOptions = {},
  ) {
    super(message, { cause });
    this.name = 'AppError';
    this.details = details;
    this.candidate = candidate;
  }
}

export const validationError = (details: ErrorDetail[]) =>
  new AppError(400, 'VALIDATION_ERROR', 'Please check the form.', { details });
export const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Please log in.');
export const forbidden = () => new AppError(403, 'FORBIDDEN', 'You do not have permission to do this.');
export const notFound = () => new AppError(404, 'NOT_FOUND', 'Not found.');
