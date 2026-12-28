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

create policy household_activity_insert
  on public.household_activity
  for insert
  to authenticated
  with check (
    household_id = public.current_household_id()
    and actor_user_id = (select auth.uid())
  );

create policy household_activity_update
  on public.household_activity
  for update
  to authenticated
  using (household_id = public.current_household_id())
  with check (household_id = public.current_household_id());

revoke all on table public.household_activity from public;
revoke all on table public.household_activity from anon;
grant select, insert, update on table public.household_activity to authenticated;

-- ---------------------------------------------------------------------------
-- API key lookup returns label (for activity attribution)
-- ---------------------------------------------------------------------------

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