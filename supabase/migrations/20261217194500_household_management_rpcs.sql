-- Native household admin RPCs (invites accept, member remove, rename).
-- Requires public.household_invitations on hosted (native migration); ensure present locally.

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

  select i.household_id, i.email, i.status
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

  select household_id
  into v_member_hid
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
  v_label text := trim(household_name);
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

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