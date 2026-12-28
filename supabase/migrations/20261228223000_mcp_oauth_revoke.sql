-- Ownership-checked revoke for OAuth agent connections.
-- Apply on hosted Supabase with 20261228210000_mcp_oauth.sql before MCP is used.

create or replace function bb_private.revoke_oauth_connection(
  p_connection_id uuid,
  p_user_id uuid,
  p_household_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public, bb_private
as $$
declare
  v_id uuid;
begin
  update public.oauth_agent_connections
  set revoked_at = now()
  where id = p_connection_id
    and user_id = p_user_id
    and household_id = p_household_id
    and revoked_at is null
  returning id into v_id;

  if v_id is null then
    return false;
  end if;

  update public.api_keys
  set revoked_at = now()
  where oauth_connection_id = v_id
    and user_id = p_user_id
    and household_id = p_household_id
    and revoked_at is null;

  update bb_private.oauth_access_tokens
  set revoked_at = now()
  where connection_id = v_id
    and revoked_at is null;

  update bb_private.oauth_refresh_tokens
  set revoked_at = now()
  where connection_id = v_id
    and revoked_at is null;

  return true;
end;
$$;

revoke all on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) from public;
revoke all on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) from anon;
revoke all on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) from authenticated;
grant execute on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) to postgres;