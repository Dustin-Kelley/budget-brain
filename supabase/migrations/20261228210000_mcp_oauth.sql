-- OAuth 2.1 for MCP connectors + derived API keys for activity attribution.
-- Apply on hosted Supabase before enabling MCP in production.

-- ---------------------------------------------------------------------------
-- OAuth clients (dynamic registration)
-- ---------------------------------------------------------------------------

create table if not exists public.oauth_clients (
  id uuid primary key default gen_random_uuid(),
  client_id text not null unique,
  client_name text not null,
  redirect_uris text[] not null,
  client_secret_hash text,
  created_at timestamptz not null default now(),
  constraint oauth_clients_name_len check (char_length(client_name) between 1 and 120),
  constraint oauth_clients_id_len check (char_length(client_id) between 8 and 64),
  constraint oauth_clients_redirects_nonempty check (cardinality(redirect_uris) >= 1)
);

comment on table public.oauth_clients is
  'OAuth clients registered for MCP connectors (Claude, ChatGPT, etc.).';

alter table public.oauth_clients enable row level security;

revoke all on table public.oauth_clients from public;
revoke all on table public.oauth_clients from anon;
revoke all on table public.oauth_clients from authenticated;

-- ---------------------------------------------------------------------------
-- Agent connections (user consent grants)
-- ---------------------------------------------------------------------------

create table if not exists public.oauth_agent_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  household_id uuid not null references public.household (id) on delete cascade,
  oauth_client_id uuid not null references public.oauth_clients (id) on delete cascade,
  api_key_id uuid not null references public.api_keys (id) on delete cascade,
  scopes text[] not null,
  client_name text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz,
  constraint oauth_agent_connections_scopes_nonempty check (cardinality(scopes) >= 1)
);

comment on table public.oauth_agent_connections is
  'OAuth consent grants. Each row owns a derived API key used for MCP writes and activity attribution.';

create index if not exists oauth_agent_connections_user_idx
  on public.oauth_agent_connections (user_id, created_at desc);

create index if not exists oauth_agent_connections_household_idx
  on public.oauth_agent_connections (household_id, created_at desc);

alter table public.oauth_agent_connections enable row level security;

drop policy if exists oauth_agent_connections_select_own on public.oauth_agent_connections;

create policy oauth_agent_connections_select_own
  on public.oauth_agent_connections
  for select
  to authenticated
  using (user_id = auth.uid());

revoke all on table public.oauth_agent_connections from public;
revoke all on table public.oauth_agent_connections from anon;
grant select on table public.oauth_agent_connections to authenticated;

alter table public.api_keys
  add column if not exists oauth_connection_id uuid
    references public.oauth_agent_connections (id) on delete cascade;

create index if not exists api_keys_oauth_connection_idx
  on public.api_keys (oauth_connection_id)
  where oauth_connection_id is not null;

-- ---------------------------------------------------------------------------
-- Private OAuth state (no client access)
-- ---------------------------------------------------------------------------

create table if not exists bb_private.oauth_authorization_codes (
  code_hash text primary key,
  oauth_client_id uuid not null references public.oauth_clients (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  household_id uuid not null references public.household (id) on delete cascade,
  redirect_uri text not null,
  scopes text[] not null,
  code_challenge text not null,
  code_challenge_method text not null default 'S256',
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists oauth_authorization_codes_expires_idx
  on bb_private.oauth_authorization_codes (expires_at);

revoke all on table bb_private.oauth_authorization_codes from public;
revoke all on table bb_private.oauth_authorization_codes from anon;
revoke all on table bb_private.oauth_authorization_codes from authenticated;

create table if not exists bb_private.oauth_access_tokens (
  token_hash text primary key,
  connection_id uuid not null references public.oauth_agent_connections (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists oauth_access_tokens_connection_idx
  on bb_private.oauth_access_tokens (connection_id, created_at desc);

revoke all on table bb_private.oauth_access_tokens from public;
revoke all on table bb_private.oauth_access_tokens from anon;
revoke all on table bb_private.oauth_access_tokens from authenticated;

create table if not exists bb_private.oauth_refresh_tokens (
  token_hash text primary key,
  connection_id uuid not null references public.oauth_agent_connections (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  replaced_by_hash text
);

create index if not exists oauth_refresh_tokens_connection_idx
  on bb_private.oauth_refresh_tokens (connection_id, created_at desc);

revoke all on table bb_private.oauth_refresh_tokens from public;
revoke all on table bb_private.oauth_refresh_tokens from anon;
revoke all on table bb_private.oauth_refresh_tokens from authenticated;

-- ---------------------------------------------------------------------------
-- RPCs (postgres / service only)
-- ---------------------------------------------------------------------------

create or replace function bb_private.register_oauth_client(
  p_client_id text,
  p_client_name text,
  p_redirect_uris text[]
)
returns uuid
language plpgsql
security definer
set search_path = public, bb_private
as $$
declare
  v_id uuid;
begin
  if p_client_name is null or char_length(trim(p_client_name)) < 1 then
    raise exception 'client_name required';
  end if;
  if p_redirect_uris is null or cardinality(p_redirect_uris) < 1 then
    raise exception 'redirect_uris required';
  end if;
  insert into public.oauth_clients (client_id, client_name, redirect_uris)
  values (p_client_id, trim(p_client_name), p_redirect_uris)
  returning id into v_id;
  return v_id;
end;
$$;

revoke all on function bb_private.register_oauth_client(text, text, text[]) from public;
revoke all on function bb_private.register_oauth_client(text, text, text[]) from anon;
revoke all on function bb_private.register_oauth_client(text, text, text[]) from authenticated;
grant execute on function bb_private.register_oauth_client(text, text, text[]) to postgres;

create or replace function bb_private.lookup_oauth_access_token(p_hash text)
returns table (
  connection_id uuid,
  user_id uuid,
  household_id uuid,
  api_key_id uuid,
  api_key_label text,
  scopes text[],
  revoked_at timestamptz
)
language sql
security definer
set search_path = public, bb_private
stable
as $$
  select
    c.id as connection_id,
    c.user_id,
    c.household_id,
    c.api_key_id,
    k.label as api_key_label,
    c.scopes,
    coalesce(t.revoked_at, c.revoked_at, k.revoked_at) as revoked_at
  from bb_private.oauth_access_tokens t
  join public.oauth_agent_connections c on c.id = t.connection_id
  join public.api_keys k on k.id = c.api_key_id
  where t.token_hash = p_hash
    and t.revoked_at is null
    and t.expires_at > now();
$$;

revoke all on function bb_private.lookup_oauth_access_token(text) from public;
revoke all on function bb_private.lookup_oauth_access_token(text) from anon;
revoke all on function bb_private.lookup_oauth_access_token(text) from authenticated;
grant execute on function bb_private.lookup_oauth_access_token(text) to postgres;

create or replace function bb_private.touch_oauth_connection(p_connection_id uuid)
returns void
language sql
security definer
set search_path = public, bb_private
as $$
  update public.oauth_agent_connections
  set last_used_at = now()
  where id = p_connection_id and revoked_at is null;
$$;

revoke all on function bb_private.touch_oauth_connection(uuid) from public;
revoke all on function bb_private.touch_oauth_connection(uuid) from anon;
revoke all on function bb_private.touch_oauth_connection(uuid) from authenticated;
grant execute on function bb_private.touch_oauth_connection(uuid) to postgres;