import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from './db';
import { hashApiKey } from './keys';
import { handleAgentRequest } from './router';

const FULL_SCOPES = ['budget:read', 'budget:write', 'debts:read', 'debts:write'];

type Seed = {
  userId: string;
  householdId: string;
  token: string;
  keyId: string;
};

async function insertKey(
  userId: string,
  householdId: string,
  label: string,
  scopes: string[],
) {
  const token = `bb_live_${randomUUID().replaceAll('-', '')}${randomUUID().replaceAll('-', '')}`;
  const key = await getPool().query<{ id: string }>(
    `insert into public.api_keys
       (user_id, household_id, label, key_hash, key_prefix, scopes)
     values ($1, $2, $3, $4, $5, $6)
     returning id`,
    [userId, householdId, label, hashApiKey(token), token.slice(0, 16), scopes],
  );
  return { token, keyId: key.rows[0].id };
}

async function seedUser(label: string, scopes: string[]): Promise<Seed> {
  const pool = getPool();
  const userId = randomUUID();
  const email = `agent-${label}-${userId}@example.test`;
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
    [`Household ${label}`],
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
  const key = await pool.query<{ id: string }>(
    `insert into public.api_keys
       (user_id, household_id, label, key_hash, key_prefix, scopes)
     values ($1, $2, $3, $4, $5, $6)
     returning id`,
    [userId, householdId, label, hashApiKey(token), token.slice(0, 16), scopes],
  );
  return { userId, householdId, token, keyId: key.rows[0].id };
}

async function cleanup(seeds: Seed[]) {
  if (seeds.length === 0) return;
  const pool = getPool();
  const households = seeds.map((seed) => seed.householdId);
  const users = seeds.map((seed) => seed.userId);
  await pool.query(`delete from public.transactions where household_id = any($1::uuid[])`, [
    households,
  ]);
  await pool.query(`delete from public.income where household_id = any($1::uuid[])`, [households]);
  await pool.query(`delete from public.categories where household_id = any($1::uuid[])`, [
    households,
  ]);
  await pool.query(`delete from public.debts where household_id = any($1::uuid[])`, [households]);
  await pool.query(`delete from public.household where id = any($1::uuid[])`, [households]);
  await pool.query(`delete from auth.users where id = any($1::uuid[])`, [users]);
}

async function call(
  method: string,
  path: string,
  token: string | null,
  body?: Record<string, unknown>,
  headers?: Record<string, string>,
) {
  const url = new URL(path, 'http://localhost');
  const parts = url.pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
  const requestHeaders = new Headers(headers);
  if (token) requestHeaders.set('authorization', `Bearer ${token}`);
  if (body) requestHeaders.set('content-type', 'application/json');
  const response = await handleAgentRequest(
    new Request(url, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    }),
    parts,
  );
  const json = (await response.json()) as Record<string, unknown>;
  return { status: response.status, json };
}

