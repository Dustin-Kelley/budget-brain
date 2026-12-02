-- Household debts (auto loans, installment plans, cards, mortgages).
-- Balance on balance_as_of is the anchor. Expense transactions on a budget
-- line item with debt_id, dated after that anchor, count as payments. The app
-- splits each of those payments into interest and principal at the debt's APR.
-- Copying a month keeps debt_id, so the link follows the line item forward.
--
-- Safe to run more than once. Does not insert sample loans.
-- Apply on the hosted project before the Debts page can save there.

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.household (id) on delete cascade,
  name text not null,
  lender text,
  kind text not null default 'other',
  original_balance numeric(14, 2) not null,
  balance numeric(14, 2) not null,
  balance_as_of date not null,
  apr numeric(7, 4) not null default 0,
  term_months integer,
  required_payment numeric(14, 2) not null,
  planned_payment numeric(14, 2),
  due_day smallint,
  start_date date,
  final_payment_date date,
  notes text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint debts_kind_allowed check (
    kind in ('auto', 'installment', 'credit_card', 'mortgage', 'other')
  ),
  constraint debts_apr_non_negative check (apr >= 0 and apr < 100),
  constraint debts_balances_non_negative check (
    original_balance >= 0 and balance >= 0
  ),
  constraint debts_required_payment_non_negative check (required_payment >= 0),
  constraint debts_planned_payment_non_negative check (
    planned_payment is null or planned_payment >= 0
  ),
  constraint debts_term_months_positive check (
    term_months is null or term_months > 0
  ),
  constraint debts_due_day_range check (
    due_day is null or (due_day >= 1 and due_day <= 31)
  ),
  constraint debts_final_on_or_after_start check (
    final_payment_date is null
    or start_date is null
    or final_payment_date >= start_date
  )
);

comment on table public.debts is
  'A loan or revolving balance for one household. current payoff math lives in the app, not in a stored schedule.';

comment on column public.debts.balance is
  'Balance on balance_as_of, before linked budget payments dated after that day.';

comment on column public.debts.balance_as_of is
  'Anchor date for balance. Linked payments on this date are already included.';

comment on column public.debts.apr is
  'Annual percentage rate as a percent. 6.74 means 6.74 percent, not 674 percent.';

comment on column public.debts.start_date is
  'Date of the first scheduled payment. Payoff dates are counted from here.';

comment on column public.debts.final_payment_date is
  'Optional last payment date on the lender contract. The projection can end sooner when the planned payment is higher.';

comment on column public.debts.required_payment is
  'Amount the lender requires each month.';

comment on column public.debts.planned_payment is
  'Amount the household plans to pay. Empty means there is no comparison yet.';

create index if not exists debts_household_id_idx
  on public.debts (household_id);

alter table public.line_items
  add column if not exists debt_id uuid references public.debts (id) on delete set null;

comment on column public.line_items.debt_id is
  'Expense transactions on this item count as payments on the debt. Copied when a month is rolled over.';

create index if not exists line_items_debt_id_idx
  on public.line_items (debt_id)
  where debt_id is not null;

-- A line item can only point at a debt in the same household.
create or replace function public.enforce_line_item_debt_household()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  debt_household uuid;
  item_household uuid;
begin
  if new.debt_id is null then
    return new;
  end if;

  select d.household_id
    into debt_household
  from public.debts d
  where d.id = new.debt_id;

  if debt_household is null then
    raise exception 'Debt must belong to this household';
  end if;

  select c.household_id
    into item_household
  from public.categories c
  where c.id = new.category_id;

  if item_household is null or item_household is distinct from debt_household then
    raise exception 'Debt must belong to the same household as the budget item';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_line_item_debt_household() from public;
revoke all on function public.enforce_line_item_debt_household() from anon;
grant execute on function public.enforce_line_item_debt_household() to authenticated, service_role;

drop trigger if exists line_items_debt_household on public.line_items;
create trigger line_items_debt_household
  before insert or update of debt_id, category_id on public.line_items
  for each row
  execute function public.enforce_line_item_debt_household();

alter table public.debts enable row level security;

drop policy if exists debts_select_household on public.debts;
drop policy if exists debts_insert_household on public.debts;
drop policy if exists debts_update_household on public.debts;
drop policy if exists debts_delete_household on public.debts;

create policy debts_select_household
  on public.debts
  for select
  to authenticated
  using (household_id = (select public.current_household_id()));

create policy debts_insert_household
  on public.debts
  for insert
  to authenticated
  with check (household_id = (select public.current_household_id()));

create policy debts_update_household
  on public.debts
  for update
  to authenticated
  using (household_id = (select public.current_household_id()))
  with check (household_id = (select public.current_household_id()));

create policy debts_delete_household
  on public.debts
  for delete
  to authenticated
  using (household_id = (select public.current_household_id()));

revoke all on table public.debts from anon;
grant select, insert, update, delete on table public.debts to authenticated;
grant all on table public.debts to service_role;
