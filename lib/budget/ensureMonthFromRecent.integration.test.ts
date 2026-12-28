import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool, withUser } from '@/lib/api/db';

async function seedHousehold() {
  const pool = getPool();
  const userId = randomUUID();
  const email = `ensure-month-${userId}@example.test`;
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
    [`Ensure month ${userId.slice(0, 8)}`],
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
  await pool.query(`delete from public.transactions where household_id = $1`, [householdId]);
  await pool.query(`delete from public.income where household_id = $1`, [householdId]);
  await pool.query(`delete from public.line_items where category_id in (
    select id from public.categories where household_id = $1
  )`, [householdId]);
  await pool.query(`delete from public.budget_month_bootstrap where household_id = $1`, [
    householdId,
  ]);
  await pool.query(`delete from public.categories where household_id = $1`, [householdId]);
  await pool.query(`delete from public.household where id = $1`, [householdId]);
  await pool.query(`delete from auth.users where id = $1`, [userId]);
}

test('ensure_budget_month_from_recent copies the most recent earlier plan', async (t) => {
  const seed = await seedHousehold();
  t.after(async () => {
    await cleanup(seed.householdId, seed.userId);
  });

  await withUser(seed.userId, async (db) => {
    const category = await db.sql.query<{ id: string }>(
      `insert into public.categories
         (name, household_id, month, year, color, sort_order)
       values ('Home', public.current_household_id(), 1, 2026, 'honey', 1)
       returning id`,
    );
    const categoryId = category.rows[0].id;
    await db.sql.query(
      `insert into public.line_items
         (name, category_id, created_by, planned_amount, month, year)
       values ('Rent', $1, auth.uid(), 1500, 1, 2026)`,
      [categoryId],
    );
    await db.sql.query(
      `insert into public.income
         (name, amount, created_by, household_id, month, year)
       values ('Paycheck', 4000, auth.uid(), public.current_household_id(), 1, 2026)`,
    );

    const first = await db.sql.query<{ payload: { status: string; copied: boolean } }>(
      `select public.ensure_budget_month_from_recent(4, 2026) as payload`,
    );
    assert.equal(first.rows[0]?.payload.status, 'copied');
    assert.equal(first.rows[0]?.payload.copied, true);

    const groups = await db.sql.query<{ name: string | null; month: number; year: number }>(
      `select name, trunc(month)::int as month, trunc(year)::int as year
       from public.categories
       order by month`,
    );
    assert.equal(groups.rows.length, 2);
    assert.equal(groups.rows[1].month, 4);
    assert.equal(groups.rows[1].name, 'Home');

    const income = await db.sql.query<{ amount: string }>(
      `select amount::text from public.income where month = 4 and year = 2026`,
    );
    assert.equal(income.rows[0]?.amount, '4000');

    const txns = await db.sql.query<{ n: number }>(
      `select count(*)::int as n from public.transactions where month = 4 and year = 2026`,
    );
    assert.equal(txns.rows[0]?.n, 0);

    const second = await db.sql.query<{ payload: { status: string } }>(
      `select public.ensure_budget_month_from_recent(4, 2026) as payload`,
    );
    assert.equal(second.rows[0]?.payload.status, 'already_has_plan');
  });
});

test('ensure_budget_month_from_recent does not duplicate target income', async (t) => {
  const seed = await seedHousehold();
  t.after(async () => {
    await cleanup(seed.householdId, seed.userId);
  });

  await withUser(seed.userId, async (db) => {
    await db.sql.query(
      `insert into public.categories
         (name, household_id, month, year, color, sort_order)
       values ('Source', public.current_household_id(), 1, 2026, 'honey', 1)`,
    );
    await db.sql.query(
      `insert into public.income
         (name, amount, created_by, household_id, month, year)
       values ('Source pay', 1000, auth.uid(), public.current_household_id(), 1, 2026)`,
    );
    await db.sql.query(
      `insert into public.income
         (name, amount, created_by, household_id, month, year)
       values ('Already here', 50, auth.uid(), public.current_household_id(), 3, 2026)`,
    );
    const result = await db.sql.query<{ payload: { status: string } }>(
      `select public.ensure_budget_month_from_recent(3, 2026) as payload`,
    );
    assert.equal(result.rows[0]?.payload.status, 'copied');
    const income = await db.sql.query<{ n: number }>(
      `select count(*)::int as n from public.income where month = 3 and year = 2026`,
    );
    assert.equal(income.rows[0]?.n, 1);
  });
});

test('ensure_budget_month_from_recent is race-safe across concurrent calls', async (t) => {
  const seed = await seedHousehold();
  t.after(async () => {
    await cleanup(seed.householdId, seed.userId);
  });

  await withUser(seed.userId, async (db) => {
    await db.sql.query(
      `insert into public.categories
         (name, household_id, month, year, color, sort_order)
       values ('Bills', public.current_household_id(), 2, 2026, 'rose', 1)`,
    );
  });

  const outcomes = await Promise.all(
    Array.from({ length: 6 }, () =>
      withUser(seed.userId, async (db) => {
        const row = await db.sql.query<{ payload: { status: string; copied: boolean } }>(
          `select public.ensure_budget_month_from_recent(6, 2026) as payload`,
        );
        return row.rows[0]?.payload;
      }),
    ),
  );

  const copied = outcomes.filter((row) => row?.status === 'copied');
  const settled = outcomes.filter(
    (row) => row?.status === 'copied' || row?.status === 'already_has_plan',
  );
  assert.equal(copied.length, 1);
  assert.equal(settled.length, 6);

  const count = await getPool().query<{ n: number }>(
    `select count(*)::int as n from public.categories where household_id = $1 and month = 6 and year = 2026`,
    [seed.householdId],
  );
  assert.equal(count.rows[0]?.n, 1);
});

test.after(async () => {
  await closePool();
});