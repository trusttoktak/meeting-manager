import { z } from 'zod';
import { emailField, newPasswordField, requiredText } from '../../lib/fields.js';

/** The password format is not checked here: a wrong password is just a wrong password. */
export const loginSchema = z.strictObject({
  email: emailField,
  password: z.string('Enter your password.').min(1, 'Enter your password.').max(128, 'Use at most 128 characters.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.strictObject({
  name: requiredText(100, 'Enter your name.'),
  email: emailField,
  password: newPasswordField,
});

export type RegisterInput = z.infer<typeof registerSchema>;
