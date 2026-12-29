'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { saveTransaction } from '@/app/(app)/plan/actions';
import {
  beginLocalHouseholdMutation,
  endLocalHouseholdMutation,
} from '@/lib/householdSync/client';
import type { BudgetAccount, BudgetGroup, BudgetTransaction } from '@/lib/budget/types';
import { loadBudgetForTransaction } from '@/app/(app)/actions/loadBudgetForTransaction';
import { AddTransactionFab } from '@/app/(app)/plan/components/AddTransactionFab';
import {
  draftForNew,
  type LiveTransactionCommit,
  type TransactionEditor,
} from '@/app/(app)/plan/components/TransactionFormDialog';
/** Routes where the shell FAB appears; plan and transactions own their FAB. */
const SHELL_FAB_ROUTES = new Set(['/', '/debts']);

export function ShellAddTransactionFab() {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const month = params.get('month') ?? undefined;
  const [adding, setAdding] = useState(false);
  const [editor, setEditor] = useState<TransactionEditor | null>(null);
  const [budget, setBudget] = useState<{
    groups: BudgetGroup[];
    accounts: BudgetAccount[];
    accountsLinked: boolean;
    monthParam: string;
  } | null>(null);
  const loadPromiseRef = useRef<ReturnType<typeof loadBudgetForTransaction> | null>(
    null,
  );
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    setBudget(null);
    loadPromiseRef.current = null;
  }, [month, pathname]);

  const showFab = SHELL_FAB_ROUTES.has(pathname);

  const ensureBudget = useCallback(async () => {
    if (budget) return budget;
    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }
    const promise = loadBudgetForTransaction(month).then((data) => {
      setBudget(data);
      return data;
    });
    loadPromiseRef.current = promise;
    try {
      return await promise;
    } finally {
      if (loadPromiseRef.current === promise) {
        loadPromiseRef.current = null;
      }
    }
  }, [budget, month]);

  const commitTransaction: LiveTransactionCommit = useCallback(
    async (txn: BudgetTransaction, mode) => {
      if (mode === 'delete') {
        toast.error('Delete from the transaction list.');
        return false;
      }
      const monthQuery = params.get('month') ?? undefined;
      let monthBudget = budget;
      if (
        !monthBudget ||
        (monthQuery && monthBudget.monthParam !== monthQuery)
      ) {
        monthBudget = await loadBudgetForTransaction(monthQuery);
        if (monthBudget) setBudget(monthBudget);
      }
      if (!monthBudget) return false;
      beginLocalHouseholdMutation();
      try {
        const result = await saveTransaction({
          id: mode === 'create' ? undefined : txn.id,
          amount: txn.amount,
          description: txn.description,
          date: txn.date ?? '',
          lineItemId: txn.lineItemId ?? null,
          accountId: monthBudget.accountsLinked ? txn.accountId : undefined,
          kind: txn.kind,
          monthParam: monthBudget.monthParam,
        });
        if ('error' in result && result.error) {
          toast.error(result.error);
          return false;
        }
        router.refresh();
        return true;
      } finally {
        endLocalHouseholdMutation();
      }
    },
    [budget, params, router],
  );

  const onAddOpenChange = useCallback(
    async (open: boolean) => {
      if (open) {
        setOpening(true);
        try {
          const data = await ensureBudget();
          if (!data) {
            toast.error('Could not load this month’s budget.');
            return;
          }
          setEditor({
            token: Date.now(),
            draft: draftForNew(data.monthParam),
          });
          setAdding(true);
        } finally {
          setOpening(false);
        }
        return;
      }
      setAdding(false);
      setEditor(null);
    },
    [ensureBudget],
  );

  if (!showFab) return null;

  if (!budget && !adding) {
    return (
      <button
        type='button'
        aria-label='Add transaction'
        className='bb-fab'
        disabled={opening}
        aria-busy={opening}
        onClick={() => void onAddOpenChange(true)}
      >
        <span className='bb-fab-plus' aria-hidden>
          +
        </span>
      </button>
    );
  }

  if (!budget) return null;

  return (
    <AddTransactionFab
      open={adding}
      editor={adding ? editor : null}
      onOpenChange={onAddOpenChange}
      onClose={() => setEditor(null)}
      onCommitTransaction={commitTransaction}
      groups={budget.groups}
      accounts={budget.accounts}
      accountsLinked={budget.accountsLinked}
      monthParam={budget.monthParam}
    />
  );
}