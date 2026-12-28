import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from '@/lib/api/db';
import { hashApiKey } from '@/lib/api/keys';
import type { ApiCaller } from '@/lib/api/authenticate';
import { registerBudgetBrainTools } from './registerTools';

type ToolResult = {
  isError?: boolean;
  content: { type: 'text'; text: string }[];
};

async function cleanup(caller: ApiCaller) {
  const pool = getPool();
  await pool.query(`delete from public.household_activity where household_id = $1`, [
    caller.householdId,
  ]);
  await pool.query(
    `delete from public.line_items where category_id in (
       select id from public.categories where household_id = $1
     )`,
    [caller.householdId],
  );
  await pool.query(`delete from public.categories where household_id = $1`, [caller.householdId]);
  await pool.query(`delete from public.household where id = $1`, [caller.householdId]);
  await pool.query(`delete from auth.users where id = $1`, [caller.userId]);
}

async function seedCaller() {
  const userId = randomUUID();
  const email = `move-${userId}@example.test`;
  await getPool().query(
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
  const household = await getPool().query<{ id: string }>(
    `insert into public.household (name) values ('Move test') returning id`,
  );
  const householdId = household.rows[0].id;
  await getPool().query(
    `insert into public.household_sync (household_id, version, updated_at)
     values ($1, 0, now()) on conflict (household_id) do nothing`,
    [householdId],
  );
  await getPool().query(`insert into public.users (id, email, household_id) values ($1, $2, $3)`, [
    userId,
    email,
    householdId,
  ]);
  const key = await getPool().query<{ id: string }>(
    `insert into public.api_keys (user_id, household_id, label, key_hash, key_prefix, scopes)
     values ($1, $2, 'test', $3, 'bb_live_test', $4)
     returning id`,
    [userId, householdId, hashApiKey(`bb_live_${userId}`), ['budget:write']],
  );
  const caller: ApiCaller = {
    kind: 'api_key',
    userId,
    householdId,
    apiKeyId: key.rows[0].id,
    apiKeyLabel: 'test',
    scopes: ['budget:write'],
  };
  return caller;
}

function moveHandler(caller: ApiCaller) {
  const handlers = new Map<string, (args: unknown) => Promise<ToolResult>>();
  registerBudgetBrainTools(
    {
      registerTool(name: string, _config: unknown, handler: (args: unknown) => Promise<ToolResult>) {
        handlers.set(name, handler);
      },
    } as never,
    () => caller,
  );
  const move = handlers.get('move_money_between_categories');
  assert.ok(move);
  return move;
}

async function seedEnvelopes(caller: ApiCaller) {
  const category = await getPool().query<{ id: string }>(
    `insert into public.categories (name, household_id, month, year, color, sort_order)
     values ('Home', $1, 12, 2026, 'honey', 1)
     returning id`,
    [caller.householdId],
  );
  const items = await getPool().query<{ id: string; name: string }>(
    `insert into public.line_items (name, category_id, created_by, planned_amount, month, year)
     values ('Rent', $1, $2, 100, 12, 2026), ('Food', $1, $2, 40, 12, 2026)
     returning id, name`,
    [category.rows[0].id, caller.userId],
  );
  const rent = items.rows.find((row) => row.name === 'Rent');
  const food = items.rows.find((row) => row.name === 'Food');
  assert.ok(rent);
  assert.ok(food);
  return { rentId: rent.id, foodId: food.id };
}

test('move money hides unexpected database errors', async (t) => {
  const caller = await seedCaller();
  t.after(async () => {
    await cleanup(caller);
  });

  const result = await moveHandler(caller)({
    from_line_item_id: 'not-a-uuid',
    to_line_item_id: '22222222-2222-4222-8222-222222222222',
    amount: '10.00',
  });

  const text = result.content[0]?.text ?? '';
  assert.equal(result.isError, true);
  assert.equal(text, 'Could not move money.');
  assert.equal(text.toLowerCase().includes('invalid input syntax'), false);
  assert.equal(text.toLowerCase().includes('uuid'), false);
});

test('move money updates both envelopes', async (t) => {
  const caller = await seedCaller();
  t.after(async () => {
    await cleanup(caller);
  });
  const { rentId, foodId } = await seedEnvelopes(caller);

  const result = await moveHandler(caller)({
    from_line_item_id: rentId,
    to_line_item_id: foodId,
    amount: '15.00',
  });

  assert.equal(result.isError, undefined);
  const amounts = await getPool().query<{ id: string; planned_amount: string }>(
    `select id, planned_amount::text from public.line_items where id = any($1::uuid[])`,
    [[rentId, foodId]],
  );
  const byId = new Map(amounts.rows.map((row) => [row.id, Number(row.planned_amount)]));
  assert.equal(byId.get(rentId), 85);
  assert.equal(byId.get(foodId), 55);
});

test.after(async () => {
  await closePool();
});
