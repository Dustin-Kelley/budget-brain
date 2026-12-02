'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  isTempId,
  replaceClientId,
  type SaveResult,
} from '@/lib/budget/draft';
import type { BudgetMonth } from '@/lib/budget/types';

export type CommitContext = {
  /** Wait until a just-added row has a real id. Null when that add failed. */
  resolveId: (id: string) => Promise<string | null>;
  canonicalId: (id: string) => string;
};

export type CommitOptions = {
  success?: string;
  apply?: (
    current: BudgetMonth,
    canonicalId: (id: string) => string,
  ) => BudgetMonth;
  /** Put just this edit back. Later edits on the screen stay. */
  undo?: (
    current: BudgetMonth,
    canonicalId: (id: string) => string,
  ) => BudgetMonth;
  tempId?: string;
  /** Copy-forward replaces the whole month, so the screen waits for the server. */
  refresh?: boolean;
};

export type Commit = (
  action: (ctx: CommitContext) => Promise<SaveResult>,
  options?: CommitOptions,
) => Promise<boolean>;

function serverKey(budget: BudgetMonth) {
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

export function useLiveBudget(server: BudgetMonth) {
  const router = useRouter();
  const [budget, setBudget] = useState(server);
  const budgetRef = useRef(budget);
  const realIds = useRef(new Map<string, string>());
  const idWaits = useRef(new Map<string, Promise<string | null>>());
  const key = serverKey(server);
  const [seen, setSeen] = useState(key);

  if (seen !== key) {
    setSeen(key);
    setBudget(server);
    budgetRef.current = server;
  }

  const live = seen === key ? budget : server;

  const canonicalId = useCallback((id: string) => {
    return realIds.current.get(id) ?? id;
  }, []);

  const resolveId = useCallback(async (id: string) => {
    if (!isTempId(id)) return id;
    const known = realIds.current.get(id);
    if (known) return known;
    const wait = idWaits.current.get(id);
    if (!wait) return null;
    return wait;
  }, []);

  const commit = useCallback<Commit>(
    async (action, options) => {
      const tempId = options?.tempId;
      const settle: { current: ((id: string | null) => void) | null } = {
        current: null,
      };
      if (tempId && !idWaits.current.has(tempId)) {
        const wait = new Promise<string | null>((resolve) => {
          settle.current = resolve;
        });
        idWaits.current.set(tempId, wait);
      }

      if (options?.apply) {
        const optimistic = options.apply(budgetRef.current, canonicalId);
        budgetRef.current = optimistic;
        setBudget(optimistic);
      }

      const result = await action({ resolveId, canonicalId });

      if (result.skipped) {
        if (options?.undo) {
          const undone = options.undo(budgetRef.current, canonicalId);
          budgetRef.current = undone;
          setBudget(undone);
        }
        settle.current?.(null);
        if (tempId) idWaits.current.delete(tempId);
        return true;
      }

      if (result.error) {
        if (options?.undo) {
          const undone = options.undo(budgetRef.current, canonicalId);
          budgetRef.current = undone;
          setBudget(undone);
        }
        settle.current?.(null);
        if (tempId) idWaits.current.delete(tempId);
        toast.error(result.error);
        return false;
      }

      if (tempId && result.id) {
        realIds.current.set(tempId, result.id);
        const swapped = replaceClientId(budgetRef.current, tempId, result.id);
        budgetRef.current = swapped;
        setBudget(swapped);
        settle.current?.(result.id);
        idWaits.current.delete(tempId);
      } else {
        settle.current?.(null);
        if (tempId) idWaits.current.delete(tempId);
      }

      if (options?.success) toast.success(options.success);
      if (options?.refresh) router.refresh();
      return true;
    },
    [canonicalId, resolveId, router],
  );

  return { budget: live, commit, canonicalId };
}
