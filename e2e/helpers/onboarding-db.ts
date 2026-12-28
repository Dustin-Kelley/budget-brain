import pg from 'pg';

const { Client } = pg;

export async function markOnboardingComplete(email: string) {
  const connectionString =
    process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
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