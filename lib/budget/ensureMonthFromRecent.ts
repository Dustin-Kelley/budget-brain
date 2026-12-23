import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { monthLabel, toMonthParam } from '@/lib/budget/month';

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
  if (
    typeof data.source_year === 'number' &&
    typeof data.source_month === 'number' &&
    data.source_month >= 1 &&
    data.source_month <= 12
  ) {
    sourceMonthParam = toMonthParam(data.source_month, data.source_year);
    sourceMonthLabel = monthLabel(data.source_month, data.source_year);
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