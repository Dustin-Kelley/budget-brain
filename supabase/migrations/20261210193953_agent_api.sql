-- Personal API keys, idempotency records, and a bank id on budget transactions.
-- Apply on the hosted project before the agent API can be used there.
-- Do not use the service role for household reads or writes. The API connects
-- as postgres, looks the key up here, then SET ROLE authenticated with
-- request.jwt.claims so existing RLS and auth.uid() apply.

-- Hosted and local Supabase already make postgres a member of authenticated.
-- The grant is repeated so SET LOCAL ROLE authenticated keeps working.
do $$
begin
  grant authenticated to postgres;
exception
  when insufficient_privilege then
    null;
  when duplicate_object then
    null;
end
$$;

-- ---------------------------------------------------------------------------
-- transactions.external_id (optional bank / import id, unique per household)
-- ---------------------------------------------------------------------------

alter table public.transactions
  add column if not exists external_id text;

comment on column public.transactions.external_id is
  'Optional id from an outside system, such as a bank transaction id. Unique per household when set. Agent creates with a repeat id return the existing row.';

alter table public.transactions
  drop constraint if exists transactions_external_id_len;

alter table public.transactions
  add constraint transactions_external_id_len
  check (
    external_id is null
    or char_length(external_id) between 1 and 200
  );

create unique index if not exists transactions_household_external_id_uidx
  on public.transactions (household_id, external_id)
  where external_id is not null;

-- ---------------------------------------------------------------------------
-- api_keys (plaintext is never stored)
-- ---------------------------------------------------------------------------

create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  household_id uuid not null references public.household (id) on delete cascade,
  label text not null,
  key_hash text not null,
  key_prefix text not null,
  scopes text[] not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz,
  constraint api_keys_label_len check (char_length(label) between 1 and 80),
  constraint api_keys_hash_len check (char_length(key_hash) = 64),
  constraint api_keys_prefix_len check (char_length(key_prefix) between 8 and 24),
  constraint api_keys_scopes_known check (
    cardinality(scopes) > 0
    and scopes <@ array[
      'profile:read',
      'profile:write',
      'budget:read',
      'budget:write',
      'budget:danger',
      'debts:read',
      'debts:write',
      'household:admin'
    ]::text[]
  )
);

comment on table public.api_keys is
  'Personal API keys. key_hash is SHA-256 hex of the bearer token. The token is shown once at creation.';

create unique index if not exists api_keys_key_hash_uidx
  on public.api_keys (key_hash);

create index if not exists api_keys_user_id_idx
  on public.api_keys (user_id, created_at desc);

alter table public.api_keys enable row level security;

drop policy if exists api_keys_select_own on public.api_keys;
drop policy if exists api_keys_insert_own on public.api_keys;
drop policy if exists api_keys_update_own on public.api_keys;

create policy api_keys_select_own
  on public.api_keys
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy api_keys_insert_own
  on public.api_keys
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and household_id = (select public.current_household_id())
    and revoked_at is null
  );

create policy api_keys_update_own
  on public.api_keys
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.api_keys from public;
revoke all on table public.api_keys from anon;
revoke all on table public.api_keys from authenticated;
grant select, insert, update on table public.api_keys to authenticated;

-- Label, hash, scopes, and owner stay put. A user may revoke or stamp last use.
create or replace function public.trg_api_keys_guard_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.household_id is distinct from old.household_id
     or new.label is distinct from old.label
     or new.key_hash is distinct from old.key_hash
     or new.key_prefix is distinct from old.key_prefix
     or new.scopes is distinct from old.scopes
     or new.created_at is distinct from old.created_at
  then
    raise exception 'API key fields other than revocation and last use cannot change';
  end if;

  if old.revoked_at is not null
     and new.revoked_at is distinct from old.revoked_at then
    raise exception 'This API key is already revoked';
  end if;

  return new;
end;
$$;

revoke all on function public.trg_api_keys_guard_update() from public;
revoke all on function public.trg_api_keys_guard_update() from anon;
grant execute on function public.trg_api_keys_guard_update() to authenticated, postgres;

drop trigger if exists api_keys_guard_update on public.api_keys;
create trigger api_keys_guard_update
  before update on public.api_keys
  for each row
  execute function public.trg_api_keys_guard_update();

-- ---------------------------------------------------------------------------
-- private schema: key lookup and idempotency (not exposed by PostgREST)
-- ---------------------------------------------------------------------------

create schema if not exists bb_private;

revoke all on schema bb_private from public;
grant usage on schema bb_private to postgres;
grant usage on schema bb_private to authenticated;

create table if not exists bb_private.api_idempotency (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  idempotency_key uuid not null,
  route text not null,
  body_hash text not null,
  status_code integer,
  response_body jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, idempotency_key)
);

