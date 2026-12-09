-- Fixture for verify_household_users_rls_migration.sh (local Postgres only).
\set ON_ERROR_STOP on

create extension if not exists "pgcrypto";

do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema if not exists auth;

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create or replace function auth.jwt()
returns jsonb
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb,
    '{}'::jsonb
  );
$$;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;

create table if not exists public.household (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text
);

create table if not exists public.users (
  id uuid primary key,
  created_at timestamptz not null default now(),
  email text,
  first_name text,
  last_name text,
  household_id uuid references public.household (id) on delete set null,
  color_theme text,
  avatar_url text
);

create table if not exists public.household_sync (
  household_id uuid primary key references public.household (id) on delete cascade,
  version bigint not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.users (id) on delete set null
);

create table if not exists public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.users (id) on delete set null
);

create schema if not exists storage;

create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);

create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets (id),
  name text
);

create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select string_to_array(name, '/');
$$;

alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on table storage.objects to authenticated;

create or replace function public.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select u.household_id
  from public.users u
  where u.id = auth.uid()
$$;

revoke all on function public.current_household_id() from public;
grant execute on function public.current_household_id() to authenticated, service_role;

-- Simulate pre-lockdown grants (overly permissive).
grant all on table public.users to anon, authenticated;
grant all on table public.household to anon, authenticated;
grant all on table public.household_sync to service_role;

alter table public.users disable row level security;
alter table public.household disable row level security;

grant authenticated to postgres;