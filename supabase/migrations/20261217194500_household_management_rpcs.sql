-- Native household admin RPCs (invites accept, member remove, rename).
-- Locks down household_invitations (hosted had permissive RLS) and adds RPCs.

create table if not exists public.household_invitations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  household_id uuid not null references public.household (id) on delete cascade,
  invited_by uuid not null references public.users (id) on delete cascade,
  email text not null,
  status text not null default 'pending',
  constraint household_invitations_household_id_email_key unique (household_id, email)
);

-- ---------------------------------------------------------------------------
-- household_invitations RLS (replace permissive / missing policies)
-- ---------------------------------------------------------------------------

create or replace function public.current_user_email_lower()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select lower(coalesce(
    nullif(trim(auth.jwt() ->> 'email'), ''),
    nullif(trim((select email from public.users where id = auth.uid())), ''),
    nullif(trim((select email from auth.users where id = auth.uid())), '')
  ));
$$;

revoke all on function public.current_user_email_lower() from public;
grant execute on function public.current_user_email_lower() to authenticated, service_role;

alter table public.household_invitations enable row level security;

revoke all on table public.household_invitations from anon;
revoke all on table public.household_invitations from authenticated;

grant select, insert, delete on table public.household_invitations to authenticated;
grant update (status) on table public.household_invitations to authenticated;
grant all on table public.household_invitations to service_role;

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'household_invitations'
  loop
    execute format(
      'drop policy if exists %I on public.household_invitations',
      pol.policyname
    );
  end loop;
end;
$$;

create policy household_invitations_select_scope
  on public.household_invitations
  for select
  to authenticated
  using (
    household_id = (select public.current_household_id())
    or lower(trim(email)) = (select public.current_user_email_lower())
  );

create policy household_invitations_insert_own_household
  on public.household_invitations
  for insert
  to authenticated
  with check (
    household_id = (select public.current_household_id())
    and invited_by = auth.uid()
  );

create policy household_invitations_update_invitee_decline
  on public.household_invitations
  for update
  to authenticated
  using (lower(trim(email)) = (select public.current_user_email_lower()))
  with check (
    lower(trim(email)) = (select public.current_user_email_lower())
    and status = 'declined'
  );

create or replace function public.trg_household_invitations_immutable_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.household_id is distinct from old.household_id then
    raise exception 'household_invitations.household_id is immutable';
  end if;
  if new.invited_by is distinct from old.invited_by then
    raise exception 'household_invitations.invited_by is immutable';
  end if;
  if new.email is distinct from old.email then
    raise exception 'household_invitations.email is immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists household_invitations_immutable_fields on public.household_invitations;
create trigger household_invitations_immutable_fields
  before update on public.household_invitations
  for each row
  execute function public.trg_household_invitations_immutable_fields();

create policy household_invitations_delete_own_household
  on public.household_invitations
  for delete
  to authenticated
  using (household_id = (select public.current_household_id()));

-- ---------------------------------------------------------------------------
-- RPC: accept invitation (join household)
-- ---------------------------------------------------------------------------

create or replace function public.accept_household_invitation(invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_invitation record;
  v_caller_email text;
  v_user_hid uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if invitation_id is null then
    raise exception 'invitation_not_found';
  end if;

  select i.household_id, i.email, i.status, i.invited_by
  into v_invitation
  from public.household_invitations i
  where i.id = invitation_id;

  if not found then
    raise exception 'invitation_not_found';
  end if;

  if v_invitation.status = 'declined' then
    raise exception 'invitation_declined';
  end if;

  if v_invitation.status not in ('pending', 'accepted') then
    raise exception 'invitation_invalid';
  end if;

  if not exists (
    select 1
    from public.users u
    where u.id = v_invitation.invited_by
      and u.household_id = v_invitation.household_id
  ) then
    raise exception 'invitation_invalid';
  end if;

  select coalesce(
    nullif(trim((select email from auth.users where id = v_uid)), ''),
    nullif(trim((select email from public.users where id = v_uid)), '')
  )
  into v_caller_email;

  if v_caller_email is null
    or lower(v_caller_email) <> lower(trim(v_invitation.email)) then
    raise exception 'invitation_email_mismatch';
  end if;

  select household_id
  into v_user_hid
  from public.users
  where id = v_uid;

  if v_user_hid is not null and v_user_hid = v_invitation.household_id then
    return;
  end if;

  if v_user_hid is not null and v_user_hid is distinct from v_invitation.household_id then
    raise exception 'already_in_household';
  end if;

  if v_invitation.status = 'pending' then
    update public.household_invitations
    set status = 'accepted'
    where id = invitation_id;
  end if;

  perform set_config('bb.allow_household_id_change', 'on', true);

  update public.users
  set household_id = v_invitation.household_id
  where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: remove another household member
-- ---------------------------------------------------------------------------

create or replace function public.remove_household_member(member_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_hid uuid;
  v_member_hid uuid;
  v_member_email text;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if member_user_id is null then
    raise exception 'remove_member_failed';
  end if;

  if member_user_id = v_uid then
    raise exception 'cannot_remove_self';
  end if;

  select household_id
  into v_caller_hid
  from public.users
  where id = v_uid;

  if v_caller_hid is null then
    raise exception 'remove_member_failed';
  end if;

  select household_id, nullif(trim(email), '')
  into v_member_hid, v_member_email
  from public.users
  where id = member_user_id;

  if v_member_hid is null or v_member_hid is distinct from v_caller_hid then
    raise exception 'remove_member_failed';
  end if;

  perform set_config('bb.allow_household_id_change', 'on', true);

  update public.users
  set household_id = null
  where id = member_user_id
    and household_id = v_caller_hid;

  if v_member_email is not null then
    update public.household_invitations
    set status = 'declined'
    where household_id = v_caller_hid
      and lower(trim(email)) = lower(v_member_email)
      and status in ('pending', 'accepted');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: rename caller's household
-- ---------------------------------------------------------------------------

create or replace function public.update_current_household_name(household_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_hid uuid;
  v_label text;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if household_name is null then
    raise exception 'invalid_household_name';
  end if;

  v_label := trim(household_name);

  if v_label = '' or char_length(v_label) > 100 then
    raise exception 'invalid_household_name';
  end if;

  select household_id
  into v_caller_hid
  from public.users
  where id = v_uid;

  if v_caller_hid is null then
    raise exception 'no_household';
  end if;

  update public.household
  set name = v_label
  where id = v_caller_hid;
end;
$$;

revoke all on function public.accept_household_invitation(uuid) from public;
revoke all on function public.accept_household_invitation(uuid) from anon;
grant execute on function public.accept_household_invitation(uuid)
  to authenticated, service_role;

revoke all on function public.remove_household_member(uuid) from public;
revoke all on function public.remove_household_member(uuid) from anon;
grant execute on function public.remove_household_member(uuid)
  to authenticated, service_role;

revoke all on function public.update_current_household_name(text) from public;
revoke all on function public.update_current_household_name(text) from anon;
grant execute on function public.update_current_household_name(text)
  to authenticated, service_role;