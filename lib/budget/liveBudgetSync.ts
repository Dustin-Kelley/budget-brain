import type { BudgetMonth } from '@/lib/budget/types';

/** Fingerprint of server-rendered budget props; when unchanged, keep client edits. */
export function serverBudgetKey(budget: BudgetMonth) {
  const groups = budget.groups
    .map(
      (group) =>
        `${group.id}:${group.name}:${group.colorKey}:${group.items
          .map(
            (item) =>
              `${item.id}:${item.name}:${item.planned}:${item.dueDay ?? ''}`,
          )
          .join(',')}`,
    )
    .join('|');
  const income = budget.income
    .map((row) => `${row.id}:${row.name}:${row.amount}`)
    .join('|');
  const transactions = budget.transactions
    .map(
      (txn) =>
        `${txn.id}:${txn.amount}:${txn.lineItemId}:${txn.description}:${txn.date}:${txn.kind}:${txn.accountId}`,
    )
    .join('|');
  return `${budget.monthParam}#${income}#${groups}#${transactions}#${budget.loadError ?? ''}`;
}