const DEFAULT_URL = 'postgresql://meetings:meetings@localhost:5433/meetings_test';

/** Tests delete every row, so refuse any database that is not clearly a test one. */
export function getTestDatabaseUrl(value = process.env.TEST_DATABASE_URL): string {
  const url = value || DEFAULT_URL;
  const databaseName = new URL(url).pathname.slice(1);
  if (!databaseName.endsWith('_test')) {
    throw new Error(`Refusing to run tests on "${databaseName}": the database name must end with "_test".`);
  }
  return url;
}
