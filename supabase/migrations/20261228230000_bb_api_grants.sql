-- OAuth helpers for the least-privilege DATABASE_URL role (bb_api).
-- Keeps RLS-protected public tables behind security definer RPCs.

create or replace function bb_private.lookup_oauth_client_by_client_id(p_client_id text)
returns table (
  id uuid,
  client_id text,
  client_name text,
  redirect_uris text[]
)
language sql
security definer
set search_path = public, bb_private
stable
as $$
  select c.id, c.client_id, c.client_name, c.redirect_uris
  from public.oauth_clients c
  where c.client_id = p_client_id
  limit 1;
$$;

revoke all on function bb_private.lookup_oauth_client_by_client_id(text) from public;
revoke all on function bb_private.lookup_oauth_client_by_client_id(text) from anon;
revoke all on function bb_private.lookup_oauth_client_by_client_id(text) from authenticated;
grant execute on function bb_private.lookup_oauth_client_by_client_id(text) to postgres;

create or replace function bb_private.create_oauth_agent_connection(
  p_user_id uuid,
  p_household_id uuid,
  p_oauth_client_id uuid,
  p_label text,
  p_key_hash text,
  p_key_prefix text,
  p_scopes text[],
  p_client_name text
)
returns table (connection_id uuid, api_key_id uuid)
language plpgsql
security definer
set search_path = public, bb_private
as $$
declare
  v_key_id uuid;
  v_conn_id uuid;
begin
  if p_user_id is null or p_household_id is null or p_oauth_client_id is null then
    raise exception 'missing required ids';
  end if;

  insert into public.api_keys (
    user_id, household_id, label, key_hash, key_prefix, scopes
  ) values (
    p_user_id, p_household_id, p_label, p_key_hash, p_key_prefix, p_scopes
  )
  returning id into v_key_id;

  insert into public.oauth_agent_connections (
    user_id, household_id, oauth_client_id, api_key_id, scopes, client_name
  ) values (
    p_user_id, p_household_id, p_oauth_client_id, v_key_id, p_scopes, p_client_name
  )
  returning id into v_conn_id;

  update public.api_keys
  set oauth_connection_id = v_conn_id
  where id = v_key_id;

  return query select v_conn_id, v_key_id;
end;
$$;

revoke all on function bb_private.create_oauth_agent_connection(
  uuid, uuid, uuid, text, text, text, text[], text
) from public;
revoke all on function bb_private.create_oauth_agent_connection(
  uuid, uuid, uuid, text, text, text, text[], text
) from anon;
revoke all on function bb_private.create_oauth_agent_connection(
  uuid, uuid, uuid, text, text, text, text[], text
) from authenticated;
grant execute on function bb_private.create_oauth_agent_connection(
  uuid, uuid, uuid, text, text, text, text[], text
) to postgres;

-- Restore bb_api after migrations that GRANT EXECUTE only TO postgres.
-- Local Supabase uses postgres; this block is a no-op without bb_api.
-- On hosted production, run manually from this file if not applied via CLI.

do $bb_api$
begin
  if not exists (select 1 from pg_roles where rolname = 'bb_api') then
    raise notice 'role bb_api does not exist; skipping bb_api grants';
    return;
  end if;

  grant usage on schema bb_private to bb_api;

  grant execute on function bb_private.lookup_api_key(text) to bb_api;
  grant execute on function bb_private.touch_api_key(uuid) to bb_api;
  grant execute on function bb_private.register_oauth_client(text, text, text[]) to bb_api;
  grant execute on function bb_private.lookup_oauth_client_by_client_id(text) to bb_api;
  grant execute on function bb_private.create_oauth_agent_connection(
    uuid, uuid, uuid, text, text, text, text[], text
  ) to bb_api;
  grant execute on function bb_private.lookup_oauth_access_token(text) to bb_api;
  grant execute on function bb_private.touch_oauth_connection(uuid) to bb_api;
  grant execute on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) to bb_api;

  -- OAuth flows use direct DML on private tables (no RLS); public tables use RPCs above.
  grant select, insert, update on table bb_private.oauth_authorization_codes to bb_api;
  grant select, insert, update on table bb_private.oauth_access_tokens to bb_api;
  grant select, insert, update on table bb_private.oauth_refresh_tokens to bb_api;

  -- Drop broad policies if a previous hotfix attempt added them.
  drop policy if exists oauth_clients_select_bb_api on public.oauth_clients;
  drop policy if exists api_keys_bb_api_select on public.api_keys;
  drop policy if exists api_keys_bb_api_insert on public.api_keys;
  drop policy if exists api_keys_bb_api_update on public.api_keys;
  drop policy if exists oauth_agent_connections_bb_api_insert on public.oauth_agent_connections;
  drop policy if exists oauth_agent_connections_bb_api_select on public.oauth_agent_connections;
end;
$bb_api$;