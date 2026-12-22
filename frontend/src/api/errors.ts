import type { ErrorBody, ErrorCode } from './types';

/** While an answer is waited for, or asked for again. Never for something that has failed (SPEC 10). */
export const WAKING_MESSAGE = 'Waking up the server, this can take about a minute';

/** What the user reads for each code. Field errors come from `details` instead. */
const messages: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'Please check the form.',
  UNAUTHENTICATED: 'Your session has expired',
  INVALID_CREDENTIALS: 'Incorrect email or password',
  FORBIDDEN: 'You do not have permission to do this.',
  ACCOUNT_PENDING: 'Your account is waiting for approval.',
  ACCOUNT_DISABLED: 'Your account has been disabled.',
  NOT_FOUND: 'This item no longer exists.',
  CANDIDATE_OVERLAP: 'This candidate already has a meeting at this time.',
  INTERVIEWER_OVERLAP: 'Some interviewers are busy at this time.',
  MEETING_CANCELLED: 'This meeting has been cancelled.',
  MEETING_ENDED: 'This meeting has already ended.',
  MEETING_NOT_STARTED: 'This meeting has not started yet.',
  CANDIDATE_CLOSED: 'This candidate already has a final outcome.',
  CANDIDATE_HAS_UPCOMING: 'This candidate still has meetings that have not ended.',
  CANDIDATE_EXISTS: 'A candidate with this email already exists.',
  EMAIL_TAKEN: 'This email already has an account.',
  CANNOT_CHANGE_SELF: 'You cannot change your own account.',
  RATE_LIMITED: 'Too many attempts. Please try again in a minute.',
  INTERNAL_ERROR: 'Something went wrong. Please try again.',
  SERVICE_UNAVAILABLE: "We couldn't reach the server. Please try again.",
};

/** The API answered with an error from the contract. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: NonNullable<ErrorBody['details']>;
  readonly candidate: ErrorBody['candidate'];

  constructor(status: number, body: ErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.details = body.details ?? [];
    this.candidate = body.candidate;
  }
}

/** No usable answer: the network failed, or something in front of the API answered instead. */
export class UnreachableError extends Error {
  readonly status: number | undefined;
  /** The connection was open for so long that the server was probably waking up. */
  readonly afterLongWait: boolean;

  constructor(status?: number, afterLongWait = false) {
    super('The API did not give a usable answer');
    this.name = 'UnreachableError';
    this.status = status;
    this.afterLongWait = afterLongWait;
  }
}

/** Waiting longer than this means that the server is probably waking up (SPEC 10). */
export const LONG_WAIT = 5_000;

/** Something in front of the API answers, or gives up, while the API itself is still starting (SPEC 10). */
export const isWakingError = (error: unknown) =>
  error instanceof UnreachableError &&
  (error.status === undefined ? error.afterLongWait : [502, 503, 504].includes(error.status));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function isErrorResponse(value: unknown): value is { error: ErrorBody } {
  if (!isRecord(value) || !isRecord(value.error)) return false;
  const { code, message } = value.error;
  return typeof code === 'string' && Object.hasOwn(messages, code) && typeof message === 'string';
}

export const isNotFound = (error: unknown) => error instanceof ApiError && error.code === 'NOT_FOUND';

/**
 * Why something failed, once nothing is waited for any more. So also for a server that did not wake up: the user has to
 * try again, and WAKING_MESSAGE is only for the wait itself (SPEC 10).
 */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return messages[error.code];
  if (error instanceof UnreachableError) return messages.SERVICE_UNAVAILABLE;
  return messages.INTERNAL_ERROR;
}
