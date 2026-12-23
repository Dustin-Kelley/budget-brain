import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { getMonthAndYearNumberFromDate } from '@/lib/utils';
import { kindFromType, money } from '@/lib/budget/math';
import { resolveCategoryColor } from '@/lib/category-colors';
import { ensureBudgetDefaults } from '@/app/mutations/ensureBudgetDefaults';
import { ensureBudgetMonthFromRecent } from '@/app/mutations/ensureBudgetMonthFromRecent';
import { orderCategories } from '@/lib/budget/categoryOrder';
import { storedDueDay } from '@/lib/budget/dueDay';
import {
  isMissingAccountColumn,
  isMissingCategoryColor,
  isMissingCategorySortOrder,
  isMissingDebtLink,
  isMissingLineItemDueDay,
  isMissingAvatarColumn,
} from '@/lib/budget/schema';
import type { BudgetSubmitter } from '@/lib/budget/types';
import {
  findRecentTemplateMonth as pickRecentTemplateMonth,
  monthLabel,
  shiftMonth,
  toMonthParam,
} from '@/lib/budget/month';
import type {
  BudgetAccount,
  BudgetGroup,
  BudgetIncome,
  BudgetMonth,
  BudgetTransaction,
} from '@/lib/budget/types';

function asOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

function emptyMonth(
  monthParam: string,
  label: string,
  previousMonthParam: string,
  previousMonthLabel: string,
  loadError: string | null,
): BudgetMonth {
  return {
    monthParam,
    monthLabel: label,
    previousMonthParam,
    previousMonthLabel,
    canCopyPrevious: false,
    income: [],
    groups: [],
    transactions: [],
    accounts: [],
    accountsLinked: false,
    loadError,
  };
}

/** Full pages need every transaction. Home only needs amounts for the summary. */
export type BudgetLoadScope = 'full' | 'summary';

export const getBudgetMonth = cache(async function getBudgetMonth(
  date: string | undefined,
  scope: BudgetLoadScope = 'full',
): Promise<BudgetMonth> {
  const loaded = await loadBudgetMonth(date, scope);
  if (loaded.loadError) return loaded;
  if (loaded.groups.length > 0) return loaded;

  const ensured = await ensureBudgetMonthFromRecent(date);
  if (ensured.ok && ensured.copied) {
    return loadBudgetMonth(date, scope);
  }

  if (ensured.ok && ensured.status === 'no_source') {
    const seeded = await ensureBudgetDefaults(date);
    if (seeded.seeded) return loadBudgetMonth(date, scope);
  }

  return loaded;
});

