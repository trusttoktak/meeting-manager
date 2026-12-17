import { z } from 'zod';
import { PASSWORD_PATTERN } from './password.js';

const integer = z.string().regex(/^\d+$/, 'must be a whole number').transform(Number);

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  SEED_USER_PASSWORD: z.string().regex(PASSWORD_PATTERN, 'must follow the password rules'),
  PORT: integer.default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  /** Number of proxies in front of the backend, used to find the real client IP. */
  TRUST_PROXY: integer.default(0),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
});

export type Env = z.infer<typeof envSchema>;

/** Throws an error that names the wrong variables but never shows their values. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const name = issue.path.join('.');
    return `${name}: ${source[name] === undefined ? 'is missing' : issue.message}`;
  });
  throw new Error(`Invalid environment variables\n  ${problems.join('\n  ')}`);
}
