import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cutByComment } from './env-file.ts';

// Settings of this machine, such as E2E_PASSWORD, may be kept in frontend/.env.e2e, which git ignores like every .env file.
// What the environment sets already wins.
const ENV_FILE = path.resolve(import.meta.dirname, '../../.env.e2e');
/** What to do about a password that is not taken, as the one of the sample accounts has a # */
export const QUOTES_HINT = 'In frontend/.env.e2e, a value with # must be in quotes, such as E2E_PASSWORD="…": without them, # starts a comment.';

if (existsSync(ENV_FILE)) {
  // Only the names: the values may be passwords.
  const cut = cutByComment(readFileSync(ENV_FILE, 'utf8'));
  if (cut.length > 0) throw new Error(`${cut.join(', ')} would lose everything after its #. ${QUOTES_HINT}`);
  process.loadEnvFile(ENV_FILE);
}

/**
 * Where the end-to-end tests run and what they keep. They run only against the whole app on this machine, as Docker
 * Compose starts it, or in CI: never against a site that is deployed (SPEC 10). Data that they make starts with "e2e-".
 */

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/** The app as nginx serves it, with the API under /api */
export const BASE_URL = (() => {
  const value = process.env.E2E_BASE_URL ?? 'http://localhost:8080';
  const url = new URL(value);
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error(`E2E_BASE_URL must be the app on this machine (localhost or 127.0.0.1), not ${url.hostname}.`);
  }
  return url.origin;
})();

/** The recruiter of the sample data (SPEC 7) */
/** The window and theme of the phone (SPEC 10: the path of the recruiter at 360px) */
export const PHONE_DARK = { viewport: { width: 360, height: 780 }, colorScheme: 'dark' } as const;

export const RECRUITER_EMAIL = process.env.E2E_RECRUITER_EMAIL ?? 'recruiter@example.com';

/** The password of the sample accounts. Only from the environment: never written in a file. */
export function samplePassword() {
  const value = process.env.E2E_PASSWORD;
  if (!value) throw new Error(`Set E2E_PASSWORD to the password of the sample accounts (SEED_USER_PASSWORD of the app). ${QUOTES_HINT}`);
  return value;
}

/** Where the tests keep what they make: test-results/ is not part of git. */
export const OUT_DIR = path.resolve(import.meta.dirname, '../../test-results/e2e');
export const SHOTS_DIR = path.join(OUT_DIR, 'shots');
/** The sessions of the run: beside the report, not in its folder, which CI keeps for anyone who can open the run */
export const AUTH_DIR = path.resolve(import.meta.dirname, '../../test-results/e2e-sessions');
export const RECRUITER_STATE = path.join(AUTH_DIR, 'recruiter.json');
/** The session of the recruiter who logged in on a phone, for the path of the recruiter at 360px (SPEC 10) */
export const RECRUITER_PHONE_STATE = path.join(AUTH_DIR, 'recruiter-phone.json');
export const INTERVIEWER_STATE = path.join(AUTH_DIR, 'interviewer.json');
export const RUN_FILE = path.join(OUT_DIR, '.run.json');

/** What the setup made for this run, for the tests and the report */
export interface RunState {
  /** In every name and email of this run */
  runId: string;
  /** An interviewer only for this run, so that its meetings cannot overlap those of the sample data (R8) */
  interviewer: { id: string; name: string; email: string };
  browser: string;
}

export function saveRun(state: RunState) {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(RUN_FILE, JSON.stringify(state, null, 2));
}

export function readRun(): RunState {
  return JSON.parse(readFileSync(RUN_FILE, 'utf8')) as RunState;
}

/** Null before the setup has run, such as when it failed */
export function findRun(): RunState | null {
  try {
    return readRun();
  } catch {
    return null;
  }
}

/** The timezone of the browser in every test, so that times read the same on every machine */
export const TIMEZONE = 'Asia/Bangkok';
