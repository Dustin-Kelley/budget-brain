const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function isAllowedRedirectUri(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.hash) return false;
  if (url.username || url.password) return false;
  if (url.protocol === 'https:') return true;
  if (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)) return true;
  const blocked = new Set(['javascript:', 'data:', 'file:', 'vbscript:', 'about:']);
  if (blocked.has(url.protocol)) return false;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    // Native app callbacks such as cursor:// or claude://
    return /^[a-z][a-z0-9+.-]*:$/i.test(url.protocol);
  }
  return false;
}

export function safeOAuthReturnPath(value: string | null | undefined) {
  if (!value) return null;
  if (!value.startsWith('/oauth/')) return null;
  if (value.startsWith('//') || value.includes('\\') || value.includes('://')) {
    return null;
  }
  return value;
}

export const OAUTH_NEXT_COOKIE = 'bb_oauth_next';

export function oauthNextCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 10 * 60,
    secure: process.env.NODE_ENV === 'production',
  };
}