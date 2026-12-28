import { getPool } from '@/lib/api/db';
import { hashApiKey } from '@/lib/api/keys';
import { normalizeScopes, type ApiScope } from '@/lib/api/scopes';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTHORIZATION_CODE_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from './config';
import { pkceChallengeS256, randomClientId, randomToken, sha256Hex } from './crypto';
import { isAllowedRedirectUri } from './redirect';

export type OAuthClientRow = {
  id: string;
  client_id: string;
  client_name: string;
  redirect_uris: string[];
};

export async function registerOAuthClient(clientName: string, redirectUris: string[]) {
  const cleaned = redirectUris.map((uri) => uri.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return { ok: false as const, error: 'redirect_uris is required' };
  }
  if (cleaned.some((uri) => !isAllowedRedirectUri(uri))) {
    return { ok: false as const, error: 'invalid_redirect_uri' };
  }
  const clientId = randomClientId();
  const result = await getPool().query<{ id: string }>(
    `select bb_private.register_oauth_client($1, $2, $3::text[]) as id`,
    [clientId, clientName.trim(), cleaned],
  );
  return { ok: true as const, clientId, internalId: result.rows[0].id };
}

export async function getOAuthClientByClientId(clientId: string): Promise<OAuthClientRow | null> {
  const result = await getPool().query<OAuthClientRow>(
    `select id, client_id, client_name, redirect_uris
     from public.oauth_clients
     where client_id = $1`,
    [clientId],
  );
  return result.rows[0] ?? null;
}

export function redirectUriAllowed(client: OAuthClientRow, redirectUri: string) {
  return client.redirect_uris.includes(redirectUri);
}

export async function storeAuthorizationCode(input: {
  code: string;
  client: OAuthClientRow;
  userId: string;
  householdId: string;
  redirectUri: string;
  scopes: ApiScope[];
  codeChallenge: string;
  codeChallengeMethod: string;
}) {
  const hash = sha256Hex(input.code);
  await getPool().query(
    `insert into bb_private.oauth_authorization_codes (
       code_hash, oauth_client_id, user_id, household_id, redirect_uri,
       scopes, code_challenge, code_challenge_method, expires_at
     ) values ($1, $2, $3, $4, $5, $6, $7, $8, now() + ($9::text || ' seconds')::interval)`,
    [
      hash,
      input.client.id,
      input.userId,
      input.householdId,
      input.redirectUri,
      input.scopes,
      input.codeChallenge,
      input.codeChallengeMethod,
      String(AUTHORIZATION_CODE_TTL_SECONDS),
    ],
  );
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  client: OAuthClientRow;
  redirectUri: string;
  codeVerifier: string;
}) {
  const hash = sha256Hex(input.code);
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const codeRow = await client.query<{
      code_hash: string;
      oauth_client_id: string;
      user_id: string;
      household_id: string;
      redirect_uri: string;
      scopes: string[];
      code_challenge: string;
      code_challenge_method: string;
      expires_at: string;
      used_at: string | null;
    }>(
      `select *
       from bb_private.oauth_authorization_codes
       where code_hash = $1
       for update`,
      [hash],
    );
    const row = codeRow.rows[0];
    if (!row) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (row.used_at || new Date(row.expires_at).getTime() <= Date.now()) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (row.oauth_client_id !== input.client.id) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (row.redirect_uri !== input.redirectUri) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (row.code_challenge_method !== 'S256') {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (input.codeVerifier.length < 43 || input.codeVerifier.length > 128) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    const challenge = pkceChallengeS256(input.codeVerifier);
    if (challenge !== row.code_challenge) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }

    const scopes = normalizeScopes(row.scopes);
    if (!scopes) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_scope' };
    }

    const apiToken = randomToken('bb_live_');
    const keyHash = hashApiKey(apiToken);
    const keyPrefix = apiToken.slice(0, 16);
    const label = input.client.client_name.slice(0, 80);

    const connection = await client.query<{ id: string; api_key_id: string }>(
      `with new_key as (
         insert into public.api_keys (
           user_id, household_id, label, key_hash, key_prefix, scopes
         ) values ($1, $2, $3, $4, $5, $6)
         returning id
       )
       insert into public.oauth_agent_connections (
         user_id, household_id, oauth_client_id, api_key_id, scopes, client_name
       )
       select $1, $2, $7, new_key.id, $6, $8
       from new_key
       returning id, api_key_id`,
      [
        row.user_id,
        row.household_id,
        label,
        keyHash,
        keyPrefix,
        scopes,
        input.client.id,
        input.client.client_name,
      ],
    );

    const connectionId = connection.rows[0].id;
    const apiKeyId = connection.rows[0].api_key_id;

    await client.query(
      `update public.api_keys set oauth_connection_id = $1 where id = $2`,
      [connectionId, apiKeyId],
    );

    await client.query(
      `update bb_private.oauth_authorization_codes set used_at = now() where code_hash = $1`,
      [hash],
    );

    const tokens = await insertTokenPair(client, connectionId);
    await client.query('commit');
    return {
      ok: true as const,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      scope: scopes.join(' '),
    };
  } catch (error) {
    try {
      await client.query('rollback');
    } catch {
      // ignore
    }
    throw error;
  } finally {
    client.release();
  }
}