async function loadBudgetMonth(
  date: string | undefined,
  scope: BudgetLoadScope,
): Promise<BudgetMonth> {
  const { currentUser } = await getCurrentUser();
  if (!currentUser?.household_id) redirect('/welcome');

  const supabase = await createClient();
  const householdId = currentUser.household_id;
  const { monthNumber, yearNumber } = getMonthAndYearNumberFromDate(date);
  const monthParam = toMonthParam(monthNumber, yearNumber);
  const label = monthLabel(monthNumber, yearNumber);
  const calendarPrevious = shiftMonth(monthNumber, yearNumber, -1);
  const template = await loadRecentTemplateMonth(
    supabase,
    householdId,
    monthNumber,
    yearNumber,
  );
  const previousMonthParam =
    template?.param ??
    toMonthParam(calendarPrevious.monthNumber, calendarPrevious.year);
  const previousLabel =
    template?.label ?? monthLabel(calendarPrevious.monthNumber, calendarPrevious.year);

  let accountsQuery;
  if (scope === 'full') {
    accountsQuery = supabase
      .from('accounts')
      .select('id, name, institution')
      .eq('household_id', householdId)
      .eq('is_active', true)
      .order('name', { ascending: true });
  } else {
    accountsQuery = Promise.resolve({ data: [], error: null });
  }

  let transactionsQuery;
  if (scope === 'summary') {
    transactionsQuery = readSummaryTransactions(
      supabase,
      householdId,
      monthNumber,
      yearNumber,
    );
  } else {
    transactionsQuery = readTransactions(
      supabase,
      householdId,
      monthNumber,
      yearNumber,
    );
  }

  const [incomeRes, categoryRes, txnLoad, accountRes] =
    await Promise.all([
      supabase
        .from('income')
        .select('id, name, amount, created_at')
        .eq('household_id', householdId)
        .eq('month', monthNumber)
        .eq('year', yearNumber)
        .order('created_at', { ascending: true }),
      loadMonthCategories(supabase, householdId, monthNumber, yearNumber),
      transactionsQuery,
      accountsQuery,
    ]);

  const failed = incomeRes.error ?? categoryRes.error ?? txnLoad.error;
  if (failed) {
    console.error(failed);
    return emptyMonth(
      monthParam,
      label,
      previousMonthParam,
      previousLabel,
      'The budget could not be loaded. Refresh and try again.',
    );
  }

  const income: BudgetIncome[] = (incomeRes.data ?? []).map((row) => ({
    id: row.id,
    name: row.name?.trim() || 'Income',
    amount: money(row.amount),
  }));

  const groups: BudgetGroup[] = (categoryRes.data ?? []).map((row) => {
    const items = [...(row.line_items ?? [])].sort((a, b) =>
      (a.created_at ?? '').localeCompare(b.created_at ?? ''),
    );
    return {
      id: row.id,
      name: row.name?.trim() || 'Group',
      colorKey: row.color,
      items: items.map((item) => ({
        id: item.id,
        name: item.name?.trim() || 'Item',
        planned: money(item.planned_amount),
        dueDay: storedDueDay(item.due_day),
        debtId: item.debt_id ?? null,
      })),
    };
  });

  let accounts: BudgetAccount[] = [];
  if (txnLoad.linked && !accountRes.error) {
    accounts = (accountRes.data ?? []).map((account) => ({
      id: account.id,
      name: account.name,
      institution: account.institution,
    }));
  } else if (accountRes.error && txnLoad.linked) {
    console.error(accountRes.error);
  }

  const accountNames = new Map(
    accounts.map((account) => [account.id, account.name]),
  );

  const transactions: BudgetTransaction[] = [...txnLoad.rows]
    .sort((a, b) => {
      const dateCompare = (b.date ?? '').localeCompare(a.date ?? '');
      if (dateCompare !== 0) return dateCompare;
      return (b.created_at ?? '').localeCompare(a.created_at ?? '');
    })
    .map((row) => {
      const lineItem = asOne(row.line_items);
      const category = lineItem ? asOne(lineItem.categories) : null;
      const accountId = row.account_id;
      const groupIndex = category
        ? groups.findIndex((group) => group.id === category.id)
        : -1;
      let groupColor: string | null = null;
      if (category) {
        const colorIndex = groupIndex >= 0 ? groupIndex : groups.length;
        groupColor = resolveCategoryColor(category.color, colorIndex);
      }
      return {
        id: row.id,
        amount: money(row.amount),
        date: row.date,
        description: row.description?.trim() ?? '',
        lineItemId: row.line_item_id,
        lineItemName: lineItem?.name ?? null,
        groupName: category?.name ?? null,
        groupColor,
        accountId,
        accountName: accountId ? (accountNames.get(accountId) ?? null) : null,
        kind: kindFromType(row.type),
        createdAt: row.created_at,
        createdBy: row.created_by ?? null,
        submitter: mapTxnSubmitter(row),
      };
    });

  const previousCount = template ? 1 : 0;

  return {
    monthParam,
    monthLabel: label,
    previousMonthParam,
    previousMonthLabel: previousLabel,
    canCopyPrevious: groups.length === 0 && previousCount > 0,
    income,
    groups,
    transactions,
    accounts,
    accountsLinked: txnLoad.linked,
    loadError: null,
  };
}

type TxnSubmitterRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  avatar_url?: string | null;
};

type TxnRow = {
  id: string;
  amount: number | null;
  date: string | null;
  description: string | null;
  line_item_id: string | null;
  type: string | null;
  created_at: string;
  created_by?: string | null;
  account_id: string | null;
  submitter?: TxnSubmitterRow | TxnSubmitterRow[] | null;
  line_items:
    | {
        name: string | null;
        categories:
          | { id: string; name: string | null; color: string | null }
          | { id: string; name: string | null; color: string | null }[]
          | null;
      }
    | {
        name: string | null;
        categories:
          | { id: string; name: string | null; color: string | null }
          | { id: string; name: string | null; color: string | null }[]
          | null;
      }[]
    | null;
};

type CategoryRow = {
  id: string;
  name: string | null;
  color: string | null;
  created_at: string;
  line_items:
    | {
        id: string;
        name: string | null;
        planned_amount: number | null;
        created_at: string;
        due_day: number | null;
        debt_id: string | null;
      }[]
    | null;
};

type LineItemColumns = {
  withDue: boolean;
  withDebt: boolean;
};

function lineItemColumns({ withDue, withDebt }: LineItemColumns) {
  const extra: string[] = [];
  if (withDue) extra.push('due_day');
  if (withDebt) extra.push('debt_id');
  if (extra.length === 0) return 'id, name, planned_amount, created_at';
  return `id, name, planned_amount, created_at, ${extra.join(', ')}`;
}

