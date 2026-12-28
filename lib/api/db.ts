import { Pool, types, type QueryResult, type QueryResultRow } from 'pg';

// Keep calendar dates as YYYY-MM-DD text. node-pg otherwise turns them into
// Date objects at local midnight, which can shift the day.
types.setTypeParser(1082, (value) => value);

export type Sql = {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
};

let pool: Pool | null = null;

export function isLocalDatabaseUrl(connectionString: string) {
  try {
    const hostname = new URL(
      connectionString.replace(/^postgresql:\/\//, 'http://'),
    ).hostname;
    return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
  } catch {
    return false;
  }
}

/**
 * Direct Postgres URL. Production must set DATABASE_URL.
 * Local dev uses the Supabase default (connects as `postgres`).
 *
 * Production connects as the least-privilege role `bb_api` (not superuser, no BYPASSRLS).
 * It looks up API keys and runs OAuth via `bb_private.*` before `SET LOCAL ROLE authenticated`.
 * Any migration that creates or replaces a `bb_private` function the API calls must
 * `GRANT EXECUTE ... TO bb_api` (see supabase/migrations/20261228230000_bb_api_grants.sql).
 * Writes to RLS-protected `public` tables (for example `api_keys`) must go through those
 * security definer RPCs, not direct SQL as `bb_api`.
 * Idempotency runs after the role switch and uses functions granted to `authenticated`.
 */
export function resolveDatabaseUrl() {
  const configured = process.env.DATABASE_URL?.trim();
  if (configured) {
    if (process.env.NODE_ENV !== 'production' && !isLocalDatabaseUrl(configured)) {
      throw new Error(
        'DATABASE_URL must point at local Postgres (127.0.0.1 or localhost) outside production',
      );
    }
    return configured;
  }
  if (process.env.NODE_ENV === 'production') return null;
  return 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
}

export function getPool() {
  if (pool) return pool;
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
  return pool;
}

export async function closePool() {
  if (!pool) return;
  const current = pool;
  pool = null;
  await current.end();
}

export type UserDb = {
  sql: Sql;
  userId: string;
  householdId: string;
  apiKeyId?: string | null;
  apiKeyLabel?: string | null;
};

/**
 * Run household queries as the key's user.
 * Sets request claims and SET LOCAL ROLE authenticated so auth.uid() and RLS apply.
 * Throws if the role switch does not stick. Callers must not query household tables outside this.
 */
export async function withUser<T>(
  userId: string,
  fn: (db: UserDb) => Promise<T>,
  apiKey?: { id: string; label: string } | null,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query(
      `select
         set_config('search_path', 'public, extensions', true),
         set_config('statement_timeout', '15000', true),
         set_config('request.jwt.claims', $1, true),
         set_config('request.jwt.claim.sub', $2, true),
         set_config('request.jwt.claim.role', 'authenticated', true)`,
      [JSON.stringify({ sub: userId, role: 'authenticated' }), userId],
    );
    await client.query('set local role authenticated');

    const check = await client.query<{
      role: string;
      uid: string | null;
      household_id: string | null;
    }>(
      `select current_user as role,
              auth.uid()::text as uid,
              public.current_household_id()::text as household_id`,
    );
    const row = check.rows[0];
    if (!row || row.role !== 'authenticated' || row.uid !== userId) {
      throw new Error('Could not assume the API key user');
    }
    if (!row.household_id) {
      throw new Error('API key user has no household');
    }

    const result = await fn({
      sql: client,
      userId,
      householdId: row.household_id,
      apiKeyId: apiKey?.id ?? null,
      apiKeyLabel: apiKey?.label ?? null,
    });
    await client.query('commit');
    return result;
  } catch (error) {
    try {
      await client.query('rollback');
    } catch {
      // The connection may already be closed.
    }
    throw error;
  } finally {
    client.release();
  }
}

export type ApiKeyRow = {
  id: string;
  user_id: string;
  household_id: string;
  scopes: string[];
  revoked_at: string | null;
  label: string;
};

export async function lookupApiKey(hash: string): Promise<ApiKeyRow | null> {
  const result = await getPool().query<ApiKeyRow>(
    `select id, user_id, household_id, scopes, revoked_at, label
     from bb_private.lookup_api_key($1)`,
    [hash],
  );
  return result.rows[0] ?? null;
}

export async function touchApiKey(id: string) {
  await getPool().query(`select bb_private.touch_api_key($1::uuid)`, [id]);
}