async function insertTokenPair(
  client: import('pg').PoolClient,
  connectionId: string,
) {
  const accessToken = randomToken('bb_oauth_');
  const refreshToken = randomToken('bb_refresh_');
  await client.query(
    `insert into bb_private.oauth_access_tokens (token_hash, connection_id, expires_at)
     values ($1, $2, now() + ($3::text || ' seconds')::interval)`,
    [sha256Hex(accessToken), connectionId, String(ACCESS_TOKEN_TTL_SECONDS)],
  );
  await client.query(
    `insert into bb_private.oauth_refresh_tokens (token_hash, connection_id, expires_at)
     values ($1, $2, now() + ($3::text || ' seconds')::interval)`,
    [sha256Hex(refreshToken), connectionId, String(REFRESH_TOKEN_TTL_SECONDS)],
  );
  return { accessToken, refreshToken };
}

export async function refreshOAuthTokens(refreshToken: string) {
  const hash = sha256Hex(refreshToken);
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const row = await client.query<{
      token_hash: string;
      connection_id: string;
      expires_at: string;
      revoked_at: string | null;
    }>(
      `select token_hash, connection_id, expires_at, revoked_at
       from bb_private.oauth_refresh_tokens
       where token_hash = $1
       for update`,
      [hash],
    );
    const token = row.rows[0];
    if (!token || new Date(token.expires_at).getTime() <= Date.now()) {
      await client.query('rollback');
      return { ok: false as const, error: 'invalid_grant' };
    }
    if (token.revoked_at) {
      await client.query(
        `update bb_private.oauth_access_tokens
         set revoked_at = now()
         where connection_id = $1 and revoked_at is null`,
        [token.connection_id],
      );
      await client.query(
        `update bb_private.oauth_refresh_tokens
         set revoked_at = now()
         where connection_id = $1 and revoked_at is null`,
        [token.connection_id],
      );
      await client.query('commit');
      return { ok: false as const, error: 'invalid_grant' };
    }

    await client.query(
      `update bb_private.oauth_refresh_tokens set revoked_at = now() where token_hash = $1`,
      [hash],
    );
    await client.query(
      `update bb_private.oauth_access_tokens
       set revoked_at = now()
       where connection_id = $1 and revoked_at is null`,
      [token.connection_id],
    );

    const tokens = await insertTokenPair(client, token.connection_id);
    await client.query(
      `update bb_private.oauth_refresh_tokens
       set replaced_by_hash = $1
       where token_hash = $2`,
      [sha256Hex(tokens.refreshToken), hash],
    );
    await client.query('commit');
    return {
      ok: true as const,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };
  } catch (error) {
    try {
      await client.query('rollback');
    } catch {
      // ignore
    }
    throw error;
  } finally {
    client.release();
  }
}

export type OAuthCaller = {
  kind: 'oauth';
  connectionId: string;
  userId: string;
  householdId: string;
  apiKeyId: string;
  apiKeyLabel: string;
  scopes: ApiScope[];
};

export async function lookupOAuthAccessToken(token: string): Promise<OAuthCaller | null> {
  const result = await getPool().query<{
    connection_id: string;
    user_id: string;
    household_id: string;
    api_key_id: string;
    api_key_label: string;
    scopes: string[];
    revoked_at: string | null;
  }>(`select * from bb_private.lookup_oauth_access_token($1)`, [sha256Hex(token)]);
  const row = result.rows[0];
  if (!row || row.revoked_at) return null;
  const scopes = normalizeScopes(row.scopes);
  if (!scopes) return null;
  return {
    kind: 'oauth',
    connectionId: row.connection_id,
    userId: row.user_id,
    householdId: row.household_id,
    apiKeyId: row.api_key_id,
    apiKeyLabel: row.api_key_label,
    scopes,
  };
}

export async function touchOAuthConnection(connectionId: string) {
  await getPool().query(`select bb_private.touch_oauth_connection($1::uuid)`, [connectionId]);
}

export async function revokeOAuthConnection(
  connectionId: string,
  userId: string,
  householdId: string,
) {
  const result = await getPool().query<{ revoked: boolean }>(
    `select bb_private.revoke_oauth_connection($1::uuid, $2::uuid, $3::uuid) as revoked`,
    [connectionId, userId, householdId],
  );
  return result.rows[0]?.revoked === true;
}

export async function listOAuthConnectionsForUser(userId: string) {
  const result = await getPool().query<{
    id: string;
    client_name: string;
    scopes: string[];
    created_at: string;
    last_used_at: string | null;
    revoked_at: string | null;
  }>(
    `select id, client_name, scopes, created_at, last_used_at, revoked_at
     from public.oauth_agent_connections
     where user_id = $1 and revoked_at is null
     order by created_at desc`,
    [userId],
  );
  return result.rows;
}