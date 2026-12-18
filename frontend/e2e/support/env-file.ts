/**
 * Names of the settings in an env file whose value has a # outside quotes. process.loadEnvFile reads such a # as the
 * start of a comment, so the value loses its end, as the default password of the sample accounts does.
 */
export function cutByComment(text: string): string[] {
  const names: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match?.[1]) continue;
    const value = match[2] ?? '';
    if (!/^["'`]/.test(value) && value.includes('#')) names.push(match[1]);
  }
  return names;
}
