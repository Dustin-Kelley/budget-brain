-- When a household opens an empty budget month, copy structure from the most
-- recent earlier month that already has groups. Idempotent and race-safe.
-- Hosted production uses numeric for budget month/year; local init aligns.

alter table public.categories
  alter column month type numeric using month::numeric,
  alter column year type numeric using year::numeric;

alter table public.line_items
  alter column month type numeric using month::numeric,
  alter column year type numeric using year::numeric;

alter table public.income
  alter column month type numeric using month::numeric,
  alter column year type numeric using year::numeric;

alter table public.transactions
  alter column month type numeric using month::numeric,
  alter column year type numeric using year::numeric;

drop function if exists public.ensure_budget_month_from_recent(integer, integer);
drop function if exists public.find_recent_planned_budget_month(integer, integer);
drop function if exists public.budget_month_sort_key(integer, integer);

create or replace function public.budget_month_sort_key(p_year numeric, p_month numeric)
returns bigint
language sql
immutable
as $$
  select (trunc(p_year)::bigint * 12) + (trunc(p_month)::bigint - 1);
$$;

comment on function public.budget_month_sort_key(numeric, numeric) is
  'Monotonic key for ordering household budget months (numeric year/month stamps).';

-- One row per household month that was auto-filled from a template. Prevents
-- duplicate bootstrap attempts if advisory locking is bypassed.
create table if not exists public.budget_month_bootstrap (
  household_id uuid not null references public.household (id) on delete cascade,
  year numeric not null check (year >= 1970 and year < 2100),
  month numeric not null check (month >= 1 and month <= 12),
  source_year numeric not null,
  source_month numeric not null check (source_month >= 1 and source_month <= 12),
  bootstrapped_at timestamptz not null default now(),
  primary key (household_id, year, month)
);

revoke all on table public.budget_month_bootstrap from public, anon, authenticated;
grant all on table public.budget_month_bootstrap to service_role;

alter table public.budget_month_bootstrap enable row level security;

comment on table public.budget_month_bootstrap is
  'Tracks auto-copied budget months for idempotency; RLS on, no client policies — only security definer RPCs touch it.';

create or replace function public.find_recent_planned_budget_month(
  p_month numeric,
  p_year numeric
)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select (
    select jsonb_build_object(
      'year', trunc(c.year)::int,
      'month', trunc(c.month)::int
    )
    from public.categories c
    where c.household_id = public.current_household_id()
      and public.budget_month_sort_key(c.year, c.month)
        < public.budget_month_sort_key(p_year, p_month)
    order by public.budget_month_sort_key(c.year, c.month) desc
    limit 1
  );
$$;

revoke all on function public.find_recent_planned_budget_month(numeric, numeric) from public;
grant execute on function public.find_recent_planned_budget_month(numeric, numeric)
  to authenticated, service_role;

comment on function public.find_recent_planned_budget_month(numeric, numeric) is
  'Read-only: latest earlier household month that has at least one category.';

