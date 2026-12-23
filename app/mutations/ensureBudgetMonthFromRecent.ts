'use server';

import { createClient } from '@/utils/supabase/server';
import {
  ensureMonthRpcArgs,
  parseEnsureMonthRpc,
  type EnsureMonthFromRecentResult,
} from '@/lib/budget/ensureMonthFromRecent';
import { revalidateBudgetViews } from '@/app/mutations/revalidateAppPaths';

export async function ensureBudgetMonthFromRecent(
  date: string | undefined,
): Promise<EnsureMonthFromRecentResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('ensure_budget_month_from_recent', {
    ...ensureMonthRpcArgs(date),
  });

  if (error) {
    console.error('ensure_budget_month_from_recent:', error);
    return { ok: false, error: error.message };
  }

  const parsed = parseEnsureMonthRpc(data as Parameters<typeof parseEnsureMonthRpc>[0]);
  if (parsed.ok && parsed.copied) {
    revalidateBudgetViews();
  }
  return parsed;
}