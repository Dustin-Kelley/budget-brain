-- Lists bb_private functions the API pool must EXECUTE as bb_api (production DATABASE_URL).
-- Run on hosted Postgres with a superuser connection (not the bb_api pool URL).
-- Expected: zero rows when grants are correct. Skips quietly when role bb_api is absent.

select
  n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
    as missing_execute_on_bb_api
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where exists (select 1 from pg_roles where rolname = 'bb_api')
  and n.nspname = 'bb_private'
  and p.proname in (
    'lookup_api_key',
    'touch_api_key',
    'register_oauth_client',
    'lookup_oauth_access_token',
    'touch_oauth_connection',
    'revoke_oauth_connection'
  )
  and not has_function_privilege('bb_api', p.oid, 'EXECUTE')
order by 1;