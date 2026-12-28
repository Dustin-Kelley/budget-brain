export function needsOnboarding(
  user: { onboarding_completed_at?: string | null } | null | undefined,
) {
  if (!user) return false;
  return !user.onboarding_completed_at;
}