/** Drop one missing column so the next read can try again. */
function withoutMissingColumn(
  error: { code?: string; message?: string },
  columns: LineItemColumns,
): LineItemColumns | null {
  if (columns.withDue && isMissingLineItemDueDay(error)) {
    return { ...columns, withDue: false };
  }
  if (columns.withDebt && isMissingDebtLink(error)) {
    return { ...columns, withDebt: false };
  }
  return null;
}

async function loadRecentTemplateMonth(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  monthNumber: number,
  yearNumber: number,
): Promise<{ param: string; label: string } | null> {
  const { data, error } = await supabase
    .from('categories')
    .select('year, month')
    .eq('household_id', householdId);

  if (error) {
    console.error('loadRecentTemplateMonth:', error);
    return null;
  }

  return pickRecentTemplateMonth(data ?? [], yearNumber, monthNumber);
}

async function loadMonthCategories(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  monthNumber: number,
  yearNumber: number,
): Promise<{ data: CategoryRow[] | null; error: { message: string } | null }> {
  let columns: LineItemColumns = { withDue: true, withDebt: true };
  let loaded = await loadMonthCategoriesOnce(
    supabase,
    householdId,
    monthNumber,
    yearNumber,
    columns,
  );
  while (loaded.error) {
    const next = withoutMissingColumn(loaded.error, columns);
    if (!next) break;
    columns = next;
    loaded = await loadMonthCategoriesOnce(
      supabase,
      householdId,
      monthNumber,
      yearNumber,
      columns,
    );
  }
  return loaded;
}

async function loadMonthCategoriesOnce(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  monthNumber: number,
  yearNumber: number,
  columns: LineItemColumns,
): Promise<{ data: CategoryRow[] | null; error: { message: string } | null }> {
  const items = lineItemColumns(columns);
  const withColor = (useSort: boolean) =>
    orderCategories(
      supabase
        .from('categories')
        .select(`id, name, color, created_at, line_items(${items})`)
        .eq('household_id', householdId)
        .eq('month', monthNumber)
        .eq('year', yearNumber),
      useSort,
    );

  let result = await withColor(true);
  if (result.error && isMissingCategorySortOrder(result.error)) {
    result = await withColor(false);
  }
  if (!result.error || !isMissingCategoryColor(result.error)) {
    return {
      data: toCategoryRows(asCategoryQuery(result.data), columns),
      error: result.error,
    };
  }

  const plain = (useSort: boolean) =>
    orderCategories(
      supabase
        .from('categories')
        .select(`id, name, created_at, line_items(${items})`)
        .eq('household_id', householdId)
        .eq('month', monthNumber)
        .eq('year', yearNumber),
      useSort,
    );

  let fallback = await plain(true);
  if (fallback.error && isMissingCategorySortOrder(fallback.error)) {
    fallback = await plain(false);
  }
  return {
    data: toCategoryRows(asCategoryQuery(fallback.data), columns),
    error: fallback.error,
  };
}

function asCategoryQuery(data: unknown) {
  return data as Parameters<typeof toCategoryRows>[0];
}

function toCategoryRows(
  rows:
    | {
        id: string;
        name: string | null;
        color?: string | null;
        created_at: string;
        line_items:
          | {
              id: string;
              name: string | null;
              planned_amount: number | null;
              created_at: string;
              due_day?: number | null;
              debt_id?: string | null;
            }[]
          | null;
      }[]
    | null,
  columns: LineItemColumns,
): CategoryRow[] | null {
  if (!rows) return null;
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color ?? null,
    created_at: row.created_at,
    line_items: (row.line_items ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      planned_amount: item.planned_amount,
      created_at: item.created_at,
      due_day: columns.withDue ? storedDueDay(item.due_day) : null,
      debt_id: columns.withDebt ? (item.debt_id ?? null) : null,
    })),
  }));
}

async function readSummaryTransactions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  monthNumber: number,
  yearNumber: number,
): Promise<{ linked: false; error: { message: string } | null; rows: TxnRow[] }> {
  const result = await supabase
    .from('transactions')
    .select('amount, line_item_id, type')
    .eq('household_id', householdId)
    .eq('month', monthNumber)
    .eq('year', yearNumber);

  if (result.error) {
    return { linked: false, error: result.error, rows: [] };
  }

  const rows = (result.data ?? []).map((row) => ({
    id: '',
    amount: row.amount,
    date: null,
    description: null,
    line_item_id: row.line_item_id,
    type: row.type,
    created_at: '',
    created_by: null,
    account_id: null,
    submitter: null,
    line_items: null,
  }));

  return { linked: false, error: null, rows };
}

