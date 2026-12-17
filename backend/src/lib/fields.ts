import { z } from 'zod';
import { COMMON_PASSWORDS } from './common-passwords.js';
import { PASSWORD_PATTERN } from './password.js';

/** PostgreSQL cannot store the NUL character in text. */
const WITHOUT_NUL = /^[^\0]*$/;

/** Trimmed text. An empty value is allowed: add `.min(1)` with `requiredText` when it is not. */
export const text = (max: number) =>
  z
    .string('Enter text.')
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .regex(WITHOUT_NUL, 'This text contains a character that is not allowed.');

export const requiredText = (max: number, message: string) =>
  z
    .string(message)
    .trim()
    .min(1, message)
    .max(max, `Use at most ${max} characters.`)
    .regex(WITHOUT_NUL, 'This text contains a character that is not allowed.');

/** Trimmed and stored in lower case, so that the same address always compares equal. */
export const emailField = z
  .string('Enter an email.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email.').max(254, 'Use at most 254 characters.'));

/** A password that someone chooses. Never trimmed or changed, so that they can log in with exactly what they typed. */
export const newPasswordField = z
  .string('Enter a password.')
  .regex(PASSWORD_PATTERN, {
    message: 'Use 8-16 characters with upper case, lower case, a number and one of ! @ # $ % ^ & * _ - . ?',
    abort: true,
  })
  .refine((password) => !COMMON_PASSWORDS.has(password.toLowerCase()), 'This password is too easy to guess');

export const idField = (message: string) => z.guid(message).toLowerCase();

const DATE_MESSAGE = 'Enter a date and time with a time zone.';

/** Needs `Z` or an offset. An offset can push the year out of the range that PostgreSQL and ISO strings share. */
export const dateTimeField = z.iso
  .datetime({ offset: true, error: DATE_MESSAGE })
  .transform((value) => new Date(value))
  .refine((date) => date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999, DATE_MESSAGE);

/** The body of a PATCH: any of the fields, but at least one. */
export const changesSchema = <Shape extends z.ZodRawShape>(shape: Shape) =>
  z
    .strictObject(shape)
    .partial()
    .refine((input) => Object.keys(input).length > 0, {
      message: 'Send at least one field to change.',
      // A body with only unknown fields already has its own error.
      when: ({ issues }) => issues.length === 0,
    });
