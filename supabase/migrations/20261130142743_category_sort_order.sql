-- Display order for budget groups (categories) inside one household month.
-- Safe to run more than once. Rows that already have sort_order are left alone,
-- so a second run does not wipe an order someone saved.

alter table public.categories
  add column if not exists sort_order integer;

comment on column public.categories.sort_order is
  'Place of this group among the household''s groups for the same year and month. Lower comes first. Omitted on insert; the before-insert trigger puts a new group at the end.';

-- First run: every row is null, so this is row_number() over
-- (partition by household_id, year, month order by created_at, id), starting at 1.
-- A later run only fills rows that are still null, and places them after the
-- highest saved order in that month so it does not collide.
with numbered as (
  select
    id,
    household_id,
    year,
    month,
    row_number() over (
      partition by household_id, year, month
      order by created_at asc, id asc
    ) as rn
  from public.categories
  where sort_order is null
),
floors as (
  select
    household_id,
    year,
    month,
    coalesce(max(sort_order), 0) as floor
  from public.categories
  group by household_id, year, month
)
update public.categories as category
set sort_order = floors.floor + numbered.rn
from numbered
join floors
  on floors.household_id = numbered.household_id
 and floors.year is not distinct from numbered.year
 and floors.month is not distinct from numbered.month
where category.id = numbered.id;

alter table public.categories
  alter column sort_order set not null;

create index if not exists categories_household_month_sort_idx
  on public.categories (household_id, year, month, sort_order);

-- New groups go to the end of that month unless the insert names an order
-- (month copy does, so the saved order carries over).
create or replace function public.categories_assign_sort_order()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.sort_order is not null then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtext(
      'categories:'
      || coalesce(new.household_id::text, '')
      || ':'
      || coalesce(new.year::text, '')
      || ':'
      || coalesce(new.month::text, '')
    )
  );

  select coalesce(max(sort_order), 0) + 1
    into new.sort_order
  from public.categories
  where household_id = new.household_id
    and year is not distinct from new.year
    and month is not distinct from new.month;

  return new;
end;
$$;

revoke all on function public.categories_assign_sort_order() from public;
revoke all on function public.categories_assign_sort_order() from anon;
grant execute on function public.categories_assign_sort_order() to authenticated, service_role;

drop trigger if exists categories_assign_sort_order on public.categories;
create trigger categories_assign_sort_order
  before insert on public.categories
  for each row
  execute function public.categories_assign_sort_order();

-- Swap two groups in one transaction. Rows are locked in id order so two
-- overlapping moves cannot deadlock. RLS still applies: a household only
-- sees and updates its own groups.
create or replace function public.swap_category_sort_order(
  category_id uuid,
  neighbor_id uuid
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  low_id uuid;
  high_id uuid;
  low_row public.categories%rowtype;
  high_row public.categories%rowtype;
  moved public.categories%rowtype;
  neighbor public.categories%rowtype;
begin
  if category_id is null or neighbor_id is null or category_id = neighbor_id then
    raise exception 'Choose two different groups';
  end if;

  if category_id < neighbor_id then
    low_id := category_id;
    high_id := neighbor_id;
  else
    low_id := neighbor_id;
    high_id := category_id;
  end if;

  select *
    into low_row
  from public.categories
  where id = low_id
  for update;

  select *
    into high_row
  from public.categories
  where id = high_id
  for update;

  if low_row.id is null or high_row.id is null then
    raise exception 'Those groups could not be reordered';
  end if;

  if category_id = low_row.id then
    moved := low_row;
    neighbor := high_row;
  else
    moved := high_row;
    neighbor := low_row;
  end if;

  if moved.household_id is distinct from neighbor.household_id
     or moved.year is distinct from neighbor.year
     or moved.month is distinct from neighbor.month then
    raise exception 'Those groups are not in the same month';
  end if;

  if auth.uid() is not null
     and moved.household_id is distinct from public.current_household_id() then
    raise exception 'Those groups could not be reordered';
  end if;

  update public.categories as category
  set sort_order = case category.id
    when moved.id then neighbor.sort_order
    else moved.sort_order
  end
  where category.id in (moved.id, neighbor.id);
end;
$$;

revoke all on function public.swap_category_sort_order(uuid, uuid) from public;
revoke all on function public.swap_category_sort_order(uuid, uuid) from anon;
grant execute on function public.swap_category_sort_order(uuid, uuid) to authenticated, service_role;
