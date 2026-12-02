import { cookies } from 'next/headers';
import {
  COLOR_THEME_COOKIE,
  isColorThemeId,
  type ColorThemeId,
} from '@/lib/color-themes';

const ONE_YEAR = 60 * 60 * 24 * 365;

export async function readColorThemeCookie(): Promise<ColorThemeId | null> {
  const store = await cookies();
  const value = store.get(COLOR_THEME_COOKIE)?.value;
  if (!isColorThemeId(value)) return null;
  return value;
}

export async function writeColorThemeCookie(id: ColorThemeId) {
  const store = await cookies();
  store.set(COLOR_THEME_COOKIE, id, {
    path: '/',
    maxAge: ONE_YEAR,
    sameSite: 'lax',
  });
}

export async function clearColorThemeCookie() {
  const store = await cookies();
  store.delete(COLOR_THEME_COOKIE);
}
