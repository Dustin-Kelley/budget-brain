import { cache } from 'react';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import {
  isMissingDebtLink,
  isMissingDebtsTable,
} from '@/lib/budget/schema';
import {
  debtCardView,
  debtDetailView,
  type DebtCardView,
  type DebtDetailView,
  type DebtPaymentRecord,
  type DebtRecord,
} from '@/lib/debts/present';
import type { Database } from '@/supabase/supabase';

type DebtTableRow = Database['public']['Tables']['debts']['Row'];

export type DebtChoice = {
  id: string;
  name: string;
  archived: boolean;
};

function asNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined) return 0;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return numeric;
}

function asRecord(row: DebtTableRow): DebtRecord {
  return {
    id: row.id,
    name: row.name,
    lender: row.lender,
    kind: row.kind,
    originalBalance: asNumber(row.original_balance),
    balance: asNumber(row.balance),
    balanceAsOf: row.balance_as_of,
    apr: asNumber(row.apr),
    termMonths: row.term_months,
    requiredPayment: asNumber(row.required_payment),
    plannedPayment:
      row.planned_payment === null ? null : asNumber(row.planned_payment),
    dueDay: row.due_day,
    startDate: row.start_date,
    finalPaymentDate: row.final_payment_date,
    notes: row.notes,
    archived: row.archived,
  };
}

async function household() {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) return null;
  const supabase = await createClient();
  return { supabase, householdId: currentUser.household_id };
}

export const getDebtOptions = cache(async function getDebtOptions(): Promise<{
  ready: boolean;
  debts: DebtChoice[];
}> {
  const ctx = await household();
  if (!ctx) return { ready: false, debts: [] };
  const { data, error } = await ctx.supabase
    .from('debts')
    .select('id, name, archived')
    .eq('household_id', ctx.householdId)
    .order('name', { ascending: true });
  if (error && isMissingDebtsTable(error)) return { ready: false, debts: [] };
  if (error) {
    console.error(error);
    return { ready: true, debts: [] };
  }
  return {
    ready: true,
    debts: (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      archived: row.archived,
    })),
  };
});

type LinkRow = { id: string; debt_id: string | null; name: string | null };
type PaymentRow = {
  id: string;
  amount: number | null;
  date: string | null;
  description: string | null;
  type: string | null;
  line_item_id: string | null;
};

async function loadLinks(
  supabase: Awaited<ReturnType<typeof createClient>>,
  debtIds: string[],
) {
  if (debtIds.length === 0) {
    return { links: [] as LinkRow[], missingColumn: false };
  }
  const { data, error } = await supabase
    .from('line_items')
    .select('id, debt_id, name')
    .in('debt_id', debtIds);
  if (error && isMissingDebtLink(error)) {
    return { links: [] as LinkRow[], missingColumn: true };
  }
  if (error) {
    console.error(error);
    return { links: [] as LinkRow[], missingColumn: false };
  }
  return { links: (data ?? []) as LinkRow[], missingColumn: false };
}

async function loadPayments(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  lineItemIds: string[],
) {
  if (lineItemIds.length === 0) return [] as PaymentRow[];
  const { data, error } = await supabase
    .from('transactions')
    .select('id, amount, date, description, type, line_item_id')
    .eq('household_id', householdId)
    .in('line_item_id', lineItemIds);
  if (error) {
    console.error(error);
    return [] as PaymentRow[];
  }
  return (data ?? []) as PaymentRow[];
}

function paymentsForDebt(
  debtId: string,
  links: LinkRow[],
  rows: PaymentRow[],
): DebtPaymentRecord[] {
  const lineIds = new Set(
    links.filter((link) => link.debt_id === debtId).map((link) => link.id),
  );
  const payments: DebtPaymentRecord[] = [];
  for (const row of rows) {
    if (!row.line_item_id || !lineIds.has(row.line_item_id)) continue;
    if (row.type === 'income') continue;
    if (!row.date) continue;
    if (row.amount === null || row.amount <= 0) continue;
    payments.push({
      id: row.id,
      date: row.date,
      amount: asNumber(row.amount),
      description: row.description?.trim() ?? '',
    });
  }
  return payments;
}

function namesForDebt(debtId: string, links: LinkRow[]) {
  const names = new Set<string>();
  for (const link of links) {
    if (link.debt_id !== debtId) continue;
    const name = link.name?.trim();
    if (name) names.add(name);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

export const getDebtCards = cache(async function getDebtCards(): Promise<
  | { ready: false; cards: DebtCardView[] }
  | { ready: true; cards: DebtCardView[] }
> {
  const ctx = await household();
  if (!ctx) return { ready: false, cards: [] };
  const { data, error } = await ctx.supabase
    .from('debts')
    .select('*')
    .eq('household_id', ctx.householdId)
    .order('name', { ascending: true });
  if (error && isMissingDebtsTable(error)) return { ready: false, cards: [] };
  if (error) {
    console.error(error);
    return { ready: true, cards: [] };
  }

  const records = (data ?? []).map(asRecord);
  const { links } = await loadLinks(
    ctx.supabase,
    records.map((record) => record.id),
  );
  const rows = await loadPayments(
    ctx.supabase,
    ctx.householdId,
    links.map((link) => link.id),
  );
  const cards = records.map((record) =>
    debtCardView(record, paymentsForDebt(record.id, links, rows)),
  );
  cards.sort((a, b) => {
    if (a.archived !== b.archived) {
      if (a.archived) return 1;
      return -1;
    }
    return a.name.localeCompare(b.name);
  });
  return { ready: true, cards };
});

export const getDebtDetail = cache(async function getDebtDetail(
  id: string,
): Promise<
  | { status: 'missing-table' }
  | { status: 'not-found' }
  | { status: 'ok'; detail: DebtDetailView }
> {
  const ctx = await household();
  if (!ctx) return { status: 'not-found' };
  const { data, error } = await ctx.supabase
    .from('debts')
    .select('*')
    .eq('id', id)
    .eq('household_id', ctx.householdId)
    .maybeSingle();
  if (error && isMissingDebtsTable(error)) return { status: 'missing-table' };
  if (error || !data) return { status: 'not-found' };

  const record = asRecord(data);
  const { links } = await loadLinks(ctx.supabase, [record.id]);
  const rows = await loadPayments(
    ctx.supabase,
    ctx.householdId,
    links.map((link) => link.id),
  );
  return {
    status: 'ok',
    detail: debtDetailView(
      record,
      paymentsForDebt(record.id, links, rows),
      namesForDebt(record.id, links),
    ),
  };
});
