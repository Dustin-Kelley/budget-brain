import { formatCurrency } from '@/lib/ledger/constants';
import {
  calendarDay,
  dateFallsOutsideBudgetMonth,
} from '@/lib/budget/month';
import { money, transactionTitle } from '@/lib/budget/math';
import { resolveCategoryColor } from '@/lib/category-colors';
import type {
  BudgetAccount,
  BudgetGroup,
  BudgetKind,
  BudgetTransaction,
} from '@/lib/budget/types';

export type TransactionSort = 'newest' | 'oldest' | 'amount';
export type TransactionKindFilter = 'all' | BudgetKind;

/** Filters for the register. The budget month is separate: it is never a date range. */
export type TransactionListQuery = {
  accountId?: string;
  unassigned: boolean;
  q: string;
  kind: TransactionKindFilter;
  groupId?: string;
  itemId?: string;
  sort: TransactionSort;
};

export type TransactionSearch = {
  account?: string;
  track?: string;
  q?: string;
  kind?: string;
  group?: string;
  item?: string;
  sort?: string;
};

export type ActivitySummary = {
  received: number;
  spent: number;
  left: number;
  count: number;
  unassigned: number;
  unassignedSpent: number;
};

export type TransactionSection = {
  key: string;
  label: string | null;
  rows: BudgetTransaction[];
};

export function emptyTransactionQuery(): TransactionListQuery {
  return {
    unassigned: false,
    q: '',
    kind: 'all',
    sort: 'newest',
  };
}

export function readTransactionListQuery(
  search: TransactionSearch,
): TransactionListQuery {
  let kind: TransactionKindFilter = 'all';
  if (search.kind === 'income' || search.kind === 'expense') kind = search.kind;

  let sort: TransactionSort = 'newest';
  if (search.sort === 'oldest' || search.sort === 'amount') sort = search.sort;

  const query = emptyTransactionQuery();
  query.accountId = search.account || undefined;
  query.unassigned = search.track === 'open';
  query.q = (search.q ?? '').slice(0, 80);
  query.kind = kind;
  query.groupId = search.group || undefined;
  query.itemId = search.item || undefined;
  query.sort = sort;
  return query;
}

export function readTransactionSearchParams(
  params: URLSearchParams,
): TransactionListQuery {
  return readTransactionListQuery({
    account: params.get('account') ?? undefined,
    track: params.get('track') ?? undefined,
    q: params.get('q') ?? undefined,
    kind: params.get('kind') ?? undefined,
    group: params.get('group') ?? undefined,
    item: params.get('item') ?? undefined,
    sort: params.get('sort') ?? undefined,
  });
}

export function transactionsHref(
  monthParam: string,
  query: TransactionListQuery,
) {
  const params = new URLSearchParams();
  if (monthParam) params.set('month', monthParam);
  if (query.accountId) params.set('account', query.accountId);
  if (query.unassigned) params.set('track', 'open');
  const text = query.q.trim();
  if (text) params.set('q', text);
  if (query.kind === 'income' || query.kind === 'expense') {
    params.set('kind', query.kind);
  }
  if (query.groupId) params.set('group', query.groupId);
  if (query.itemId) params.set('item', query.itemId);
  if (query.sort === 'oldest' || query.sort === 'amount') {
    params.set('sort', query.sort);
  }
  const qs = params.toString();
  if (!qs) return '/transactions';
  return `/transactions?${qs}`;
}

export function activitySummary(
  transactions: BudgetTransaction[],
): ActivitySummary {
  let received = 0;
  let spent = 0;
  let unassigned = 0;
  let unassignedSpent = 0;
  for (const txn of transactions) {
    const magnitude = Math.abs(txn.amount);
    if (txn.kind === 'income') received += magnitude;
    else spent += magnitude;
    if (!txn.lineItemId) {
      unassigned += 1;
      if (txn.kind === 'expense') unassignedSpent += magnitude;
    }
  }
  return {
    received: money(received),
    spent: money(spent),
    left: money(received - spent),
    count: transactions.length,
    unassigned,
    unassignedSpent: money(unassignedSpent),
  };
}

