import type { UserDb } from './db';
import { unknownField } from './fields';
import { buildApiKey, isUuid } from './keys';
import { isApiScope } from './scopes';
import { isoTimestamp } from './fields';
import { notFound, problem, validation, type ApiResult } from './problems';

type UserRow = {
  id: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
};

type HouseholdRow = {
  id: string;
  name: string | null;
};

type CapabilityRow = {
  debts: boolean;
  category_colors: boolean;
  category_sort_order: boolean;
  line_item_due_days: boolean;
};

export async function getMe(db: UserDb): Promise<ApiResult> {
  const [userRes, householdRes, capsRes] = await Promise.all([
    db.sql.query<UserRow>(
      `select id, email, first_name, last_name, avatar_url
       from public.users
       where id = auth.uid()`,
    ),
    db.sql.query<HouseholdRow>(
      `select id, name from public.household where id = public.current_household_id()`,
    ),
    db.sql.query<CapabilityRow>(
      `select
         exists (
           select 1 from information_schema.tables
           where table_schema = 'public' and table_name = 'debts'
         ) as debts,
         exists (
           select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'categories' and column_name = 'color'
         ) as category_colors,
         exists (
           select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'categories' and column_name = 'sort_order'
         ) as category_sort_order,
         exists (
           select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'line_items' and column_name = 'due_day'
         ) as line_item_due_days`,
    ),
  ]);
  const user = userRes.rows[0];
  const household = householdRes.rows[0];
  const caps = capsRes.rows[0];
  if (!user || !household) return notFound('This profile was not found.');
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        avatar_url: user.avatar_url,
      },
      household: {
        id: household.id,
        name: household.name?.trim() || 'Your Household',
      },
      capabilities: {
        debts: Boolean(caps?.debts),
        category_colors: Boolean(caps?.category_colors),
        category_sort_order: Boolean(caps?.category_sort_order),
        line_item_due_days: Boolean(caps?.line_item_due_days),
      },
    },
  };
}

export async function getHousehold(db: UserDb): Promise<ApiResult> {
  const [householdRes, membersRes] = await Promise.all([
    db.sql.query<HouseholdRow>(
      `select id, name from public.household where id = public.current_household_id()`,
    ),
    db.sql.query<UserRow>(
      `select id, email, first_name, last_name, avatar_url
       from public.users
       order by created_at asc, id asc`,
    ),
  ]);
  const household = householdRes.rows[0];
  if (!household) return notFound('This household was not found.');
  return {
    status: 200,
    body: {
      household_id: household.id,
      name: household.name?.trim() || 'Your Household',
      members: membersRes.rows.map((member) => ({
        id: member.id,
        email: member.email,
        first_name: member.first_name,
        last_name: member.last_name,
        avatar_url: member.avatar_url,
      })),
    },
  };
}

type KeyRow = {
  id: string;
  label: string;
  key_prefix: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

function keyJson(row: KeyRow, householdId: string) {
  return {
    id: row.id,
    household_id: householdId,
    label: row.label,
    prefix: row.key_prefix,
    scopes: row.scopes.filter(isApiScope),
    created_at: isoTimestamp(row.created_at),
    last_used_at: isoTimestamp(row.last_used_at),
    revoked_at: isoTimestamp(row.revoked_at),
  };
}

export async function listApiKeys(db: UserDb): Promise<ApiResult> {
  const result = await db.sql.query<KeyRow>(
    `select id, label, key_prefix, scopes, created_at, last_used_at, revoked_at
     from public.api_keys
     where user_id = auth.uid()
     order by created_at desc`,
  );
  return {
    status: 200,
    body: {
      household_id: db.householdId,
      data: result.rows.map((row) => keyJson(row, db.householdId)),
    },
  };
}

export async function createApiKeyRecord(
  db: UserDb,
  body: Record<string, unknown>,
  callerScopes: string[],
): Promise<ApiResult> {
  const extra = unknownField(body, ['label', 'scopes']);
  if (extra) return validation(`Unknown field ${extra}.`, extra);
  if (typeof body.label !== 'string') return validation('Name the key.', 'label');
  if (!Array.isArray(body.scopes) || body.scopes.some((scope) => typeof scope !== 'string')) {
    return validation('Choose at least one known scope.', 'scopes');
  }
  const built = buildApiKey(body.label, body.scopes as string[]);
  if (!built.ok) return validation(built.error, 'scopes');
  const outside = built.key.scopes.find((scope) => !callerScopes.includes(scope));
  if (outside) {
    return problem(
      403,
      'forbidden',
      'Insufficient scope',
      `This key cannot grant ${outside}.`,
    );
  }

  const inserted = await db.sql.query<KeyRow>(
    `insert into public.api_keys
       (user_id, household_id, label, key_hash, key_prefix, scopes)
     values (auth.uid(), public.current_household_id(), $1, $2, $3, $4)
     returning id, label, key_prefix, scopes, created_at, last_used_at, revoked_at`,
    [built.key.label, built.key.hash, built.key.prefix, built.key.scopes],
  );
  const row = inserted.rows[0];
  if (!row) return validation('Could not create that key.');
  return {
    status: 201,
    body: { ...keyJson(row, db.householdId), token: built.key.token },
  };
}

export async function revokeApiKeyRecord(db: UserDb, id: string): Promise<ApiResult> {
  if (!isUuid(id)) return notFound('That API key was not found.');
  const updated = await db.sql.query(
    `update public.api_keys
     set revoked_at = now()
     where id = $1 and user_id = auth.uid() and revoked_at is null
     returning id`,
    [id],
  );
  if (!updated.rows[0]) return notFound('That API key was not found.');
  return {
    status: 200,
    body: { household_id: db.householdId, id, revoked: true },
  };
}
