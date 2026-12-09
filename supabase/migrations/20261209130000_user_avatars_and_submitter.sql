-- Profile avatars (Storage + users.avatar_url) and submitter defaults on ledger rows.
-- Does not touch household_sync triggers. Apply on hosted Supabase before merge.

-- ---------------------------------------------------------------------------
-- users.avatar_url + household-scoped read / self update
-- ---------------------------------------------------------------------------

alter table public.users
  add column if not exists avatar_url text;

comment on column public.users.avatar_url is
  'Public URL for the user profile photo in the avatars bucket. Null when unset.';

alter table public.users
  drop constraint if exists users_avatar_url_valid;

alter table public.users
  add constraint users_avatar_url_valid
  check (public.is_valid_stored_avatar_url(avatar_url, id));

-- ---------------------------------------------------------------------------
-- created_by defaults + indexes (budget + ledger transactions)
-- ---------------------------------------------------------------------------

alter table public.transactions
  alter column created_by set default auth.uid();

create index if not exists transactions_created_by_idx
  on public.transactions (created_by)
  where created_by is not null;

alter table public.ledger_transactions
  alter column created_by set default auth.uid();

create index if not exists ledger_transactions_created_by_idx
  on public.ledger_transactions (created_by)
  where created_by is not null;

-- ---------------------------------------------------------------------------
-- Storage: public avatars bucket, writes confined to auth.uid() folder
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_select_own on storage.objects;
create policy avatars_select_own
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

grant usage on schema storage to authenticated;
grant select, insert, update, delete on table storage.objects to authenticated;