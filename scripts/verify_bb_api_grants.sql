-- Expected: zero rows when production bb_api grants are correct.
-- Run with a superuser connection (not the bb_api pool URL).

with missing as (
  select
    n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
      as object_id,
    'missing EXECUTE for bb_api' as issue
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where exists (select 1 from pg_roles where rolname = 'bb_api')
    and n.nspname = 'bb_private'
    and p.proname in (
      'lookup_api_key',
      'touch_api_key',
      'register_oauth_client',
      'lookup_oauth_client_by_client_id',
      'create_oauth_agent_connection',
      'lookup_oauth_access_token',
      'touch_oauth_connection',
      'revoke_oauth_connection'
    )
    and not has_function_privilege('bb_api', p.oid, 'EXECUTE')
  union all
  select
    'bb_private.' || t.relname as object_id,
    'missing ' || priv || ' for bb_api' as issue
  from pg_class t
  join pg_namespace n on n.oid = t.relnamespace
  cross join (values ('SELECT'), ('INSERT'), ('UPDATE')) as p(priv)
  where exists (select 1 from pg_roles where rolname = 'bb_api')
    and n.nspname = 'bb_private'
    and t.relname in (
      'oauth_authorization_codes',
      'oauth_access_tokens',
      'oauth_refresh_tokens'
    )
    and not has_table_privilege('bb_api', n.nspname || '.' || t.relname, p.priv)
  union all
  select
    pol.polname || ' on ' || c.relname,
    'bb_api policy still present (use security definer RPCs instead)' as issue
  from pg_policy pol
  join pg_class c on c.oid = pol.polrelid
  join pg_namespace n on n.oid = c.relnamespace
  cross join pg_roles r
  where exists (select 1 from pg_roles where rolname = 'bb_api')
    and r.rolname = 'bb_api'
    and n.nspname = 'public'
    and c.relname in ('oauth_clients', 'api_keys', 'oauth_agent_connections')
    and r.oid = any (pol.polroles)
)
select * from missing
order by 1, 2;