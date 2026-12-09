import { money } from '@/lib/budget/math';
import {
  nextCategoryColorKey,
  resolveCategoryColor,
} from '@/lib/category-colors';
import type {
  BudgetGroup,
  BudgetIncome,
  BudgetItem,
  BudgetMonth,
  BudgetTransaction,
  TransactionDraft,
} from '@/lib/budget/types';

export type SaveResult = {
  error: string | null;
  id?: string | null;
  /** The row went away before this save, so there is nothing to store or announce. */
  skipped?: boolean;
};

export function claimSubmit(gate: { current: boolean }) {
  if (gate.current) return false;
  gate.current = true;
  return true;
}

export function releaseSubmit(gate: { current: boolean }) {
  gate.current = false;
}

export function transactionVisible(
  txn: BudgetTransaction,
  filter: { accountId?: string; track?: string },
) {
  if (filter.accountId && txn.accountId !== filter.accountId) return false;
  if (filter.track === 'open' && txn.lineItemId) return false;
  return true;
}

export function withVisibleTransactions(
  budget: BudgetMonth,
  filter: { accountId?: string; track?: string },
) {
  return {
    ...budget,
    transactions: budget.transactions.filter((txn) =>
      transactionVisible(txn, filter),
    ),
  };
}

export function createTempId() {
  return `tmp_${crypto.randomUUID()}`;
}

export function isTempId(id: string) {
  return id.startsWith('tmp_');
}

/** Keep the edit when the save works. Put the previous screen back when it does not. */
export function finishEdit(
  previous: BudgetMonth,
  optimistic: BudgetMonth,
  result: SaveResult,
  tempId?: string,
) {
  if (result.error) return previous;
  if (tempId && result.id) return replaceClientId(optimistic, tempId, result.id);
  return optimistic;
}

export function replaceClientId(
  budget: BudgetMonth,
  tempId: string,
  id: string,
) {
  return {
    ...budget,
    income: budget.income.map((row) =>
      row.id === tempId ? { ...row, id } : row,
    ),
    groups: budget.groups.map((group) => ({
      ...group,
      id: group.id === tempId ? id : group.id,
      items: group.items.map((item) =>
        item.id === tempId ? { ...item, id } : item,
      ),
    })),
    transactions: budget.transactions.map((txn) => ({
      ...txn,
      id: txn.id === tempId ? id : txn.id,
      lineItemId: txn.lineItemId === tempId ? id : txn.lineItemId,
    })),
  };
}

export function withIncome(budget: BudgetMonth, row: BudgetIncome) {
  return { ...budget, income: [...budget.income, row] };
}

export function withIncomePatch(
  budget: BudgetMonth,
  id: string,
  patch: { name?: string; amount?: number },
) {
  return {
    ...budget,
    income: budget.income.map((row) =>
      row.id === id ? { ...row, ...patch } : row,
    ),
  };
}

export function withoutIncome(budget: BudgetMonth, id: string) {
  return {
    ...budget,
    income: budget.income.filter((row) => row.id !== id),
  };
}

export function moveGroupAt(
  groups: BudgetGroup[],
  index: number,
  direction: -1 | 1,
) {
  const target = index + direction;
  if (target < 0 || target >= groups.length) return null;
  const moved = groups[index];
  const neighbor = groups[target];
  if (!moved || !neighbor) return null;
  const next = groups.slice();
  next[index] = neighbor;
  next[target] = moved;
  return { groups: next, movedId: moved.id, neighborId: neighbor.id };
}

export function withGroup(budget: BudgetMonth, name: string, id: string) {
  const colorKey = nextCategoryColorKey(
    budget.groups.map((group) => ({ color: group.colorKey })),
  );
  const group: BudgetGroup = { id, name, colorKey, items: [] };
  return { ...budget, groups: [...budget.groups, group] };
}

export function withGroupName(budget: BudgetMonth, id: string, name: string) {
  return {
    ...budget,
    groups: budget.groups.map((group) =>
      group.id === id ? { ...group, name } : group,
    ),
    transactions: budget.transactions.map((txn) =>
      txn.groupName && groupItemIds(budget, id).has(txn.lineItemId ?? '')
        ? { ...txn, groupName: name }
        : txn,
    ),
  };
}

