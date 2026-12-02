import { cache } from 'react';
import { cookies } from 'next/headers';
import { unstable_rethrow } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import {
  COLOR_THEME_COOKIE,
  isColorThemeId,
  type ColorThemeId,
} from '@/lib/color-themes';

function missingThemeColumn(message: string) {
  return message.toLowerCase().includes('color_theme');
}

function themeFromCookie(value: string | undefined): ColorThemeId | null {
  if (!isColorThemeId(value)) return null;
  return value;
}

/**
 * Saved account theme, then this device's cookie.
 * Null means nothing is saved yet, so the boot script can use localStorage.
 * A missing column (migration not applied) is treated as no account theme.
 */
export const getSavedColorTheme = cache(
  async (): Promise<ColorThemeId | null> => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return null;
    }

    let cookieTheme: ColorThemeId | null = null;

    try {
      const store = await cookies();
      cookieTheme = themeFromCookie(store.get(COLOR_THEME_COOKIE)?.value);
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return cookieTheme;

      const { data, error } = await supabase
        .from('users')
        .select('color_theme')
        .eq('id', user.id)
        .maybeSingle();

      if (error) {
        if (!missingThemeColumn(error.message)) console.error(error);
        return cookieTheme;
      }

      if (data && isColorThemeId(data.color_theme)) return data.color_theme;
      return cookieTheme;
    } catch (error) {
      unstable_rethrow(error);
      console.error(error);
      return cookieTheme;
    }
  },
);
