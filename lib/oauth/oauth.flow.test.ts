import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { closePool, getPool } from '@/lib/api/db';
import { pkceChallengeS256, randomToken } from './crypto';
import { exchangeAuthorizationCode, registerOAuthClient, storeAuthorizationCode } from './store';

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

test.after(async () => {
  await closePool();
});