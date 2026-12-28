export const ONBOARDING_DONE_COOKIE = 'bb_onboarding_done';

export function onboardingDoneCookieOptions() {
  return {
    path: '/',
    maxAge: 60 * 60 * 24 * 400,
    sameSite: 'lax' as const,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  };
}