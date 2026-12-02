-- Optional day of the month a budget line item is due.
-- Null is valid for items like groceries or misc.
-- Does not enable RLS and does not add policies, so it does not change who
-- can read or update a line item. Apply on the hosted project before a due
-- day can save there. Safe to run more than once.

alter table public.line_items
  add column if not exists due_day smallint;

comment on column public.line_items.due_day is
  'Day of the month this line item is due, from 1 to 31. Null means no due date. A month shorter than this day is treated as the last day of that month.';

alter table public.line_items
  drop constraint if exists line_items_due_day_range;

alter table public.line_items
  add constraint line_items_due_day_range
  check (due_day is null or due_day between 1 and 31);
