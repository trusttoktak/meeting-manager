import type { FormRule } from 'antd';
import type { PasswordRule } from './types';

/**
 * What the API accepts as an email after it has trimmed it: the email check of the zod library that it uses. For every
 * email that the user types, of a user or of a candidate. A looser check would let the API answer in words of its own.
 */
export const EMAIL = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/** The same on Login and Sign Up (SPEC 4.6). The server trims the email, so it is sent as given. */
export const emailRules: FormRule[] = [
  { required: true, whitespace: true, message: 'Enter your email' },
  // The value is undefined while the field was never touched.
  { pattern: EMAIL, transform: (value?: string) => value?.trim(), message: 'Enter a valid email address' },
];

/** SPEC 4.6, the same as the pattern of RegisterInput in openapi.yaml */
export const passwordRules: PasswordRule[] = [
  { text: '8–16 characters', isMet: (password) => password.length >= 8 && password.length <= 16 },
  { text: 'One uppercase and one lowercase letter', isMet: (password) => /[A-Z]/.test(password) && /[a-z]/.test(password) },
  { text: 'One number', isMet: (password) => /[0-9]/.test(password) },
  { text: 'One special character: ! @ # $ % ^ & * _ - . ?', isMet: (password) => /[!@#$%^&*_.?-]/.test(password) },
];

export const hasOnlyAllowedCharacters = (password: string) => /^[A-Za-z0-9!@#$%^&*_.?-]*$/.test(password);
