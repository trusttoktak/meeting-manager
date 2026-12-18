import type { FormRule } from 'antd';

/**
 * What the API accepts as an email after it has trimmed it: the email check of the zod library that it uses.
 * A looser check here would let the API answer in words of its own.
 */
const EMAIL = /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/** The same on Login and Sign Up (SPEC 4.6). The server trims the email, so it is sent as given. */
export const emailRules: FormRule[] = [
  { required: true, whitespace: true, message: 'Enter your email' },
  // The value is undefined while the field was never touched.
  { pattern: EMAIL, transform: (value?: string) => value?.trim(), message: 'Enter a valid email address' },
];
