import pg from 'pg';

import { resolveDatabaseUrl } from '../../lib/api/db';

const { Client } = pg;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function markOnboardingComplete(email: string) {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for e2e onboarding setup');
  }
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const result = await client.query(
      `update public.users
       set onboarding_completed_at = coalesce(onboarding_completed_at, now()),
           onboarding_skipped_connect = true
       where email = $1
       returning id`,
      [email],
    );
    if (result.rowCount === 0) {
      throw new Error(`Could not find public.users row for ${email}`);
    }
  } finally {
    await client.end();
  }
}

export async function markOnboardingCompleteWhenReady(email: string, timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      await markOnboardingComplete(email);
      return;
    } catch (error) {
      lastError = error;
      await sleep(500);
    }
  }
  throw lastError ?? new Error(`Timed out waiting for user row for ${email}`);
}