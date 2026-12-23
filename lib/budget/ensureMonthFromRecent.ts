import type { SupabaseClient } from '@supabase/supabase-js';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { monthLabel, toMonthParam } from '@/lib/budget/month';
import type { Database } from '@/supabase/supabase';

export type EnsureMonthFromRecentResult =
  | {
      ok: true;
      status: 'copied' | 'already_has_plan' | 'no_source';
      copied: boolean;
      sourceMonthParam: string | null;
      sourceMonthLabel: string | null;
    }
  | { ok: false; error: string };

type RpcRow = {
  status: string;
  copied?: boolean;
  source_year?: number;
  source_month?: number;
};

export function parseEnsureMonthRpc(data: RpcRow | null): EnsureMonthFromRecentResult {
  if (!data || typeof data.status !== 'string') {
    return { ok: false, error: 'Unexpected response from ensure_budget_month_from_recent' };
  }

  const status = data.status as EnsureMonthFromRecentResult extends { ok: true }
    ? EnsureMonthFromRecentResult['status']
    : string;

  if (status !== 'copied' && status !== 'already_has_plan' && status !== 'no_source') {
    return { ok: false, error: `Unknown ensure status: ${data.status}` };
  }

  let sourceMonthParam: string | null = null;
  let sourceMonthLabel: string | null = null;
  const sourceYear = rpcMonthField(data.source_year);
  const sourceMonth = rpcMonthField(data.source_month);
  if (sourceYear !== null && sourceMonth !== null && sourceMonth >= 1 && sourceMonth <= 12) {
    sourceMonthParam = toMonthParam(Math.trunc(sourceMonth), Math.trunc(sourceYear));
    sourceMonthLabel = monthLabel(Math.trunc(sourceMonth), Math.trunc(sourceYear));
  }

  return {
    ok: true,
    status,
    copied: Boolean(data.copied),
    sourceMonthParam,
    sourceMonthLabel,
  };
}

export function ensureMonthRpcArgs(date: string | undefined) {
  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(date);
  return { p_month: monthNumber, p_year: yearNumber };
}

function rpcMonthField(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function parseRecentPlannedMonthRpc(
  data: unknown,
): { year: number; month: number } | null {
  if (!data || typeof data !== 'object') return null;
  const row = data as { year?: unknown; month?: unknown };
  const year = rpcMonthField(row.year);
  const month = rpcMonthField(row.month);
  if (year === null || month === null) return null;
  if (month < 1 || month > 12) return null;
  return { year: Math.trunc(year), month: Math.trunc(month) };
}

export function templateMonthLabels(row: { year: number; month: number } | null) {
  if (!row) return null;
  return {
    param: toMonthParam(row.month, row.year),
    label: monthLabel(row.month, row.year),
  };
}

/** Calls ensure_budget_month_from_recent. Safe during RSC render (no revalidation). */
export async function invokeEnsureBudgetMonthFromRecent(
  supabase: SupabaseClient<Database>,
  date: string | undefined,
): Promise<EnsureMonthFromRecentResult> {
  const { data, error } = await supabase.rpc('ensure_budget_month_from_recent', {
    ...ensureMonthRpcArgs(date),
  });

  if (error) {
    console.error('ensure_budget_month_from_recent:', error);
    return { ok: false, error: error.message };
  }

  return parseEnsureMonthRpc(data as RpcRow | null);
}