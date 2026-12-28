-- CSV import batches log as a single household_activity row (undo removes all imported transactions).

alter table public.household_activity
  drop constraint if exists household_activity_entity_type;

alter table public.household_activity
  add constraint household_activity_entity_type check (
    entity_type in (
      'transaction',
      'line_item',
      'category',
      'income',
      'import_batch'
    )
  );

comment on constraint household_activity_entity_type on public.household_activity is
  'import_batch: one activity row per CSV commit; after_snapshot lists created transaction ids.';