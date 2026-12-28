-- Onboarding state, API write attribution, and household activity log with undo snapshots.
-- Apply on the hosted Supabase project before production uses activity / attribution.

-- ---------------------------------------------------------------------------
-- Onboarding (existing users are not forced through FTUE)
-- ---------------------------------------------------------------------------

alter table public.users
  add column if not exists onboarding_completed_at timestamptz;

alter table public.users
  add column if not exists onboarding_skipped_connect boolean not null default false;

comment on column public.users.onboarding_completed_at is
  'When FTUE was completed or skipped. Null means show onboarding for new accounts.';

update public.users
set onboarding_completed_at = coalesce(onboarding_completed_at, created_at)
where onboarding_completed_at is null;

-- ---------------------------------------------------------------------------
-- API attribution columns
-- ---------------------------------------------------------------------------

alter table public.transactions
  add column if not exists api_key_id uuid references public.api_keys (id) on delete set null;

alter table public.line_items
  add column if not exists api_key_id uuid references public.api_keys (id) on delete set null;

alter table public.income
  add column if not exists api_key_id uuid references public.api_keys (id) on delete set null;

alter table public.categories
  add column if not exists api_key_id uuid references public.api_keys (id) on delete set null;

create index if not exists transactions_api_key_id_idx
  on public.transactions (api_key_id)
  where api_key_id is not null;

-- ---------------------------------------------------------------------------
-- household_activity
-- ---------------------------------------------------------------------------

create table if not exists public.household_activity (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.household (id) on delete cascade,
  created_at timestamptz not null default now(),
  actor_type text not null,
  actor_user_id uuid references public.users (id) on delete set null,
  actor_api_key_id uuid references public.api_keys (id) on delete set null,
  actor_api_key_label text,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  month_param text,
  summary text not null,
  before_snapshot jsonb,
  after_snapshot jsonb,
  entity_updated_at timestamptz,
  reversible boolean not null default true,
  reverted_at timestamptz,
  revert_error text,
  constraint household_activity_actor_type check (actor_type in ('user', 'agent')),
  constraint household_activity_action check (action in ('create', 'update', 'delete')),
  constraint household_activity_entity_type check (
    entity_type in ('transaction', 'line_item', 'category', 'income')
  )
);

comment on table public.household_activity is
  'Audit log of budget changes by household members and API keys. Snapshots power undo for agent writes.';

create index if not exists household_activity_household_created_idx
  on public.household_activity (household_id, created_at desc);

create index if not exists household_activity_api_key_idx
  on public.household_activity (actor_api_key_id, created_at desc)
  where actor_api_key_id is not null;

alter table public.household_activity enable row level security;

drop policy if exists household_activity_select on public.household_activity;
drop policy if exists household_activity_insert on public.household_activity;
drop policy if exists household_activity_update on public.household_activity;

create policy household_activity_select
  on public.household_activity
  for select
  to authenticated
  using (household_id = public.current_household_id());

revoke all on table public.household_activity from public;
revoke all on table public.household_activity from anon;
grant select on table public.household_activity to authenticated;