test('agent API isolates households and honors keys, scopes, and retries', async () => {
  const seeds: Seed[] = [];
  try {
    const homeA = await seedUser('a', FULL_SCOPES);
    const homeB = await seedUser('b', FULL_SCOPES);
    const readOnly = await seedUser('read', ['budget:read']);
    seeds.push(homeA, homeB, readOnly);

    const health = await call('GET', '/api/v1/health', null);
    assert.equal(health.status, 200);

    const missing = await call('GET', '/api/v1/budget-months/January-2026/income', null);
    assert.equal(missing.status, 401);

    const badMonth = await call(
      'GET',
      '/api/v1/context/budget-month?month=2026-01',
      homeA.token,
    );
    assert.equal(badMonth.status, 400);

    const created = await call(
      'POST',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
      { name: 'Paycheck A', amount: '1000.00' },
      { 'idempotency-key': '11111111-1111-4111-8111-111111111111' },
    );
    assert.equal(created.status, 201);
    const incomeId = created.json.id;
    assert.equal(typeof incomeId, 'string');

    const replay = await call(
      'POST',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
      { name: 'Paycheck A', amount: '1000.00' },
      { 'idempotency-key': '11111111-1111-4111-8111-111111111111' },
    );
    assert.equal(replay.status, 201);
    assert.equal(replay.json.id, incomeId);

    const conflict = await call(
      'POST',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
      { name: 'Different', amount: '5.00' },
      { 'idempotency-key': '11111111-1111-4111-8111-111111111111' },
    );
    assert.equal(conflict.status, 409);

    const noKey = await call(
      'POST',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
      { name: 'No key', amount: '1.00' },
    );
    assert.equal(noKey.status, 400);

    const seenByA = await call(
      'GET',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
    );
    assert.equal(seenByA.status, 200);
    const rowsA = seenByA.json.data as { name: string }[];
    assert.equal(rowsA.some((row) => row.name === 'Paycheck A'), true);

    const seenByB = await call(
      'GET',
      '/api/v1/budget-months/January-2026/income',
      homeB.token,
    );
    assert.equal(seenByB.status, 200);
    const rowsB = seenByB.json.data as { name: string }[];
    assert.equal(rowsB.some((row) => row.name === 'Paycheck A'), false);

    const crossWrite = await call(
      'PATCH',
      `/api/v1/income/${incomeId}`,
      homeB.token,
      { name: 'Stolen' },
    );
    assert.equal(crossWrite.status, 404);

    const denied = await call(
      'POST',
      '/api/v1/budget-months/January-2026/income',
      readOnly.token,
      { name: 'Nope', amount: '1.00' },
      { 'idempotency-key': '22222222-2222-4222-8222-222222222222' },
    );
    assert.equal(denied.status, 403);

    const txnBody = {
      amount: '12.50',
      description: 'Coffee',
      date: '2026-01-15',
      kind: 'expense',
      external_id: 'bank-txn-100',
    };
    const txn = await call(
      'POST',
      '/api/v1/budget-months/January-2026/transactions',
      homeA.token,
      txnBody,
      { 'idempotency-key': '33333333-3333-4333-8333-333333333333' },
    );
    assert.equal(txn.status, 201);
    assert.equal(txn.json.created_by, null);
    assert.equal(txn.json.external_id, 'bank-txn-100');

    const duplicate = await call(
      'POST',
      '/api/v1/budget-months/January-2026/transactions',
      homeA.token,
      txnBody,
      { 'idempotency-key': '44444444-4444-4444-8444-444444444444' },
    );
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.json.id, txn.json.id);

    const otherHousehold = await call(
      'POST',
      '/api/v1/budget-months/January-2026/transactions',
      homeB.token,
      txnBody,
      { 'idempotency-key': '55555555-5555-4555-8555-555555555555' },
    );
    assert.equal(otherHousehold.status, 201);
    assert.notEqual(otherHousehold.json.id, txn.json.id);

    const second = await call(
      'POST',
      '/api/v1/budget-months/January-2026/transactions',
      homeA.token,
      { ...txnBody, external_id: 'bank-txn-200', description: 'Tea' },
      { 'idempotency-key': '66666666-6666-4666-8666-666666666666' },
    );
    assert.equal(second.status, 201);

    const collision = await call(
      'PATCH',
      `/api/v1/budget-transactions/${txn.json.id}`,
      homeA.token,
      { external_id: 'bank-txn-200' },
    );
    assert.equal(collision.status, 409);

    const crossPatch = await call(
      'PATCH',
      `/api/v1/budget-transactions/${otherHousehold.json.id}`,
      homeA.token,
      { description: 'Stolen' },
    );
    assert.equal(crossPatch.status, 404);

    const profileKey = await insertKey(homeA.userId, homeA.householdId, 'profile', [
      'profile:write',
    ]);
    const tooWide = await call(
      'POST',
      '/api/v1/api-keys',
      profileKey.token,
      {
        label: 'Too wide',
        scopes: ['budget:write', 'debts:write', 'budget:danger', 'household:admin'],
      },
      { 'idempotency-key': '77777777-7777-4777-8777-777777777777' },
    );
    assert.equal(tooWide.status, 403);

    const minted = await call(
      'POST',
      '/api/v1/api-keys',
      profileKey.token,
      { label: 'Narrow', scopes: ['profile:write'] },
      { 'idempotency-key': '88888888-8888-4888-8888-888888888888' },
    );
    assert.equal(minted.status, 201);
    const mintedToken = String(minted.json.token);
    assert.match(mintedToken, /^bb_live_/);

    const stored = await getPool().query<{ body: string }>(
      `select row_to_json(r)::text as body
       from bb_private.api_idempotency r
       where user_id = $1`,
      [homeA.userId],
    );
    assert.ok(stored.rows.length > 0);
    for (const row of stored.rows) {
      assert.equal(row.body.includes(mintedToken), false);
      const record = JSON.parse(row.body) as { response_body?: { token?: string } };
      assert.equal(record.response_body?.token, undefined);
    }

    const replayKey = await call(
      'POST',
      '/api/v1/api-keys',
      profileKey.token,
      { label: 'Narrow', scopes: ['profile:write'] },
      { 'idempotency-key': '88888888-8888-4888-8888-888888888888' },
    );
    assert.equal(replayKey.status, 409);
    const replayText = JSON.stringify(replayKey.json);
    assert.equal(replayText.includes(mintedToken), false);
    assert.equal(replayText.includes('bb_live_'), false);

    const moved = await insertKey(homeA.userId, homeB.householdId, 'moved', ['budget:read']);
    const mismatch = await call(
      'GET',
      '/api/v1/budget-months/January-2026/income',
      moved.token,
    );
    assert.equal(mismatch.status, 403);
    assert.match(String(mismatch.json.detail), /household/i);

    await getPool().query(
      `update public.api_keys set revoked_at = now() where id = $1`,
      [homeA.keyId],
    );
    const revoked = await call(
      'GET',
      '/api/v1/budget-months/January-2026/income',
      homeA.token,
    );
    assert.equal(revoked.status, 401);
    assert.match(String(revoked.json.detail), /revoked/i);
  } finally {
    await cleanup(seeds);
    await closePool();
  }
});
