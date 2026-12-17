// Read once per test file. Otherwise times that should be equal or touch differ when a minute passes in between.
const now = new Date();
now.setUTCSeconds(0, 0);

/** A whole minute that many hours from now, as the API prints it. Negative values are in the past. */
export function hoursFromNow(hours: number): string {
  return new Date(now.getTime() + hours * 3_600_000).toISOString();
}