-- Append-only audit log: inserts and revert marks go through security definer RPCs.
create or replace function public.insert_household_activity(
  p_actor_type text,
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_month_param text,
  p_summary text,
  p_before_snapshot jsonb,
  p_after_snapshot jsonb,
  p_entity_updated_at timestamptz,
  p_reversible boolean,
  p_actor_api_key_id uuid,
  p_actor_api_key_label text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  hid uuid := public.current_household_id();
  new_id uuid;
  actor text := p_actor_type;
  key_id uuid := p_actor_api_key_id;
  key_label text := p_actor_api_key_label;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;
  if hid is null then
    raise exception 'no household';
  end if;
  if actor = 'agent' then
    if key_id is null then
      raise exception 'agent activity requires api key';
    end if;
    if not exists (
      select 1
      from public.api_keys k
      where k.id = key_id
        and k.user_id = uid
        and k.household_id = hid
        and k.revoked_at is null
    ) then
      raise exception 'invalid api key for activity';
    end if;
    select k.label into key_label from public.api_keys k where k.id = key_id;
  else
    actor := 'user';
    key_id := null;
    key_label := null;
  end if;
  insert into public.household_activity (
    household_id,
    actor_type,
    actor_user_id,
    actor_api_key_id,
    actor_api_key_label,
    action,
    entity_type,
    entity_id,
    month_param,
    summary,
    before_snapshot,
    after_snapshot,
    entity_updated_at,
    reversible
  ) values (
    hid,
    actor,
    uid,
    key_id,
    key_label,
    p_action,
    p_entity_type,
    p_entity_id,
    p_month_param,
    p_summary,
    p_before_snapshot,
    p_after_snapshot,
    p_entity_updated_at,
    coalesce(p_reversible, true)
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.insert_household_activity(
  text, text, text, uuid, text, text, jsonb, jsonb, timestamptz, boolean, uuid, text
) from public;
revoke all on function public.insert_household_activity(
  text, text, text, uuid, text, text, jsonb, jsonb, timestamptz, boolean, uuid, text
) from anon;
grant execute on function public.insert_household_activity(
  text, text, text, uuid, text, text, jsonb, jsonb, timestamptz, boolean, uuid, text
) to authenticated;

create or replace function public.mark_household_activity_reverted(p_activity_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.current_household_id();
begin
  update public.household_activity
  set reverted_at = now(),
      revert_error = null
  where id = p_activity_id
    and household_id = hid
    and reverted_at is null;
end;
$$;

create or replace function public.lock_household_activity_for_undo(p_activity_id uuid)
returns setof public.household_activity
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.current_household_id();
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if hid is null then
    raise exception 'no household';
  end if;
  return query
  select *
  from public.household_activity
  where id = p_activity_id
    and household_id = hid
  for update;
end;
$$;

revoke all on function public.lock_household_activity_for_undo(uuid) from public;
revoke all on function public.lock_household_activity_for_undo(uuid) from anon;
grant execute on function public.lock_household_activity_for_undo(uuid) to authenticated;

revoke all on function public.mark_household_activity_reverted(uuid) from public;
revoke all on function public.mark_household_activity_reverted(uuid) from anon;
grant execute on function public.mark_household_activity_reverted(uuid) to authenticated;

create or replace function public.mark_household_activity_revert_failed(
  p_activity_id uuid,
  p_message text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.current_household_id();
begin
  update public.household_activity
  set revert_error = left(coalesce(p_message, 'Undo failed'), 500)
  where id = p_activity_id
    and household_id = hid;
end;
$$;

revoke all on function public.mark_household_activity_revert_failed(uuid, text) from public;
revoke all on function public.mark_household_activity_revert_failed(uuid, text) from anon;
grant execute on function public.mark_household_activity_revert_failed(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- API key lookup returns label (for activity attribution)
-- ---------------------------------------------------------------------------

drop function if exists bb_private.lookup_api_key(text);

create or replace function bb_private.lookup_api_key(p_hash text)
returns table (
  id uuid,
  user_id uuid,
  household_id uuid,
  scopes text[],
  revoked_at timestamptz,
  label text
)
language sql
stable
security definer
set search_path = public
as $$
  select k.id, k.user_id, k.household_id, k.scopes, k.revoked_at, k.label
  from public.api_keys k
  where k.key_hash = p_hash
  limit 1;
$$;

revoke all on function bb_private.lookup_api_key(text) from public;
revoke all on function bb_private.lookup_api_key(text) from anon;
revoke all on function bb_private.lookup_api_key(text) from authenticated;
revoke all on function bb_private.lookup_api_key(text) from service_role;
grant execute on function bb_private.lookup_api_key(text) to postgres;