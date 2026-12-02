-- Color theme chosen in Settings. Null matches the monochrome Default theme.
-- Allowed ids must match lib/color-themes.ts.
--
-- Does not enable RLS and does not add policies, so it does not change who
-- can update a user row. Apply on the hosted project before the setting can
-- save there. Safe to run more than once.

alter table public.users
  add column if not exists color_theme text;

comment on column public.users.color_theme is
  'Preset color theme id: default, ocean, sunset, forest, berry, midnight, or coral. Null matches default. Does not change under-budget green or over-budget red.';

alter table public.users
  drop constraint if exists users_color_theme_allowed;

alter table public.users
  add constraint users_color_theme_allowed
  check (
    color_theme is null
    or color_theme in (
      'default',
      'ocean',
      'sunset',
      'forest',
      'berry',
      'midnight',
      'coral'
    )
  );
