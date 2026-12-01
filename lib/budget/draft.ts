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
};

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
    transactions: budget.transactions.map((txn) =>
      txn.id === tempId ? { ...txn, id } : txn,
    ),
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
  colorKey: string,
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
  patch: { name?: string; planned?: number },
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
  };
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
