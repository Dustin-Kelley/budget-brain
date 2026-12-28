import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

import { undoHouseholdActivity } from '@/lib/activity/undo';
import { closePool, getPool, withUser } from '@/lib/api/db';

async function dbReady() {
  try {
    await getPool().query('select 1');
    return true;
  } catch {
    return false;
  }
}

async function seedHousehold() {
  const pool = getPool();
  const userId = randomUUID();
  const email = `import-undo-${userId}@example.test`;
  await pool.query(
    `insert into auth.users (
       id, aud, role, email, encrypted_password, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change_token_new, email_change
     ) values (
       $1, 'authenticated', 'authenticated', $2, '', now(),
       '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
       '', '', '', ''
     )`,
    [userId, email],
  );
  const household = await pool.query<{ id: string }>(
    `insert into public.household (name) values ($1) returning id`,
    [`Import undo ${userId.slice(0, 8)}`],
  );
  const householdId = household.rows[0].id;
  await pool.query(
    `insert into public.household_sync (household_id, version, updated_at)
     values ($1, 0, now())
     on conflict (household_id) do nothing`,
    [householdId],
  );
  await pool.query(
    `insert into public.users (id, email, household_id) values ($1, $2, $3)`,
    [userId, email, householdId],
  );
  return { userId, householdId };
}

async function cleanup(householdId: string, userId: string) {
  const pool = getPool();
  await pool.query(
    `delete from public.household_activity where household_id = $1`,
    [householdId],
  );
  await pool.query(
    `delete from public.ledger_transactions where household_id = $1`,
    [householdId],
  );
  await pool.query(`delete from public.accounts where household_id = $1`, [householdId]);
  await pool.query(`delete from public.household where id = $1`, [householdId]);
  await pool.query(`delete from auth.users where id = $1`, [userId]);
}

test('ledger import_batch undo deletes rows even when snapshot updated_at is null', async (t) => {
  if (!(await dbReady())) {
    t.skip('local Postgres not available');
    return;
  }

  const seed = await seedHousehold();
  t.after(async () => {
    await cleanup(seed.householdId, seed.userId);
  });

  let activityId = '';
  let txnIds: string[] = [];

  await withUser(seed.userId, async (db) => {
    const account = await db.sql.query<{ id: string }>(
      `insert into public.accounts (household_id, name, account_type)
       values (public.current_household_id(), 'Checking', 'checking')
       returning id`,
    );
    const accountId = account.rows[0].id;
    const batchId = randomUUID();

    const txns = await db.sql.query<{ id: string }>(
      `insert into public.ledger_transactions
         (household_id, account_id, amount, posted_at, description, source, external_id)
       values
         (public.current_household_id(), $1, -12.5, '2026-01-02', 'Coffee', 'import', 'imp-1'),
         (public.current_household_id(), $1, -40, '2026-01-03', 'Groceries', 'import', 'imp-2')
       returning id`,
      [accountId],
    );
    txnIds = txns.rows.map((row) => row.id);

    const snapshot = {
      filename: 'test.csv',
      imported: txnIds.length,
      skipped_duplicates: 0,
      ledger: true,
      transactions: txnIds.map((id) => ({ id, updated_at: null })),
    };

    const activity = await db.sql.query<{ id: string }>(
      `select public.insert_household_activity(
         'user', 'create', 'import_batch', $1::uuid, null, $2, null, $3::jsonb, now(), true, null, null
       ) as id`,
      [batchId, 'Imported test.csv', JSON.stringify(snapshot)],
    );
    activityId = activity.rows[0]?.id ?? '';
    assert.ok(activityId);
  });

  const undo = await withUser(seed.userId, (db) =>
    undoHouseholdActivity(db, activityId),
  );
  assert.equal(undo.status, 200);

  const remaining = await getPool().query<{ n: number }>(
    `select count(*)::int as n from public.ledger_transactions where id = any($1::uuid[])`,
    [txnIds],
  );
  assert.equal(remaining.rows[0]?.n, 0);
});

test.after(async () => {
  await closePool();
});