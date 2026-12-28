/**
 * End-to-end smoke as bb_api (production DATABASE_URL role).
 * Requires local Postgres on 54322 with OAuth migrations applied.
 *
 * Setup (example):
 *   docker run -d --name sbdb -p 54322:5432 -e POSTGRES_PASSWORD=postgres public.ecr.aws/supabase/postgres:15.20.0.012
 *   npx supabase migration up   # or apply OAuth-related migrations manually
 *
 * Usage: BB_API_DATABASE_URL=postgresql://bb_api:bb_api_local@127.0.0.1:54322/postgres npx tsx scripts/bb_api_smoke.ts
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';
import { closePool, getPool } from '@/lib/api/db';
import { hashApiKey } from '@/lib/api/keys';
import { handleAgentRequest } from '@/lib/api/router';
import { authenticateBearer } from '@/lib/api/authenticate';
import { pkceChallengeS256, randomToken } from '@/lib/oauth/crypto';
import {
  exchangeAuthorizationCode,
  getOAuthClientByClientId,
  lookupOAuthAccessToken,
  refreshOAuthTokens,
  registerOAuthClient,
  storeAuthorizationCode,
} from '@/lib/oauth/store';

const BB_API_URL =
  process.env.BB_API_DATABASE_URL ??
  'postgresql://bb_api:bb_api_local@127.0.0.1:54322/postgres';
const ADMIN_URL =
  process.env.ADMIN_DATABASE_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

process.env.DATABASE_URL = BB_API_URL;

async function ensureBbApiRole(admin: pg.Client) {
  await admin.query(`
    do $r$
    begin
      if not exists (select 1 from pg_roles where rolname = 'bb_api') then
        create role bb_api login password 'bb_api_local' inherit;
      end if;
    end;
    $r$`);
  await admin.query('grant authenticated to bb_api');
  const sql = readFileSync(
    join(process.cwd(), 'supabase/migrations/20261228230000_bb_api_grants.sql'),
    'utf8',
  );
  await admin.query(sql);
}

async function seedUser(admin: pg.Client) {
  const userId = randomUUID();
  const email = `bb-api-smoke-${userId}@example.test`;
  await admin.query(
    `insert into auth.users (
       id, aud, role, email, encrypted_password, confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change
     ) values (
       $1, 'authenticated', 'authenticated', $2, '', now(),
       '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
       '', '', ''
     )`,
    [userId, email],
  );
  const household = await admin.query(
    `insert into public.household (name) values ('bb_api smoke') returning id`,
  );
  const householdId = household.rows[0].id as string;
  await admin.query(
    `insert into public.household_sync (household_id, version, updated_at)
     values ($1, 0, now()) on conflict (household_id) do nothing`,
    [householdId],
  );
  await admin.query(`insert into public.users (id, email, household_id) values ($1, $2, $3)`, [
    userId,
    email,
    householdId,
  ]);
  return { userId, householdId };
}

async function main() {
  const admin = new pg.Client({ connectionString: ADMIN_URL });
  await admin.connect();
  try {
    await ensureBbApiRole(admin);
  } finally {
    await admin.end();
  }

  const steps: string[] = [];
  const adminSeed = new pg.Client({ connectionString: ADMIN_URL });
  await adminSeed.connect();
  let user: { userId: string; householdId: string };
  try {
    user = await seedUser(adminSeed);
  } finally {
    await adminSeed.end();
  }

  try {
    const registered = await registerOAuthClient('Smoke Agent', ['https://claude.ai/oauth/callback']);
    assert.equal(registered.ok, true);
    if (!registered.ok) return;
    steps.push('register_oauth_client');

    const client = await getOAuthClientByClientId(registered.clientId);
    assert.ok(client);
    if (!client) return;
    steps.push('lookup_oauth_client_by_client_id');

    const verifier = randomToken('ver_');
    const challenge = pkceChallengeS256(verifier);
    const code = randomToken('bb_code_');
    await storeAuthorizationCode({
      code,
      client,
      userId: user.userId,
      householdId: user.householdId,
      redirectUri: 'https://claude.ai/oauth/callback',
      scopes: ['budget:read', 'budget:write'],
      codeChallenge: challenge,
      codeChallengeMethod: 'S256',
    });
    steps.push('store_authorization_code');

    const exchanged = await exchangeAuthorizationCode({
      code,
      client,
      redirectUri: 'https://claude.ai/oauth/callback',
      codeVerifier: verifier,
    });
    assert.equal(exchanged.ok, true);
    if (!exchanged.ok) return;
    steps.push('exchange_authorization_code');

    const oauthCaller = await lookupOAuthAccessToken(exchanged.accessToken);
    assert.ok(oauthCaller);
    steps.push('lookup_oauth_access_token');

    const refreshed = await refreshOAuthTokens(exchanged.refreshToken);
    assert.equal(refreshed.ok, true);
    steps.push('refresh_oauth_tokens');

    const liveToken = `bb_live_${randomUUID().replaceAll('-', '')}${randomUUID().replaceAll('-', '')}`;
    const adminKey = new pg.Client({ connectionString: ADMIN_URL });
    await adminKey.connect();
    try {
      await adminKey.query(
        `insert into public.api_keys
           (user_id, household_id, label, key_hash, key_prefix, scopes)
         values ($1, $2, 'smoke manual', $3, $4, $5)`,
        [
          user.userId,
          user.householdId,
          hashApiKey(liveToken),
          liveToken.slice(0, 16),
          ['budget:read', 'budget:write', 'profile:read', 'debts:read', 'debts:write'],
        ],
      );
    } finally {
      await adminKey.end();
    }

    const auth = await authenticateBearer(
      new Request('http://localhost', {
        headers: { authorization: `Bearer ${liveToken}` },
      }),
    );
    assert.equal(auth.ok, true);
    steps.push('lookup_api_key_via_authenticate');

    async function api(
      method: string,
      path: string,
      body?: Record<string, unknown>,
      extraHeaders?: Record<string, string>,
    ) {
      const url = new URL(path, 'http://localhost');
      const parts = url.pathname.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
      const headers = new Headers({
        authorization: `Bearer ${liveToken}`,
        ...extraHeaders,
      });
      if (body) headers.set('content-type', 'application/json');
      return handleAgentRequest(
        new Request(url, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
        }),
        parts,
      );
    }

    const readRes = await api('GET', '/api/v1/me');
    assert.equal(readRes.status, 200);
    steps.push('api_v1_read');

    const syncRes = await api('GET', '/api/v1/household/sync');
    assert.equal(syncRes.status, 200);
    steps.push('api_v1_read_sync');

    const writeRes = await api(
      'POST',
      '/api/v1/budget-months/December-2026/income',
      { name: 'Smoke paycheck', amount: '42.00' },
      { 'idempotency-key': randomUUID() },
    );
    assert.equal(writeRes.status, 201);
    steps.push('api_v1_write_income');

    const { POST: mcpPost } = await import('@/app/api/mcp/route');
    const mcpInit = await mcpPost(
      new Request('http://localhost/api/mcp', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${liveToken}`,
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2024-11-05',
            capabilities: {},
            clientInfo: { name: 'bb-smoke', version: '1.0.0' },
          },
        }),
      }),
    );
    assert.equal(mcpInit.status, 200);
    steps.push('mcp_initialize');

    const mcpTools = await mcpPost(
      new Request('http://localhost/api/mcp', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${liveToken}`,
          accept: 'application/json, text/event-stream',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/list',
          params: {},
        }),
      }),
    );
    assert.equal(mcpTools.status, 200);
    steps.push('mcp_tools_list');

    console.log(JSON.stringify({ ok: true, steps, databaseUrl: BB_API_URL }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, steps, error: String(error) }, null, 2));
    process.exitCode = 1;
  } finally {
    const admin3 = new pg.Client({ connectionString: ADMIN_URL });
    await admin3.connect();
    try {
      await admin3.query(`delete from auth.users where id = $1`, [user.userId]);
      await admin3.query(`delete from public.household where id = $1`, [user.householdId]);
    } catch {
      // Best-effort cleanup after smoke.
    } finally {
      await admin3.end();
    }
    await closePool();
  }
}

void main();