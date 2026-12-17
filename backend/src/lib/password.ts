import argon2 from 'argon2';

/** 8-16 characters, with an upper case letter, a lower case letter, a number and a symbol, and nothing else. */
export const PASSWORD_PATTERN =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#$%^&*_.?-])[A-Za-z0-9!@#$%^&*_.?-]{8,16}$/;

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id, memoryCost: 19 * 1024, timeCost: 2, parallelism: 1 });
}

export function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}
