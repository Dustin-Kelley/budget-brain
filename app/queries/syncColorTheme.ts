import { createClient } from '@/utils/supabase/server';
import { isColorThemeId, type ColorThemeId } from '@/lib/color-themes';
import {
  readColorThemeCookie,
  writeColorThemeCookie,
} from '@/app/queries/colorThemeCookie';

function missingThemeColumn(message: string) {
  return message.toLowerCase().includes('color_theme');
}

/**
 * Copy the account theme onto this device's cookie when they differ.
 * A missing column leaves the cookie alone. No saved theme becomes Default.
 */
export async function syncColorThemeCookieFromAccount(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('users')
    .select('color_theme')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    if (!missingThemeColumn(error.message)) console.error(error);
    return;
  }

  let next: ColorThemeId = 'default';
  if (data && isColorThemeId(data.color_theme)) next = data.color_theme;

  const current = await readColorThemeCookie();
  if (current === next) return;
  await writeColorThemeCookie(next);
}
