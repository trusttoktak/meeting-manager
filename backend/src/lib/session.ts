import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

export const SESSION_COOKIE = 'session';
const SESSION_SECONDS = 8 * 60 * 60;

const payloadSchema = z.object({ sub: z.uuid() });

/** The token holds only the user id. Role and status are read from the database on every request. */
export function createSessionToken(userId: string, secret: string): string {
  return jwt.sign({}, secret, { algorithm: 'HS256', subject: userId, expiresIn: SESSION_SECONDS });
}

/** Returns the user id, or `null` when the token is expired, forged or malformed. */
export function readSessionToken(token: string, secret: string): string | null {
  try {
    return payloadSchema.parse(jwt.verify(token, secret, { algorithms: ['HS256'] })).sub;
  } catch {
    return null;
  }
}

export function readSessionCookie(header: string | undefined): string | undefined {
  const prefix = `${SESSION_COOKIE}=`;
  return header
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
}

export function sessionCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: SESSION_SECONDS * 1000 };
}
