-- Restore least-privilege DATABASE_URL role (bb_api) after migrations that
-- GRANT EXECUTE ON bb_private.* only TO postgres.
-- Local Supabase uses the postgres superuser; this block is a no-op without bb_api.
-- On hosted production, run this SQL manually if you do not apply this file via CLI.

do $bb_api$
begin
  if not exists (select 1 from pg_roles where rolname = 'bb_api') then
    raise notice 'role bb_api does not exist; skipping bb_api grants';
    return;
  end if;

  grant usage on schema bb_private to bb_api;

  -- API key auth (lib/api/db.ts, lib/api/authenticate.ts)
  grant execute on function bb_private.lookup_api_key(text) to bb_api;
  grant execute on function bb_private.touch_api_key(uuid) to bb_api;

  -- MCP OAuth registration + bearer tokens (lib/oauth/store.ts)
  grant execute on function bb_private.register_oauth_client(text, text, text[]) to bb_api;
  grant execute on function bb_private.lookup_oauth_access_token(text) to bb_api;
  grant execute on function bb_private.touch_oauth_connection(uuid) to bb_api;
  grant execute on function bb_private.revoke_oauth_connection(uuid, uuid, uuid) to bb_api;

  -- OAuth token exchange uses direct DML on private tables (no JWT on the pool).
  grant select, insert, update on table bb_private.oauth_authorization_codes to bb_api;
  grant select, insert, update on table bb_private.oauth_access_tokens to bb_api;
  grant select, insert, update on table bb_private.oauth_refresh_tokens to bb_api;

  -- OAuth client lookup + token exchange writes (RLS: postgres-only clients table).
  grant select on table public.oauth_clients to bb_api;

  drop policy if exists oauth_clients_select_bb_api on public.oauth_clients;
  create policy oauth_clients_select_bb_api
    on public.oauth_clients
    for select
    to bb_api
    using (true);

  grant insert, update on table public.api_keys to bb_api;

  drop policy if exists api_keys_bb_api_insert on public.api_keys;
  create policy api_keys_bb_api_insert
    on public.api_keys
    for insert
    to bb_api
    with check (true);

  drop policy if exists api_keys_bb_api_update on public.api_keys;
  create policy api_keys_bb_api_update
    on public.api_keys
    for update
    to bb_api
    using (true)
    with check (true);

  grant insert, select on table public.oauth_agent_connections to bb_api;

  drop policy if exists oauth_agent_connections_bb_api_insert on public.oauth_agent_connections;
  create policy oauth_agent_connections_bb_api_insert
    on public.oauth_agent_connections
    for insert
    to bb_api
    with check (true);

  drop policy if exists oauth_agent_connections_bb_api_select on public.oauth_agent_connections;
  create policy oauth_agent_connections_bb_api_select
    on public.oauth_agent_connections
    for select
    to bb_api
    using (true);
end;
$bb_api$;