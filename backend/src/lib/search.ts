/** A case-insensitive "contains" filter. Prisma passes `%`, `_` and `\` on as LIKE wildcards, so escape them. */
export const containsText = (value: string) =>
  ({ contains: value.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' }) as const;