export function withGroupColor(
  budget: BudgetMonth,
  id: string,
  colorKey: string | null,
) {
  const index = budget.groups.findIndex((group) => group.id === id);
  const color = resolveCategoryColor(colorKey, index < 0 ? 0 : index);
  const itemIds = groupItemIds(budget, id);
  return {
    ...budget,
    groups: budget.groups.map((group) =>
      group.id === id ? { ...group, colorKey } : group,
    ),
    transactions: budget.transactions.map((txn) =>
      txn.lineItemId && itemIds.has(txn.lineItemId)
        ? { ...txn, groupColor: color }
        : txn,
    ),
  };
}

export function withoutGroup(budget: BudgetMonth, id: string) {
  const itemIds = groupItemIds(budget, id);
  return {
    ...budget,
    groups: budget.groups.filter((group) => group.id !== id),
    transactions: budget.transactions.map((txn) =>
      txn.lineItemId && itemIds.has(txn.lineItemId)
        ? clearAssignment(txn)
        : txn,
    ),
  };
}

export function withItem(
  budget: BudgetMonth,
  categoryId: string,
  item: BudgetItem,
) {
  return {
    ...budget,
    groups: budget.groups.map((group) =>
      group.id === categoryId
        ? { ...group, items: [...group.items, item] }
        : group,
    ),
  };
}

export function withItemPatch(
  budget: BudgetMonth,
  id: string,
  patch: {
    name?: string;
    planned?: number;
    dueDay?: number | null;
    debtId?: string | null;
  },
) {
  return {
    ...budget,
    groups: budget.groups.map((group) => ({
      ...group,
      items: group.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    })),
    transactions:
      patch.name === undefined
        ? budget.transactions
        : budget.transactions.map((txn) =>
            txn.lineItemId === id
              ? { ...txn, lineItemName: patch.name ?? txn.lineItemName }
              : txn,
          ),
  };
}

export function withoutItem(budget: BudgetMonth, id: string) {
  return {
    ...budget,
    groups: budget.groups.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.id !== id),
    })),
    transactions: budget.transactions.map((txn) =>
      txn.lineItemId === id ? clearAssignment(txn) : txn,
    ),
  };
}

export function transactionFromDraft(
  budget: Pick<BudgetMonth, 'groups' | 'accounts'>,
  draft: TransactionDraft,
  id: string,
): BudgetTransaction {
  const amount = money(String(draft.amount).replace(/[$,\s]/g, ''));
  const lineItemId = draft.lineItemId || null;
  let lineItemName: string | null = null;
  let groupName: string | null = null;
  let groupColor: string | null = null;

  if (lineItemId) {
    for (let index = 0; index < budget.groups.length; index += 1) {
      const group = budget.groups[index];
      const item = group.items.find((row) => row.id === lineItemId);
      if (!item) continue;
      lineItemName = item.name;
      groupName = group.name;
      groupColor = resolveCategoryColor(group.colorKey, index);
      break;
    }
  }

  const accountId = draft.accountId || null;
  const account = accountId
    ? budget.accounts.find((row) => row.id === accountId)
    : null;

  return {
    id,
    amount,
    date: draft.date || null,
    description: draft.description.trim(),
    lineItemId,
    lineItemName,
    groupName,
    groupColor,
    accountId,
    accountName: account ? account.name : null,
    kind: draft.kind,
    createdBy: null,
    submitter: null,
  };
}

export function sameTransactionEdit(
  now: BudgetTransaction,
  written: BudgetTransaction,
) {
  return (
    now.amount === written.amount &&
    now.description === written.description &&
    now.date === written.date &&
    now.lineItemId === written.lineItemId &&
    now.accountId === written.accountId &&
    now.kind === written.kind
  );
}

export function upsertTransaction(budget: BudgetMonth, txn: BudgetTransaction) {
  const rest = budget.transactions.filter((row) => row.id !== txn.id);
  const transactions = [txn, ...rest].sort((a, b) =>
    (b.date ?? '').localeCompare(a.date ?? ''),
  );
  return { ...budget, transactions };
}

export function withoutTransaction(budget: BudgetMonth, id: string) {
  return {
    ...budget,
    transactions: budget.transactions.filter((row) => row.id !== id),
  };
}