/** Account scope for the summary. Other filters only affect the list. */
export function accountScopedTransactions(
  transactions: BudgetTransaction[],
  accountId: string | undefined,
  accountsLinked: boolean,
) {
  if (!accountsLinked || !accountId) return transactions;
  return transactions.filter((txn) => txn.accountId === accountId);
}

export function hasListFilters(query: TransactionListQuery) {
  if (query.q.trim()) return true;
  if (query.unassigned) return true;
  if (query.kind !== 'all') return true;
  if (query.groupId || query.itemId) return true;
  if (query.accountId) return true;
  return false;
}

export function visibleTransactions(
  transactions: BudgetTransaction[],
  groups: BudgetGroup[],
  query: TransactionListQuery,
  accountsLinked: boolean,
) {
  const scoped = accountScopedTransactions(
    transactions,
    query.accountId,
    accountsLinked,
  );
  const filtered = scoped.filter((txn) =>
    transactionMatches(txn, groups, query),
  );
  return filtered.sort((a, b) => compareTransactions(a, b, query.sort));
}

export function sectionTransactions(
  rows: BudgetTransaction[],
  sort: TransactionSort,
  monthParam: string,
): TransactionSection[] {
  if (sort === 'amount') {
    return [{ key: 'amount', label: null, rows }];
  }
  const sections: TransactionSection[] = [];
  for (const row of rows) {
    const key = calendarDay(row.date) ?? 'none';
    const last = sections[sections.length - 1];
    if (last && last.key === key) {
      last.rows.push(row);
      continue;
    }
    let label = 'No date';
    if (key !== 'none') label = transactionDateLabel(key, monthParam);
    sections.push({ key, label, rows: [row] });
  }
  return sections;
}

export function signedTransactionAmount(txn: BudgetTransaction) {
  const text = formatCurrency(Math.abs(txn.amount));
  if (txn.kind === 'income') return `+${text}`;
  return `−${text}`;
}

export function transactionMeta(txn: BudgetTransaction) {
  const parts: string[] = [];
  if (txn.lineItemName) {
    if (txn.groupName) parts.push(`${txn.groupName} › ${txn.lineItemName}`);
    else parts.push(txn.lineItemName);
  }
  if (txn.accountName) parts.push(txn.accountName);
  return parts.join(' · ');
}

export function categoryFilterLabel(
  groups: BudgetGroup[],
  query: TransactionListQuery,
) {
  if (query.itemId) {
    for (const group of groups) {
      const item = group.items.find((row) => row.id === query.itemId);
      if (!item) continue;
      return `${group.name} › ${item.name}`;
    }
  }
  if (query.groupId) {
    const group = groups.find((row) => row.id === query.groupId);
    if (group) return `All in ${group.name}`;
  }
  return null;
}

export function accountFilterLabel(
  accounts: BudgetAccount[],
  accountId: string | undefined,
) {
  if (!accountId) return null;
  const account = accounts.find((row) => row.id === accountId);
  if (account) return account.name;
  return 'Account';
}

export function categorySelectValue(
  groups: BudgetGroup[],
  query: TransactionListQuery,
) {
  if (query.itemId) {
    for (const group of groups) {
      const item = group.items.find((row) => row.id === query.itemId);
      if (item) return `item:${query.itemId}`;
    }
  }
  if (query.groupId && groups.some((group) => group.id === query.groupId)) {
    return `group:${query.groupId}`;
  }
  return '';
}

export function assignLineItem(
  txn: BudgetTransaction,
  lineItemId: string,
  groups: BudgetGroup[],
): BudgetTransaction | null {
  for (let index = 0; index < groups.length; index += 1) {
    const group = groups[index];
    const item = group.items.find((row) => row.id === lineItemId);
    if (!item) continue;
    return {
      ...txn,
      lineItemId: item.id,
      lineItemName: item.name,
      groupName: group.name,
      groupColor: resolveCategoryColor(group.colorKey, index),
    };
  }
  return null;
}

