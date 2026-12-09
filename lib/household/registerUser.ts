import type { SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_HOUSEHOLD_NAME = 'Your Household';

/** Creates a household + profile row on first sign-in. Idempotent when already registered. */
export async function registerCurrentUserWithHousehold(
  supabase: SupabaseClient,
  householdName: string = DEFAULT_HOUSEHOLD_NAME,
): Promise<{ householdId: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('register_current_user_with_household', {
    household_name: householdName,
  });

  if (error) {
    console.error('register_current_user_with_household:', error);
    return { householdId: null, error: error.message };
  }

  if (typeof data === 'string') {
    return { householdId: data, error: null };
  }

  return { householdId: null, error: 'Failed to create household' };
}