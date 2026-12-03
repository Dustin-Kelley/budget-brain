-- Add household budget tables to Realtime so other devices can debounce-refresh.
-- Apply on hosted Supabase before HouseholdBudgetRealtime is useful in production.
-- RLS on these tables (see budget_account_link_rls / ledger_rls) scopes events.

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'categories',
    'line_items',
    'income',
    'transactions',
    'debts',
    'accounts',
    'ledger_transactions'
  ]
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format(
        'alter publication supabase_realtime add table public.%I',
        tbl
      );
    end if;
  end loop;
end
$$;