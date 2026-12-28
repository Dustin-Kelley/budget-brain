export const ONBOARDING_DONE_COOKIE = 'bb_onboarding_done';

export function onboardingDoneCookieValue(userId: string) {
  return userId;
}

export function isOnboardingDoneForUser(
  cookieValue: string | undefined,
  userId: string,
): boolean {
  return Boolean(cookieValue && cookieValue === userId);
}

export function onboardingDoneCookieOptions() {
  return {
    path: '/',
    maxAge: 60 * 60 * 24 * 400,
    sameSite: 'lax' as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  };
}

export function clearOnboardingDoneCookieOptions() {
  return {
    path: '/',
    maxAge: 0,
    sameSite: 'lax' as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  };
}