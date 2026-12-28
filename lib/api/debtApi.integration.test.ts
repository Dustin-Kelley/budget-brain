import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from './db';
import { hashApiKey } from './keys';
import { handleAgentRequest } from './router';

const SCOPES = ['debts:read', 'debts:write', 'budget:write'];

async function seed() {
  const pool = getPool();
  const userId = randomUUID();
  const email = `debt-api-${userId}@example.test`;
  const token = `bb_live_${randomUUID().replaceAll('-', '')}${randomUUID().replaceAll('-', '')}`;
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
    ['Debt API test'],
  );
  const householdId = household.rows[0].id;
  await pool.query(
    `insert into public.household_sync (household_id, version, updated_at)
     values ($1, 0, now()) on conflict (household_id) do nothing`,
    [householdId],
  );
  await pool.query(`insert into public.users (id, email, household_id) values ($1, $2, $3)`, [
    userId,
    email,
    householdId,
  ]);
  await pool.query(
    `insert into public.api_keys (user_id, household_id, label, key_hash, key_prefix, scopes)
     values ($1, $2, $3, $4, $5, $6)`,
    [userId, householdId, 'test', hashApiKey(token), token.slice(0, 16), SCOPES],
  );
  return { userId, householdId, token };
}

async function call(
  method: string,
  path: string,
  token: string,
  body?: Record<string, unknown>,
  extraHeaders?: Record<string, string>,
) {
  const url = new URL(path, 'http://localhost');
  const parts = url.pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
  const headers = new Headers({ authorization: `Bearer ${token}` });
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) headers.set(key, value);
  }
  if (body) headers.set('content-type', 'application/json');
  const response = await handleAgentRequest(
    new Request(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    }),
    parts,
  );
  return { status: response.status, json: (await response.json()) as Record<string, unknown> };
}

test('update debt persists apr via interest_rate alias and rejects unknown fields', async () => {
  const seedRow = await seed();
  try {
    const created = await call(
      'POST',
      '/api/v1/debts',
      seedRow.token,
      {
        name: 'Card',
        kind: 'credit_card',
        original_balance: '1000.00',
        balance: '800.00',
        balance_as_of: '2026-01-01',
        apr: '0',
        required_payment: '25.00',
      },
      { 'idempotency-key': randomUUID() },
    );
    assert.equal(created.status, 201);
    const debtId = created.json.id as string;

    const badField = await call('PATCH', `/api/v1/debts/${debtId}`, seedRow.token, {
      interest_rate: '12.5',
      typo_field: 'nope',
    });
    assert.equal(badField.status, 422);

    const patched = await call('PATCH', `/api/v1/debts/${debtId}`, seedRow.token, {
      interest_rate: '12.5',
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.json.apr, '12.5');

    const clash = await call('PATCH', `/api/v1/debts/${debtId}`, seedRow.token, {
      apr: '1',
      interest_rate: '2',
    });
    assert.equal(clash.status, 422);

    const noop = await call('PATCH', `/api/v1/debts/${debtId}`, seedRow.token, {});
    assert.equal(noop.status, 200);
    assert.equal(noop.json.apr, '12.5');

    const halfFail = await call('PATCH', `/api/v1/debts/${debtId}`, seedRow.token, {
      interest_rate: '50',
      link_line_item_id: randomUUID(),
    });
    assert.equal(halfFail.status, 422);
    const still = await call('GET', `/api/v1/context/debts/${debtId}`, seedRow.token);
    assert.equal(still.status, 200);
    assert.equal(still.json.apr, '12.5');
  } finally {
    await getPool().query(`delete from public.debts where household_id = $1`, [seedRow.householdId]);
    await getPool().query(`delete from public.household_sync where household_id = $1`, [
      seedRow.householdId,
    ]);
    await getPool().query(`delete from public.household where id = $1`, [seedRow.householdId]);
    await getPool().query(`delete from auth.users where id = $1`, [seedRow.userId]);
    await closePool();
  }
});