create or replace function public.ensure_budget_month_from_recent(
  p_month numeric,
  p_year numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_hid uuid;
  v_uid uuid;
  v_target_key bigint;
  v_src_year numeric;
  v_src_month numeric;
  v_existing integer;
  v_cat record;
  v_new_cat_id uuid;
  v_item record;
  v_income record;
  v_lock_key bigint;
  v_target_income integer;
begin
  v_uid := auth.uid();
  v_hid := public.current_household_id();
  if v_hid is null or v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_month is null or p_year is null or p_month < 1 or p_month > 12 then
    raise exception 'invalid_month' using errcode = '22023';
  end if;

  v_target_key := public.budget_month_sort_key(p_year, p_month);
  v_lock_key := hashtextextended(
    v_hid::text || ':' || p_year::text || ':' || p_month::text,
    0
  );
  perform pg_advisory_xact_lock(v_lock_key);

  select count(*)::integer into v_existing
  from public.categories
  where household_id = v_hid
    and year is not distinct from p_year
    and month is not distinct from p_month;

  if v_existing > 0 then
    return jsonb_build_object(
      'status', 'already_has_plan',
      'copied', false
    );
  end if;

  delete from public.budget_month_bootstrap b
  where b.household_id = v_hid
    and b.year is not distinct from p_year
    and b.month is not distinct from p_month
    and not exists (
      select 1
      from public.categories c
      where c.household_id = v_hid
        and c.year is not distinct from p_year
        and c.month is not distinct from p_month
    );

  select c.year, c.month
  into v_src_year, v_src_month
  from public.categories c
  where c.household_id = v_hid
    and public.budget_month_sort_key(c.year, c.month) < v_target_key
  order by public.budget_month_sort_key(c.year, c.month) desc
  limit 1;

  if v_src_year is null then
    return jsonb_build_object(
      'status', 'no_source',
      'copied', false
    );
  end if;

  begin
    insert into public.budget_month_bootstrap (
      household_id,
      year,
      month,
      source_year,
      source_month
    ) values (
      v_hid,
      p_year,
      p_month,
      v_src_year,
      v_src_month
    );
  exception
    when unique_violation then
      select count(*)::integer into v_existing
      from public.categories
      where household_id = v_hid
        and year is not distinct from p_year
        and month is not distinct from p_month;
      if v_existing > 0 then
        return jsonb_build_object(
          'status', 'already_has_plan',
          'copied', false
        );
      end if;
      raise;
  end;

  for v_cat in
    select id, name, color, sort_order, created_at
    from public.categories
    where household_id = v_hid
      and year is not distinct from v_src_year
      and month is not distinct from v_src_month
    order by sort_order asc nulls last, created_at asc, id asc
  loop
    insert into public.categories (
      name,
      household_id,
      month,
      year,
      color,
      sort_order,
      created_at
    ) values (
      v_cat.name,
      v_hid,
      p_month,
      p_year,
      v_cat.color,
      v_cat.sort_order,
      v_cat.created_at
    )
    returning id into v_new_cat_id;

    for v_item in
      select li.name, li.planned_amount, li.due_day, li.debt_id, li.created_at
      from public.line_items li
      where li.category_id = v_cat.id
      order by li.created_at asc, li.id asc
    loop
      insert into public.line_items (
        name,
        category_id,
        created_by,
        planned_amount,
        month,
        year,
        due_day,
        debt_id,
        created_at
      ) values (
        v_item.name,
        v_new_cat_id,
        v_uid,
        v_item.planned_amount,
        p_month,
        p_year,
        v_item.due_day,
        v_item.debt_id,
        v_item.created_at
      );
    end loop;
  end loop;

  select count(*)::integer into v_target_income
  from public.income
  where household_id = v_hid
    and year is not distinct from p_year
    and month is not distinct from p_month;

  if v_target_income = 0 then
    for v_income in
      select i.name, i.amount, i.created_by
      from public.income i
      where i.household_id = v_hid
        and i.year is not distinct from v_src_year
        and i.month is not distinct from v_src_month
      order by i.created_at asc, i.id asc
    loop
      insert into public.income (
        name,
        amount,
        created_by,
        household_id,
        month,
        year
      ) values (
        v_income.name,
        v_income.amount,
        coalesce(v_income.created_by, v_uid),
        v_hid,
        p_month,
        p_year
      );
    end loop;
  end if;

  return jsonb_build_object(
    'status', 'copied',
    'copied', true,
    'source_year', trunc(v_src_year)::int,
    'source_month', trunc(v_src_month)::int
  );
end;
$$;

revoke all on function public.ensure_budget_month_from_recent(numeric, numeric) from public;
grant execute on function public.ensure_budget_month_from_recent(numeric, numeric)
  to authenticated, service_role;

comment on function public.ensure_budget_month_from_recent(numeric, numeric) is
  'If the target month has no groups, copy groups, line items (planned only), and income from the most recent earlier planned month.';