comment on table bb_private.api_idempotency is
  'Stores create responses for 30 days so an agent retry does not write twice.';

create index if not exists api_idempotency_created_at_idx
  on bb_private.api_idempotency (created_at);

revoke all on table bb_private.api_idempotency from public;
revoke all on table bb_private.api_idempotency from anon;
revoke all on table bb_private.api_idempotency from authenticated;

create or replace function bb_private.lookup_api_key(p_hash text)
returns table (
  id uuid,
  user_id uuid,
  household_id uuid,
  scopes text[],
  revoked_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select k.id, k.user_id, k.household_id, k.scopes, k.revoked_at
  from public.api_keys k
  where k.key_hash = p_hash
  limit 1;
$$;

create or replace function bb_private.touch_api_key(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.api_keys
  set last_used_at = now()
  where id = p_id
    and revoked_at is null;
$$;

revoke all on function bb_private.lookup_api_key(text) from public;
revoke all on function bb_private.lookup_api_key(text) from anon;
revoke all on function bb_private.lookup_api_key(text) from authenticated;
revoke all on function bb_private.lookup_api_key(text) from service_role;
grant execute on function bb_private.lookup_api_key(text) to postgres;

revoke all on function bb_private.touch_api_key(uuid) from public;
revoke all on function bb_private.touch_api_key(uuid) from anon;
revoke all on function bb_private.touch_api_key(uuid) from authenticated;
revoke all on function bb_private.touch_api_key(uuid) from service_role;
grant execute on function bb_private.touch_api_key(uuid) to postgres;

-- Begin a create. Returns jsonb:
--   { "state": "started", "id": "<uuid>" }
--   { "state": "replay", "status": 201, "body": { ... } }
--   { "state": "conflict", "reason": "body" | "pending" }
create or replace function bb_private.begin_idempotency(
  p_key uuid,
  p_route text,
  p_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = bb_private, public
as $$
declare
  uid uuid := auth.uid();
  inserted_id uuid;
  existing bb_private.api_idempotency%rowtype;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  insert into bb_private.api_idempotency (
    user_id, idempotency_key, route, body_hash
  )
  values (uid, p_key, p_route, p_hash)
  on conflict (user_id, idempotency_key) do nothing
  returning id into inserted_id;

  if inserted_id is not null then
    return jsonb_build_object('state', 'started', 'id', inserted_id);
  end if;

  select *
    into existing
  from bb_private.api_idempotency
  where user_id = uid
    and idempotency_key = p_key
  for update;

  if existing.id is null then
    insert into bb_private.api_idempotency (
      user_id, idempotency_key, route, body_hash
    )
    values (uid, p_key, p_route, p_hash)
    returning id into inserted_id;
    return jsonb_build_object('state', 'started', 'id', inserted_id);
  end if;

  if existing.created_at < now() - interval '30 days' then
    update bb_private.api_idempotency
    set route = p_route,
        body_hash = p_hash,
        status_code = null,
        response_body = null,
        created_at = now(),
        completed_at = null
    where id = existing.id;
    return jsonb_build_object('state', 'started', 'id', existing.id);
  end if;

  if existing.route is distinct from p_route
     or existing.body_hash is distinct from p_hash then
    return jsonb_build_object('state', 'conflict', 'reason', 'body');
  end if;

  if existing.completed_at is not null then
    return jsonb_build_object(
      'state', 'replay',
      'status', existing.status_code,
      'body', existing.response_body
    );
  end if;

  return jsonb_build_object('state', 'conflict', 'reason', 'pending');
end;
$$;

create or replace function bb_private.finish_idempotency(
  p_id uuid,
  p_status integer,
  p_body jsonb
)
returns void
language plpgsql
security definer
set search_path = bb_private, public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  update bb_private.api_idempotency
  set status_code = p_status,
      response_body = p_body,
      completed_at = now()
  where id = p_id
    and user_id = uid;

  if not found then
    raise exception 'idempotency record not found';
  end if;
end;
$$;

revoke all on function bb_private.begin_idempotency(uuid, text, text) from public;
revoke all on function bb_private.begin_idempotency(uuid, text, text) from anon;
revoke all on function bb_private.begin_idempotency(uuid, text, text) from service_role;
grant execute on function bb_private.begin_idempotency(uuid, text, text) to authenticated;

revoke all on function bb_private.finish_idempotency(uuid, integer, jsonb) from public;
revoke all on function bb_private.finish_idempotency(uuid, integer, jsonb) from anon;
revoke all on function bb_private.finish_idempotency(uuid, integer, jsonb) from service_role;
grant execute on function bb_private.finish_idempotency(uuid, integer, jsonb) to authenticated;
