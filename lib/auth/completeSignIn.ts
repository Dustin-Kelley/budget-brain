import type { SupabaseClient } from '@supabase/supabase-js';

import { clearColorThemeCookie } from '@/app/queries/colorThemeCookie';
import { registerCurrentUserWithHousehold } from '@/lib/household/registerUser';

/** Ensures app profile exists after Supabase Auth sign-in (email OTP or Google). */
export async function ensureAppUserAfterAuth(supabase: SupabaseClient) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) {
    return { error: null as string | null };
  }

  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (!existingUser) {
    const { error: registerError } = await registerCurrentUserWithHousehold(supabase);
    if (registerError) {
      return { error: registerError };
    }
  }

  await clearColorThemeCookie();
  return { error: null as string | null };
}
