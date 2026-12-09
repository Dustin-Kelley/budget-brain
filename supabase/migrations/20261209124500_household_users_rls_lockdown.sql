-- Lock down public.users and public.household (replace permissive hosted policies).
-- Signup and invites use SECURITY DEFINER RPCs. Apply before 20261209130000.

alter table public.users
  alter column household_id drop not null;

alter table public.users
  add column if not exists avatar_url text;

-- ---------------------------------------------------------------------------
-- helpers (search_path hardened)
-- ---------------------------------------------------------------------------

create or replace function public.is_allowed_oauth_avatar_host(host text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(coalesce(host, '')) in (
    'lh3.googleusercontent.com',
    'avatars.githubusercontent.com',
    'platform-lookaside.fbsbx.com',
    'graph.facebook.com',
    'cdn.discordapp.com',
    'media.licdn.com'
  );
$$;

create or replace function public.is_supabase_public_avatars_url(
  url text,
  owner_id uuid
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    owner_id is not null
    and url ~ '^https?://[^[:space:]]+$'
    and position('/storage/v1/object/public/avatars/' in url) > 0
    and substring(url from '/avatars/([^/]+)/') = owner_id::text
    and (
      substring(lower(url) from '^https?://([^/]+)')
        ~ '^(127\.0\.0\.1|localhost)(:[0-9]+)?$'
      or substring(lower(url) from '^https?://([^/]+)')
        ~ '^[a-z0-9-]+\.supabase\.co$'
      or substring(lower(url) from '^https?://([^/]+)')
        ~ '^[a-z0-9-]+\.supabase\.in$'
    );
$$;

create or replace function public.is_valid_stored_avatar_url(
  url text,
  owner_id uuid
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    url is null
    or public.is_supabase_public_avatars_url(url, owner_id)
    or (
      url ~ '^https?://[^[:space:]]+$'
      and public.is_allowed_oauth_avatar_host(
        substring(lower(url) from '^https?://([^/]+)')
      )
    );
$$;

revoke all on function public.is_valid_stored_avatar_url(text, uuid) from public;

-- ---------------------------------------------------------------------------
-- table grants (column-level profile updates only)
-- ---------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.household enable row level security;

revoke all on table public.users from anon;
revoke all on table public.household from anon;

revoke all on table public.users from authenticated;
grant select on table public.users to authenticated;

revoke all on table public.household from authenticated;
grant select on table public.household to authenticated;

grant update (first_name, last_name, color_theme, avatar_url)
  on table public.users
  to authenticated;

grant all on table public.users to service_role;
grant all on table public.household to service_role;

-- ---------------------------------------------------------------------------
-- drop legacy / permissive policies (hosted prod names vary)
-- ---------------------------------------------------------------------------

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'users'
  loop
    execute format('drop policy if exists %I on public.users', pol.policyname);
  end loop;
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'household'
  loop
    execute format('drop policy if exists %I on public.household', pol.policyname);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- users policies
-- ---------------------------------------------------------------------------

create policy users_select_self_or_household
  on public.users
  for select
  to authenticated
  using (
    id = auth.uid()
    or (
      household_id is not null
      and household_id = (select public.current_household_id())
    )
  );

-- Inserts only via register_current_user_with_household() (security definer).

create policy users_update_self_profile
  on public.users
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- household policies (read own household only; no direct writes)
-- ---------------------------------------------------------------------------

create policy household_select_current
  on public.household
  for select
  to authenticated
  using (id = (select public.current_household_id()));

-- ---------------------------------------------------------------------------
-- guard immutables on users (belt + suspenders with column grants)
-- ---------------------------------------------------------------------------

create or replace function public.trg_users_immutable_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'users.id is immutable';
  end if;
  if new.email is distinct from old.email then
    raise exception 'users.email is immutable';
  end if;
  if coalesce(current_setting('bb.allow_household_id_change', true), '') <> 'on' then
    if new.household_id is distinct from old.household_id then
      raise exception 'users.household_id can only change via household admin RPC';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists users_immutable_identity on public.users;
create trigger users_immutable_identity
  before update on public.users
  for each row
  execute function public.trg_users_immutable_identity();

-- ---------------------------------------------------------------------------
-- RPC: signup / first-time household
-- ---------------------------------------------------------------------------

create or replace function public.register_current_user_with_household(
  household_name text default 'Your Household'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_email text := nullif(trim(auth.jwt() ->> 'email'), '');
  v_hid uuid;
  v_label text := coalesce(nullif(trim(household_name), ''), 'Your Household');
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select household_id
  into v_hid
  from public.users
  where id = v_uid;

  if found and v_hid is not null then
    return v_hid;
  end if;

  insert into public.household (name)
  values (v_label)
  returning id into v_hid;

  insert into public.household_sync (household_id, version, updated_at)
  values (v_hid, 0, now())
  on conflict (household_id) do nothing;

  perform set_config('bb.allow_household_id_change', 'on', true);

  if exists (select 1 from public.users where id = v_uid) then
    update public.users
    set
      email = coalesce(v_email, email),
      household_id = v_hid
    where id = v_uid;
  else
    insert into public.users (id, email, household_id)
    values (v_uid, v_email, v_hid);
  end if;

  return v_hid;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: attach an existing account to the caller's household (invite UX)
-- ---------------------------------------------------------------------------

create or replace function public.add_household_member_by_email(
  member_email text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_hid uuid;
  v_member_id uuid;
  v_member_hid uuid;
  v_email text := nullif(trim(member_email), '');
begin
  v_caller_hid := public.current_household_id();

  if v_email is null or v_caller_hid is null then
    raise exception 'member_add_failed';
  end if;

  select id, household_id
  into v_member_id, v_member_hid
  from public.users
  where lower(email) = lower(v_email)
  limit 1;

  if v_member_id is null then
    raise exception 'member_add_failed';
  end if;

  if v_member_hid = v_caller_hid then
    return v_member_id;
  end if;

  if v_member_hid is not null then
    raise exception 'member_add_failed';
  end if;

  perform set_config('bb.allow_household_id_change', 'on', true);

  update public.users
  set household_id = v_caller_hid
  where id = v_member_id;

  return v_member_id;
end;
$$;

revoke all on function public.register_current_user_with_household(text) from public;
revoke all on function public.register_current_user_with_household(text) from anon;
grant execute on function public.register_current_user_with_household(text)
  to authenticated, service_role;

revoke all on function public.add_household_member_by_email(text) from public;
revoke all on function public.add_household_member_by_email(text) from anon;
grant execute on function public.add_household_member_by_email(text)
  to authenticated, service_role;