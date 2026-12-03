'use server';

import { createClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';
import { writeColorThemeCookie } from '@/app/queries/colorThemeCookie';
import { isColorThemeId } from '@/lib/color-themes';

export async function updateColorTheme(
  themeId: string,
): Promise<{ ok: true } | { ok: false }> {
  if (!isColorThemeId(themeId)) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false };

  const { data, error } = await supabase
    .from('users')
    .update({ color_theme: themeId })
    .eq('id', user.id)
    .select('id');

  if (error || !data || data.length === 0) {
    if (error) console.error(error);
    return { ok: false };
  }

  await writeColorThemeCookie(themeId);
  revalidatePath('/settings');
  return { ok: true };
}
