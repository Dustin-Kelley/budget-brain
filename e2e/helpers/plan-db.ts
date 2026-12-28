import pg from 'pg';

import { resolveDatabaseUrl } from '../../lib/api/db';

const { Client } = pg;

async function withLocalClient<T>(fn: (client: pg.Client) => Promise<T>): Promise<T> {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for e2e database helpers');
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

/** Remove prior e2e income rows so Playwright retries start from a clean month. */
export async function clearE2eIncomeForMonth(month: number, year: number) {
  await withLocalClient((client) =>
    client.query(
      `delete from public.income
       where month = $1 and year = $2 and name like 'E2E Paycheck%'`,
      [month, year],
    ),
  );
}