'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  finishEdit,
  type SaveResult,
} from '@/lib/budget/draft';
import type { BudgetMonth } from '@/lib/budget/types';

export type CommitOptions = {
  success?: string;
  apply?: (current: BudgetMonth) => BudgetMonth;
  tempId?: string;
  /** Copy-forward replaces the whole month, so the screen waits for the server. */
  refresh?: boolean;
};

export type Commit = (
  action: () => Promise<SaveResult>,
  options?: CommitOptions,
) => Promise<boolean>;

function serverKey(budget: BudgetMonth) {
  const groups = budget.groups
    .map(
      (group) =>
        `${group.id}:${group.name}:${group.colorKey}:${group.items
          .map((item) => `${item.id}:${item.name}:${item.planned}`)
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

export function useLiveBudget(server: BudgetMonth) {
  const router = useRouter();
  const [budget, setBudget] = useState(server);
  const budgetRef = useRef(budget);
  const key = serverKey(server);
  const [seen, setSeen] = useState(key);

  if (seen !== key) {
    setSeen(key);
    setBudget(server);
    budgetRef.current = server;
  }

  const live = seen === key ? budget : server;

  const commit = useCallback<Commit>(
    async (action, options) => {
      const previous = budgetRef.current;
      let optimistic = previous;
      if (options?.apply) {
        optimistic = options.apply(previous);
        budgetRef.current = optimistic;
        setBudget(optimistic);
      }

      const result = await action();
      const next = finishEdit(
        previous,
        budgetRef.current,
        result,
        options?.tempId,
      );
      const unchanged = budgetRef.current === optimistic;
      if (result.error || (options?.tempId && result.id)) {
        if (result.error && unchanged) {
          budgetRef.current = previous;
          setBudget(previous);
        } else if (!result.error) {
          budgetRef.current = next;
          setBudget(next);
        }
      }

      if (result.error) {
        toast.error(result.error);
        return false;
      }
      if (options?.success) toast.success(options.success);
      if (options?.refresh) router.refresh();
      return true;
    },
    [router],
  );

  return { budget: live, commit };
}
