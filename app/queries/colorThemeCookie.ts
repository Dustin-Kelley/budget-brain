import { cookies } from 'next/headers';
import { COLOR_THEME_COOKIE } from '@/lib/color-themes';

const COOKIE_OPTIONS = {
  path: '/',
  maxAge: 0,
  sameSite: 'lax' as const,
};

/** Clear a legacy accent-theme cookie so pre-removal picks cannot tint chrome. */
export async function clearColorThemeCookie() {
  const jar = await cookies();
  jar.set(COLOR_THEME_COOKIE, '', COOKIE_OPTIONS);
}
