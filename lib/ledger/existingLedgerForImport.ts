import type { SupabaseClient } from '@supabase/supabase-js';

import type { ExistingLedgerRow } from './prepareLedgerImport';

/** PostgREST default cap (see supabase/config.toml max_rows). */
export const LEDGER_EXISTING_PAGE_SIZE = 1000;

/** Extra days on each side of the import file for fingerprint dedupe. */
export const IMPORT_DEDUPE_DATE_BUFFER_DAYS = 7;

export type PostedDateRange = { from: string; to: string };

export function addCalendarDays(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function importPostedDateRange(
  dates: string[],
  bufferDays = IMPORT_DEDUPE_DATE_BUFFER_DAYS,
): PostedDateRange | null {
  const normalized = dates
    .map((d) => d?.slice(0, 10))
    .filter((d): d is string => Boolean(d && /^\d{4}-\d{2}-\d{2}$/.test(d)));
  if (normalized.length === 0) return null;

  let min = normalized[0];
  let max = normalized[0];
  for (const day of normalized) {
    if (day < min) min = day;
    if (day > max) max = day;
  }

  return {
    from: addCalendarDays(min, -bufferDays),
    to: addCalendarDays(max, bufferDays),
  };
}

type LedgerTxnClient = Pick<SupabaseClient, 'from'>;

const EXISTING_ROW_SELECT = 'id, posted_at, amount, description, external_id';

export async function fetchExistingLedgerRowsForImport(
  supabase: LedgerTxnClient,
  householdId: string,
  accountId: string,
  importDates: string[],
): Promise<ExistingLedgerRow[]> {
  const range = importPostedDateRange(importDates);
  const rows: ExistingLedgerRow[] = [];
  let offset = 0;

  while (true) {
    let query = supabase
      .from('ledger_transactions')
      .select(EXISTING_ROW_SELECT)
      .eq('household_id', householdId)
      .eq('account_id', accountId)
      .order('posted_at', { ascending: true })
      .order('id', { ascending: true });

    if (range) {
      query = query.gte('posted_at', range.from).lte('posted_at', range.to);
    }

    const { data, error } = await query.range(
      offset,
      offset + LEDGER_EXISTING_PAGE_SIZE - 1,
    );
    if (error) throw new Error(error.message);

    const page = data ?? [];
    rows.push(...page);
    if (page.length < LEDGER_EXISTING_PAGE_SIZE) break;
    offset += LEDGER_EXISTING_PAGE_SIZE;
  }

  return rows;
}

export async function fetchStoredExternalIdsOnAccount(
  supabase: LedgerTxnClient,
  householdId: string,
  accountId: string,
): Promise<Set<string>> {
  const ids = new Set<string>();
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from('ledger_transactions')
      .select('external_id')
      .eq('household_id', householdId)
      .eq('account_id', accountId)
      .not('external_id', 'is', null)
      .order('external_id', { ascending: true })
      .range(offset, offset + LEDGER_EXISTING_PAGE_SIZE - 1);

    if (error) throw new Error(error.message);

    const page = data ?? [];
    for (const row of page) {
      if (row.external_id) ids.add(row.external_id);
    }
    if (page.length < LEDGER_EXISTING_PAGE_SIZE) break;
    offset += LEDGER_EXISTING_PAGE_SIZE;
  }

  return ids;
}