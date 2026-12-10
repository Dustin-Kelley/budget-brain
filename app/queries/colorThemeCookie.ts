import { cookies } from 'next/headers';
import { COLOR_THEME_COOKIE } from '@/lib/color-themes';

const COOKIE_OPTIONS = {
  path: '/',
  maxAge: 0,
  sameSite: 'lax' as const,
};

export async function readColorThemeCookie(): Promise<null> {
  return null;
}

export async function clearColorThemeCookie() {
  const jar = await cookies();
  jar.set(COLOR_THEME_COOKIE, '', COOKIE_OPTIONS);
}