export function transactionDateLabel(iso: string, monthParam: string) {
  const day = calendarDay(iso);
  if (!day) return 'No date';
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'No date';
  const outside = dateFallsOutsideBudgetMonth(day, monthParam);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: outside ? 'numeric' : undefined,
  });
}

export function transactionShortDate(
  iso: string | null,
  monthParam: string,
) {
  const day = calendarDay(iso);
  if (!day) return 'No date';
  const date = new Date(`${day}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'No date';
  const outside = dateFallsOutsideBudgetMonth(day, monthParam);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: outside ? 'numeric' : undefined,
  });
}

export function hasDateOutsideMonth(
  rows: BudgetTransaction[],
  monthParam: string,
) {
  return rows.some((row) =>
    dateFallsOutsideBudgetMonth(row.date, monthParam),
  );
}

export function rowLabel(txn: BudgetTransaction) {
  return `${transactionTitle(txn.description)}, ${signedTransactionAmount(txn)}`;
}

function transactionMatches(
  txn: BudgetTransaction,
  groups: BudgetGroup[],
  query: TransactionListQuery,
) {
  if (query.unassigned && txn.lineItemId) return false;
  if (query.kind !== 'all' && txn.kind !== query.kind) return false;
  if (!matchesCategory(txn, groups, query)) return false;
  return matchesSearch(txn, query.q);
}

function matchesCategory(
  txn: BudgetTransaction,
  groups: BudgetGroup[],
  query: TransactionListQuery,
) {
  if (query.itemId && findItem(groups, query.itemId)) {
    return txn.lineItemId === query.itemId;
  }
  if (query.groupId) {
    const group = groups.find((row) => row.id === query.groupId);
    if (!group) return true;
    return group.items.some((item) => item.id === txn.lineItemId);
  }
  return true;
}

function findItem(groups: BudgetGroup[], itemId: string) {
  for (const group of groups) {
    const item = group.items.find((row) => row.id === itemId);
    if (item) return item;
  }
  return null;
}

function matchesSearch(txn: BudgetTransaction, raw: string) {
  const query = raw.trim().toLowerCase();
  if (!query) return true;
  if (txn.description.toLowerCase().includes(query)) return true;
  return amountMatches(txn.amount, query);
}

function amountMatches(amount: number, query: string) {
  const formatted = formatCurrency(amount).toLowerCase();
  if (formatted.includes(query)) return true;
  const numeric = query.replace(/[$,]/g, '');
  if (!numeric || !/^[\d.]+$/.test(numeric)) return false;
  if (amount.toFixed(2).includes(numeric)) return true;
  const asNumber = Number(numeric);
  if (Number.isFinite(asNumber) && Math.abs(amount - asNumber) < 0.001) {
    return true;
  }
  return false;
}

function compareTransactions(
  a: BudgetTransaction,
  b: BudgetTransaction,
  sort: TransactionSort,
) {
  if (sort === 'amount') {
    const byAmount = b.amount - a.amount;
    if (byAmount !== 0) return byAmount;
  }
  const byDate = compareDates(a, b, sort);
  if (byDate !== 0) return byDate;
  const createdA = a.createdAt ?? '';
  const createdB = b.createdAt ?? '';
  if (sort === 'oldest') return createdA.localeCompare(createdB);
  return createdB.localeCompare(createdA);
}

function compareDates(
  a: BudgetTransaction,
  b: BudgetTransaction,
  sort: TransactionSort,
) {
  const missing = sort === 'oldest' ? '9999-99-99' : '';
  const dateA = a.date ?? missing;
  const dateB = b.date ?? missing;
  if (sort === 'oldest') return dateA.localeCompare(dateB);
  return dateB.localeCompare(dateA);
}