function asTxnRows(rows: unknown[], accountFallback: string | null | undefined) {
  return rows.map((value) => {
    const row = value as {
      id: string;
      amount: number | null;
      date: string | null;
      description: string | null;
      line_item_id: string | null;
      type: string | null;
      created_at: string;
      created_by?: string | null;
      account_id?: string | null;
      submitter?: TxnSubmitterRow | TxnSubmitterRow[] | null;
      line_items: unknown;
    };
    let accountId = row.account_id ?? null;
    if (accountFallback !== undefined) accountId = accountFallback;
    return {
      id: row.id,
      amount: row.amount,
      date: row.date,
      description: row.description,
      line_item_id: row.line_item_id,
      type: row.type,
      created_at: row.created_at,
      created_by: row.created_by ?? null,
      account_id: accountId,
      submitter: row.submitter ?? null,
      line_items: asLineItems(row.line_items),
    } satisfies TxnRow;
  });
}

function mapTxnSubmitter(row: TxnRow): BudgetSubmitter | null {
  if (!row.created_by) return null;
  const submitter = asOne(row.submitter ?? null);
  return {
    id: row.created_by,
    firstName: submitter?.first_name ?? null,
    lastName: submitter?.last_name ?? null,
    email: submitter?.email ?? null,
    avatarUrl: submitter?.avatar_url ?? null,
  };
}

function txnSubmitterSelect(withAvatar: boolean) {
  const avatar = withAvatar ? ', avatar_url' : '';
  return `created_by, submitter:users!transactions_created_by_fkey(id, first_name, last_name, email${avatar})`;
}

function asLineItems(value: unknown): TxnRow['line_items'] {
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    return value.map((item) => asLineItem(item));
  }
  return asLineItem(value);
}

function asLineItem(value: unknown) {
  const row = value as { name?: string | null; categories?: unknown };
  return {
    name: row.name ?? null,
    categories: asCategory(row.categories),
  };
}

function asCategory(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  if (Array.isArray(value)) {
    return value.map((item) => asOneCategory(item));
  }
  return asOneCategory(value);
}

function asOneCategory(value: unknown) {
  const row = value as {
    id?: string;
    name?: string | null;
    color?: string | null;
  };
  return {
    id: row.id ?? '',
    name: row.name ?? null,
    color: row.color ?? null,
  };
}

async function readTransactions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  householdId: string,
  monthNumber: number,
  yearNumber: number,
  linked = true,
  colorLinked = true,
  avatarLinked = true,
): Promise<{ linked: boolean; error: { message: string } | null; rows: TxnRow[] }> {
  const submitter = txnSubmitterSelect(avatarLinked);
  const lineColor = colorLinked
    ? 'line_items(name, categories(id, name, color))'
    : 'line_items(name, categories(id, name))';

  if (linked) {
    const select = `id, amount, date, description, line_item_id, type, created_at, account_id, ${submitter}, ${lineColor}`;
    const withAccount = await supabase
      .from('transactions')
      .select(select)
      .eq('household_id', householdId)
      .eq('month', monthNumber)
      .eq('year', yearNumber)
      .order('date', { ascending: false });

    if (!withAccount.error) {
      return {
        linked: true,
        error: null,
        rows: asTxnRows(withAccount.data ?? [], undefined),
      };
    }
    if (avatarLinked && isMissingAvatarColumn(withAccount.error)) {
      return readTransactions(
        supabase,
        householdId,
        monthNumber,
        yearNumber,
        linked,
        colorLinked,
        false,
      );
    }
    if (colorLinked && isMissingCategoryColor(withAccount.error)) {
      return readTransactions(
        supabase,
        householdId,
        monthNumber,
        yearNumber,
        linked,
        false,
        avatarLinked,
      );
    }
    if (!isMissingAccountColumn(withAccount.error)) {
      return { linked: true, error: withAccount.error, rows: [] };
    }
  }

  const plainSelect = `id, amount, date, description, line_item_id, type, created_at, ${submitter}, ${lineColor}`;
  const plain = await supabase
    .from('transactions')
    .select(plainSelect)
    .eq('household_id', householdId)
    .eq('month', monthNumber)
    .eq('year', yearNumber)
    .order('date', { ascending: false });

  if (plain.error && avatarLinked && isMissingAvatarColumn(plain.error)) {
    return readTransactions(
      supabase,
      householdId,
      monthNumber,
      yearNumber,
      false,
      colorLinked,
      false,
    );
  }
  if (plain.error && colorLinked && isMissingCategoryColor(plain.error)) {
    return readTransactions(
      supabase,
      householdId,
      monthNumber,
      yearNumber,
      false,
      false,
      avatarLinked,
    );
  }

  return {
    linked: false,
    error: plain.error,
    rows: asTxnRows(plain.data ?? [], null),
  };
}
