import { safeOAuthReturnPath } from '@/lib/oauth/redirect';

export const AUTH_CALLBACK_PATH = '/auth/callback';

export type AuthCallbackFailure =
  | 'cancelled'
  | 'missing_code'
  | 'exchange_failed'
  | 'provider_error';

const KNOWN_AUTH_ERRORS = new Set<AuthCallbackFailure>([
  'cancelled',
  'missing_code',
  'exchange_failed',
  'provider_error',
]);

export function authCallbackFailureFromSearchParams(
  params: URLSearchParams,
  options?: { hasCode: boolean },
) {
  if (options?.hasCode) return null;
  const providerError = params.get('error');
  if (providerError === 'access_denied') return 'cancelled' satisfies AuthCallbackFailure;
  if (providerError) return 'provider_error' satisfies AuthCallbackFailure;
  if (!params.get('code')) return 'missing_code' satisfies AuthCallbackFailure;
  return null;
}

export function parseLoginAuthErrorParam(
  value: string | null | undefined,
): AuthCallbackFailure | null {
  if (!value || !KNOWN_AUTH_ERRORS.has(value as AuthCallbackFailure)) return null;
  return value as AuthCallbackFailure;
}

export function authCallbackFailureMessage(failure: AuthCallbackFailure) {
  switch (failure) {
    case 'cancelled':
      return 'Google sign-in was cancelled. You can try again or use your email code instead.';
    case 'missing_code':
      return 'Sign-in did not complete. Please try again.';
    case 'exchange_failed':
      return 'We could not finish signing you in. Please try again or use your email code.';
    case 'provider_error':
      return 'Google sign-in failed. Please try again or use your email code.';
    default:
      return 'Something went wrong while signing in.';
  }
}

export function loginPathWithAuthError(failure: AuthCallbackFailure, next?: string | null) {
  const path = safeOAuthReturnPath(next);
  const params = new URLSearchParams({ auth_error: failure });
  if (path) params.set('next', path);
  return `/login?${params.toString()}`;
}

export function resolvePostAuthRedirectPath(
  nextFromQuery: string | null | undefined,
  oauthNextCookie: string | null | undefined,
) {
  return (
    safeOAuthReturnPath(nextFromQuery) ??
    safeOAuthReturnPath(oauthNextCookie) ??
    '/'
  );
}

export function googleOAuthRedirectTo(origin: string) {
  const base = origin.replace(/\/$/, '');
  return `${base}${AUTH_CALLBACK_PATH}`;
}
