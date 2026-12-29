-- Let signed-in users mark onboarding complete (columns added in 20261228180000).
-- Without this grant, updates hit "permission denied" and FTUE cannot finish.

grant update (onboarding_completed_at, onboarding_skipped_connect)
  on table public.users
  to authenticated;