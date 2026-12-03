-- Minimal schema to verify household_sync migration (local Postgres only).
\set ON_ERROR_STOP on

create extension if not exists "pgcrypto";

do $$ begin
  create role anon nologin;
exception when duplicate_object then null;
end $$;
do $$ begin
  create role authenticated nologin;
exception when duplicate_object then null;
end $$;
do $$ begin
  create role service_role nologin bypassrls;
exception when duplicate_object then null;
end $$;

grant usage on schema public to anon, authenticated, service_role;

create table if not exists public.household (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  household_id uuid not null references public.household (id) on delete cascade,
  month integer,
  name text,
  updated_at timestamptz,
  year integer
);

create table if not exists public.line_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete cascade,
  created_at timestamptz not null default now(),
  month integer,
  name text,
  planned_amount numeric,
  updated_at timestamptz,
  year integer
);

create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  amount numeric not null,
  created_at timestamptz not null default now(),
  household_id uuid not null references public.household (id) on delete cascade,
  month integer,
  name text,
  updated_at timestamptz,
  year integer
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  amount numeric,
  created_at timestamptz not null default now(),
  household_id uuid not null references public.household (id) on delete cascade,
  month integer,
  year integer
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  household_id uuid not null references public.household (id) on delete cascade,
  name text not null
);

create table if not exists public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  household_id uuid not null references public.household (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete cascade,
  amount numeric not null,
  posted_at date not null
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.household (id) on delete cascade,
  name text not null,
  kind text not null default 'other',
  original_balance numeric(14, 2) not null default 0,
  balance numeric(14, 2) not null default 0,
  balance_as_of date not null default current_date,
  apr numeric(7, 4) not null default 0,
  required_payment numeric(14, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.current_household_id()
returns uuid
language sql
stable
as $$
  select null::uuid;
$$;

grant execute on function public.current_household_id() to authenticated, service_role;

do $$ begin
  create publication supabase_realtime;
exception when duplicate_object then null;
end $$;

grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;