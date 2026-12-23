'use server';

import { createClient } from '@/utils/supabase/server';
import {
  invokeEnsureBudgetMonthFromRecent,
  type EnsureMonthFromRecentResult,
} from '@/lib/budget/ensureMonthFromRecent';
import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';

export async function ensureBudgetMonthFromRecent(
  date: string | undefined,
  options?: { revalidate?: boolean },
): Promise<EnsureMonthFromRecentResult> {
  const supabase = await createClient();
  const parsed = await invokeEnsureBudgetMonthFromRecent(supabase, date);
  if (parsed.ok && parsed.copied && options?.revalidate) {
    revalidateBudgetViews();
  }
  return parsed;
}