import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from '@/lib/api/db';
import { hashApiKey } from '@/lib/api/keys';

const FULL_SCOPES = ['budget:read', 'budget:write', 'debts:read', 'debts:write'];

async function seedKey() {
  const userId = randomUUID();
  const email = `mcp-${userId}@example.test`;
  const token = `bb_live_${randomUUID().replaceAll('-', '')}${randomUUID().replaceAll('-', '')}`;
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
    `insert into public.household (name) values ($1) returning id`,
    ['MCP test'],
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
  await getPool().query(
    `insert into public.api_keys (user_id, household_id, label, key_hash, key_prefix, scopes)
     values ($1, $2, $3, $4, $5, $6)`,
    [userId, householdId, 'test', hashApiKey(token), token.slice(0, 16), FULL_SCOPES],
  );
  return { token, householdId, userId };
}

test('MCP initialize and tools/list', async (t) => {
  const seed = await seedKey();
  t.after(async () => {
    await getPool().query(`delete from public.household where id = $1`, [seed.householdId]);
    await getPool().query(`delete from auth.users where id = $1`, [seed.userId]);
  });

  const { POST } = await import('@/app/api/mcp/route');

  const init = await POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${seed.token}`,
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'test', version: '0' },
        },
      }),
    }),
  );
  assert.equal(init.status, 200);

  const tools = await POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${seed.token}`,
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
        params: {},
      }),
    }),
  );
  assert.equal(tools.status, 200);
  const payload = (await tools.json()) as { result?: { tools?: { name: string }[] } };
  const names = payload.result?.tools?.map((tool) => tool.name) ?? [];
  assert.ok(names.includes('get_budget_overview'));
  assert.ok(names.includes('update_transaction'));
  assert.ok(names.includes('update_debt'));
});

test('MCP rejects missing auth', async () => {
  const { POST } = await import('@/app/api/mcp/route');
  const response = await POST(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2024-11-05',
          capabilities: {},
          clientInfo: { name: 'test', version: '0' },
        },
      }),
    }),
  );
  assert.equal(response.status, 401);
  assert.ok(response.headers.get('www-authenticate')?.includes('resource_metadata'));
});

test.after(async () => {
  await closePool();
});