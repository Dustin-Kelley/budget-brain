-- Household change signal for Supabase Realtime (one row per household).
-- Apply on hosted Supabase before cross-device refresh is enabled in production.
-- Clients subscribe only to household_sync; budget table DELETE payloads are not
-- delivered through Realtime with RLS-safe filters.

create table if not exists public.household_sync (
  household_id uuid primary key
    references public.household (id) on delete cascade,
  version bigint not null default 0,
  updated_at timestamptz not null default now()
);

comment on table public.household_sync is
  'Bumped when household budget data changes; exposed on Realtime for debounced client refresh.';

alter table public.household_sync enable row level security;

drop policy if exists household_sync_select on public.household_sync;
create policy household_sync_select
  on public.household_sync
  for select
  to authenticated
  using (household_id = (select public.current_household_id()));

revoke all on table public.household_sync from anon, authenticated;
grant select on table public.household_sync to authenticated;
grant all on table public.household_sync to service_role;

insert into public.household_sync (household_id, version, updated_at)
select id, 0, now()
from public.household
on conflict (household_id) do nothing;

create or replace function public.bump_household_sync(target_household_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if target_household_id is null then
    return;
  end if;

  insert into public.household_sync (household_id, version, updated_at)
  values (target_household_id, 1, now())
  on conflict (household_id) do update
  set version = public.household_sync.version + 1,
      updated_at = now();
end;
$$;

revoke all on function public.bump_household_sync(uuid) from public;
revoke all on function public.bump_household_sync(uuid) from anon;
revoke all on function public.bump_household_sync(uuid) from authenticated;

drop function if exists public.trg_categories_bump_household_sync();
drop function if exists public.trg_income_bump_household_sync();
drop function if exists public.trg_transactions_bump_household_sync();
drop function if exists public.trg_debts_bump_household_sync();
drop function if exists public.trg_accounts_bump_household_sync();
drop function if exists public.trg_ledger_transactions_bump_household_sync();
drop function if exists public.trg_line_items_bump_household_sync();

create or replace function public.trg_bump_household_sync_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct household_id
    from inserted
    where household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

create or replace function public.trg_bump_household_sync_after_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct household_id
    from (
      select household_id from inserted
      union all
      select household_id from deleted
    ) rows
    where household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

create or replace function public.trg_bump_household_sync_after_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct household_id
    from deleted
    where household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

create or replace function public.trg_bump_line_items_sync_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct c.household_id
    from inserted li
    inner join public.categories c on c.id = li.category_id
    where c.household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

create or replace function public.trg_bump_line_items_sync_after_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct c.household_id
    from (
      select category_id from inserted
      union all
      select category_id from deleted
    ) li
    inner join public.categories c on c.id = li.category_id
    where c.household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

create or replace function public.trg_bump_line_items_sync_after_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  hid uuid;
begin
  for hid in
    select distinct c.household_id
    from deleted li
    inner join public.categories c on c.id = li.category_id
    where c.household_id is not null
  loop
    perform public.bump_household_sync(hid);
  end loop;
  return null;
end;
$$;

-- categories
drop trigger if exists categories_household_sync on public.categories;
drop trigger if exists categories_household_sync_ins on public.categories;
drop trigger if exists categories_household_sync_upd on public.categories;
drop trigger if exists categories_household_sync_del on public.categories;

create trigger categories_household_sync_ins
  after insert on public.categories
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger categories_household_sync_upd
  after update on public.categories
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger categories_household_sync_del
  after delete on public.categories
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- income
drop trigger if exists income_household_sync on public.income;
drop trigger if exists income_household_sync_ins on public.income;
drop trigger if exists income_household_sync_upd on public.income;
drop trigger if exists income_household_sync_del on public.income;

create trigger income_household_sync_ins
  after insert on public.income
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger income_household_sync_upd
  after update on public.income
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger income_household_sync_del
  after delete on public.income
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- transactions
drop trigger if exists transactions_household_sync on public.transactions;
drop trigger if exists transactions_household_sync_ins on public.transactions;
drop trigger if exists transactions_household_sync_upd on public.transactions;
drop trigger if exists transactions_household_sync_del on public.transactions;

create trigger transactions_household_sync_ins
  after insert on public.transactions
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger transactions_household_sync_upd
  after update on public.transactions
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger transactions_household_sync_del
  after delete on public.transactions
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- debts
drop trigger if exists debts_household_sync on public.debts;
drop trigger if exists debts_household_sync_ins on public.debts;
drop trigger if exists debts_household_sync_upd on public.debts;
drop trigger if exists debts_household_sync_del on public.debts;

create trigger debts_household_sync_ins
  after insert on public.debts
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger debts_household_sync_upd
  after update on public.debts
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger debts_household_sync_del
  after delete on public.debts
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- accounts
drop trigger if exists accounts_household_sync on public.accounts;
drop trigger if exists accounts_household_sync_ins on public.accounts;
drop trigger if exists accounts_household_sync_upd on public.accounts;
drop trigger if exists accounts_household_sync_del on public.accounts;

create trigger accounts_household_sync_ins
  after insert on public.accounts
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger accounts_household_sync_upd
  after update on public.accounts
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger accounts_household_sync_del
  after delete on public.accounts
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- ledger_transactions
drop trigger if exists ledger_transactions_household_sync on public.ledger_transactions;
drop trigger if exists ledger_transactions_household_sync_ins on public.ledger_transactions;
drop trigger if exists ledger_transactions_household_sync_upd on public.ledger_transactions;
drop trigger if exists ledger_transactions_household_sync_del on public.ledger_transactions;

create trigger ledger_transactions_household_sync_ins
  after insert on public.ledger_transactions
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_insert();

create trigger ledger_transactions_household_sync_upd
  after update on public.ledger_transactions
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_household_sync_after_update();

create trigger ledger_transactions_household_sync_del
  after delete on public.ledger_transactions
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_household_sync_after_delete();

-- line_items (household via categories)
drop trigger if exists line_items_household_sync on public.line_items;
drop trigger if exists line_items_household_sync_ins on public.line_items;
drop trigger if exists line_items_household_sync_upd on public.line_items;
drop trigger if exists line_items_household_sync_del on public.line_items;

create trigger line_items_household_sync_ins
  after insert on public.line_items
  referencing new table as inserted
  for each statement
  execute function public.trg_bump_line_items_sync_after_insert();

create trigger line_items_household_sync_upd
  after update on public.line_items
  referencing old table as deleted new table as inserted
  for each statement
  execute function public.trg_bump_line_items_sync_after_update();

create trigger line_items_household_sync_del
  after delete on public.line_items
  referencing old table as deleted
  for each statement
  execute function public.trg_bump_line_items_sync_after_delete();

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'household_sync'
  ) then
    alter publication supabase_realtime add table public.household_sync;
  end if;
end
$$;