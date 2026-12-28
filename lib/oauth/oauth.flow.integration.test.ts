import '@/lib/test/exitUnlessLocalIntegrationDb';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from '@/lib/api/db';
import { pkceChallengeS256, randomToken } from './crypto';
import {
  exchangeAuthorizationCode,
  lookupOAuthAccessToken,
  refreshOAuthTokens,
  registerOAuthClient,
  revokeOAuthConnection,
  storeAuthorizationCode,
} from './store';

async function seedUser() {
  const userId = randomUUID();
  const email = `oauth-${userId}@example.test`;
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
    `insert into public.household (name) values ('OAuth test') returning id`,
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
  return { userId, householdId };
}

test('OAuth authorization code exchange issues tokens', async (t) => {
  const user = await seedUser();
  const registered = await registerOAuthClient('Claude Test', ['https://claude.ai/oauth/callback']);
  assert.equal(registered.ok, true);
  if (!registered.ok) return;

  const client = await getPool().query<{
    id: string;
    client_id: string;
    client_name: string;
    redirect_uris: string[];
  }>(`select id, client_id, client_name, redirect_uris from public.oauth_clients where client_id = $1`, [
    registered.clientId,
  ]);

  const verifier = randomToken('ver_');
  const challenge = pkceChallengeS256(verifier);
  const code = randomToken('bb_code_');

  await storeAuthorizationCode({
    code,
    client: client.rows[0],
    userId: user.userId,
    householdId: user.householdId,
    redirectUri: 'https://claude.ai/oauth/callback',
    scopes: ['budget:read', 'budget:write'],
    codeChallenge: challenge,
    codeChallengeMethod: 'S256',
  });

  const exchanged = await exchangeAuthorizationCode({
    code,
    client: client.rows[0],
    redirectUri: 'https://claude.ai/oauth/callback',
    codeVerifier: verifier,
  });
  assert.equal(exchanged.ok, true);
  if (exchanged.ok) {
    assert.ok(exchanged.accessToken.startsWith('bb_oauth_'));
    assert.ok(exchanged.refreshToken.startsWith('bb_refresh_'));
  }

  t.after(async () => {
    await getPool().query(`delete from public.household where id = $1`, [user.householdId]);
    await getPool().query(`delete from auth.users where id = $1`, [user.userId]);
  });
});

test('user B cannot revoke user A connection', async (t) => {
  const owner = await seedUser();
  const other = await seedUser();
  const registered = await registerOAuthClient('Claude', ['https://claude.ai/oauth/callback']);
  assert.equal(registered.ok, true);
  if (!registered.ok) return;

  const client = await getPool().query<{
    id: string;
    client_id: string;
    client_name: string;
    redirect_uris: string[];
  }>(`select id, client_id, client_name, redirect_uris from public.oauth_clients where client_id = $1`, [
    registered.clientId,
  ]);

  const verifier = randomToken('ver_');
  const code = randomToken('bb_code_');
  await storeAuthorizationCode({
    code,
    client: client.rows[0],
    userId: owner.userId,
    householdId: owner.householdId,
    redirectUri: 'https://claude.ai/oauth/callback',
    scopes: ['budget:read'],
    codeChallenge: pkceChallengeS256(verifier),
    codeChallengeMethod: 'S256',
  });
  const exchanged = await exchangeAuthorizationCode({
    code,
    client: client.rows[0],
    redirectUri: 'https://claude.ai/oauth/callback',
    codeVerifier: verifier,
  });
  assert.equal(exchanged.ok, true);

  const connection = await getPool().query<{ id: string; revoked_at: string | null }>(
    `select id, revoked_at from public.oauth_agent_connections where user_id = $1`,
    [owner.userId],
  );
  const connectionId = connection.rows[0].id;

  const stolen = await revokeOAuthConnection(connectionId, other.userId, other.householdId);
  assert.equal(stolen, false);

  const still = await getPool().query<{
    revoked_at: string | null;
    key_revoked: string | null;
    access_revoked: string | null;
    refresh_revoked: string | null;
  }>(
    `select c.revoked_at,
            k.revoked_at as key_revoked,
            a.revoked_at as access_revoked,
            r.revoked_at as refresh_revoked
     from public.oauth_agent_connections c
     join public.api_keys k on k.id = c.api_key_id
     join bb_private.oauth_access_tokens a on a.connection_id = c.id
     join bb_private.oauth_refresh_tokens r on r.connection_id = c.id
     where c.id = $1`,
    [connectionId],
  );
  assert.equal(still.rows[0].revoked_at, null);
  assert.equal(still.rows[0].key_revoked, null);
  assert.equal(still.rows[0].access_revoked, null);
  assert.equal(still.rows[0].refresh_revoked, null);
  if (exchanged.ok) {
    const caller = await lookupOAuthAccessToken(exchanged.accessToken);
    assert.equal(caller?.connectionId, connectionId);
  }

  const own = await revokeOAuthConnection(connectionId, owner.userId, owner.householdId);
  assert.equal(own, true);
  if (exchanged.ok) {
    const revokedCaller = await lookupOAuthAccessToken(exchanged.accessToken);
    assert.equal(revokedCaller, null);
  }

  t.after(async () => {
    await getPool().query(`delete from public.household where id = any($1::uuid[])`, [
      [owner.householdId, other.householdId],
    ]);
    await getPool().query(`delete from auth.users where id = any($1::uuid[])`, [
      [owner.userId, other.userId],
    ]);
  });
});

test('reusing a rotated refresh token revokes the token family', async (t) => {
  const user = await seedUser();
  const registered = await registerOAuthClient('Claude', ['https://claude.ai/oauth/callback']);
  assert.equal(registered.ok, true);
  if (!registered.ok) return;

  const client = await getPool().query<{
    id: string;
    client_id: string;
    client_name: string;
    redirect_uris: string[];
  }>(`select id, client_id, client_name, redirect_uris from public.oauth_clients where client_id = $1`, [
    registered.clientId,
  ]);

  const verifier = randomToken('ver_');
  const code = randomToken('bb_code_');
  await storeAuthorizationCode({
    code,
    client: client.rows[0],
    userId: user.userId,
    householdId: user.householdId,
    redirectUri: 'https://claude.ai/oauth/callback',
    scopes: ['budget:read'],
    codeChallenge: pkceChallengeS256(verifier),
    codeChallengeMethod: 'S256',
  });
  const exchanged = await exchangeAuthorizationCode({
    code,
    client: client.rows[0],
    redirectUri: 'https://claude.ai/oauth/callback',
    codeVerifier: verifier,
  });
  assert.equal(exchanged.ok, true);
  if (!exchanged.ok) return;

  const rotated = await refreshOAuthTokens(exchanged.refreshToken);
  assert.equal(rotated.ok, true);
  if (!rotated.ok) return;

  const reused = await refreshOAuthTokens(exchanged.refreshToken);
  assert.equal(reused.ok, false);

  const newest = await lookupOAuthAccessToken(rotated.accessToken);
  assert.equal(newest, null);
  const newestRefresh = await refreshOAuthTokens(rotated.refreshToken);
  assert.equal(newestRefresh.ok, false);

  t.after(async () => {
    await getPool().query(`delete from public.household where id = $1`, [user.householdId]);
    await getPool().query(`delete from auth.users where id = $1`, [user.userId]);
  });
});

test.after(async () => {
  await closePool();
});