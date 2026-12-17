import { z } from 'zod';
import { emailField } from '../../lib/fields.js';

/** The password format is not checked here: a wrong password is just a wrong password. */
export const loginSchema = z.strictObject({
  email: emailField,
  password: z.string('Enter your password.').min(1, 'Enter your password.').max(128, 'Use at most 128 characters.'),
});

export type LoginInput = z.infer<typeof loginSchema>;