/** A create that never received a real id must disappear, not come back through a later undo. */
export function withoutUnsavedTransaction(
  current: BudgetMonth,
  tempId: string,
  canonical: string,
) {
  let next = withoutTransaction(current, tempId);
  if (canonical !== tempId) next = withoutTransaction(next, canonical);
  return next;
}

/** undefined inserts a new row. null means do not call the server. A string updates or deletes that id. */
export function transactionServerId(
  mode: 'create' | 'upsert' | 'delete',
  txnId: string,
  resolved: string | null,
) {
  if (mode === 'create') return undefined;
  if (isTempId(txnId)) return resolved;
  return txnId;
}

export function undoTransactionChange(
  current: BudgetMonth,
  txn: BudgetTransaction,
  prior: BudgetTransaction | null,
  canonical: string,
  creating: boolean,
) {
  if (creating || isTempId(canonical)) {
    return withoutUnsavedTransaction(current, txn.id, canonical);
  }
  if (!prior) return withoutTransaction(current, canonical);
  const now = current.transactions.find((row) => row.id === canonical);
  if (now && !sameTransactionEdit(now, txn)) return current;
  return upsertTransaction(current, { ...prior, id: canonical });
}

export function revertIncomePatch(
  current: BudgetMonth,
  id: string,
  written: { name?: string; amount?: number },
  prior: { name?: string; amount?: number },
) {
  const row = current.income.find((item) => item.id === id);
  if (!row) return current;
  const patch: { name?: string; amount?: number } = {};
  if (written.name !== undefined && row.name === written.name) {
    patch.name = prior.name;
  }
  if (written.amount !== undefined && row.amount === written.amount) {
    patch.amount = prior.amount;
  }
  if (patch.name === undefined && patch.amount === undefined) return current;
  return withIncomePatch(current, id, patch);
}

export function revertItemPatch(
  current: BudgetMonth,
  id: string,
  written: {
    name?: string;
    planned?: number;
    dueDay?: number | null;
    debtId?: string | null;
  },
  prior: {
    name?: string;
    planned?: number;
    dueDay?: number | null;
    debtId?: string | null;
  },
) {
  let row: {
    name: string;
    planned: number;
    dueDay: number | null;
    debtId: string | null;
  } | null =
    null;
  for (const group of current.groups) {
    const item = group.items.find((entry) => entry.id === id);
    if (item) {
      row = item;
      break;
    }
  }
  if (!row) return current;
  const patch: {
    name?: string;
    planned?: number;
    dueDay?: number | null;
    debtId?: string | null;
  } =
    {};
  if (written.name !== undefined && row.name === written.name) {
    patch.name = prior.name;
  }
  if (written.planned !== undefined && row.planned === written.planned) {
    patch.planned = prior.planned;
  }
  if (written.dueDay !== undefined && row.dueDay === written.dueDay) {
    patch.dueDay = prior.dueDay;
  }
  if (written.debtId !== undefined && row.debtId === written.debtId) {
    patch.debtId = prior.debtId;
  }
  if (
    patch.name === undefined &&
    patch.planned === undefined &&
    patch.dueDay === undefined &&
    patch.debtId === undefined
  ) {
    return current;
  }
  return withItemPatch(current, id, patch);
}

export function revertGroupName(
  current: BudgetMonth,
  id: string,
  written: string,
  prior: string,
) {
  const group = current.groups.find((entry) => entry.id === id);
  if (!group || group.name !== written) return current;
  return withGroupName(current, id, prior);
}

export function revertGroupColor(
  current: BudgetMonth,
  id: string,
  written: string,
  prior: string | null,
) {
  const group = current.groups.find((entry) => entry.id === id);
  if (!group || group.colorKey !== written) return current;
  return withGroupColor(current, id, prior);
}

function groupItemIds(budget: BudgetMonth, groupId: string) {
  const group = budget.groups.find((row) => row.id === groupId);
  return new Set((group?.items ?? []).map((item) => item.id));
}

function clearAssignment(txn: BudgetTransaction): BudgetTransaction {
  return {
    ...txn,
    lineItemId: null,
    lineItemName: null,
    groupName: null,
    groupColor: null,
  };
}
