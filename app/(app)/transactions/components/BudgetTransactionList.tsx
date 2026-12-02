'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatCurrency } from '@/lib/ledger/constants';
import { transactionTitle } from '@/lib/budget/math';
import { withMonth } from '@/lib/budget/month';
import type {
  BudgetAccount,
  BudgetGroup,
  BudgetTransaction,
} from '@/lib/budget/types';
import { saveTransaction, removeTransaction } from '@/app/(app)/plan/actions';
import { useLiveBudget } from '@/app/(app)/plan/components/useLiveBudget';
import {
  isTempId,
  transactionServerId,
  undoTransactionChange,
  upsertTransaction,
  withVisibleTransactions,
  withoutTransaction,
} from '@/lib/budget/draft';
import type { BudgetMonth } from '@/lib/budget/types';
import { AddTransactionFab } from '@/app/(app)/plan/components/AddTransactionFab';
import { CategoryDot } from '@/components/bb/CategoryColorPicker';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TransactionFormDialog,
  draftForEdit,
  draftForNew,
  type TransactionEditor,
} from '@/app/(app)/plan/components/TransactionFormDialog';

export function BudgetTransactionList({
  rows,
  groups,
  accounts,
  accountsLinked,
  monthParam,
  track,
  accountId,
}: {
  rows: BudgetTransaction[];
  groups: BudgetGroup[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  monthParam: string;
  track?: string;
  accountId?: string;
}) {
  const [editor, setEditor] = useState<TransactionEditor | null>(null);
  const [openOnly, setOpenOnly] = useState(track === 'open');
  const shell: BudgetMonth = {
    monthParam,
    monthLabel: '',
    previousMonthParam: '',
    previousMonthLabel: '',
    canCopyPrevious: false,
    income: [],
    groups,
    transactions: rows,
    accounts,
    accountsLinked,
    loadError: null,
  };
  const { budget, commit, canonicalId } = useLiveBudget(shell);

  // Only the account scopes what gets stored. The Unassigned tab is a view
  // over the same rows, so switching tabs never drops a transaction.
  const listFilter = { accountId };

  function showTransaction(current: BudgetMonth) {
    return withVisibleTransactions(current, listFilter);
  }

  async function commitTransaction(
    txn: BudgetMonth['transactions'][number],
    mode: 'create' | 'upsert' | 'delete',
  ) {
    const prior =
      budget.transactions.find(
        (row) => row.id === txn.id || row.id === canonicalId(txn.id),
      ) ?? null;
    const creating = mode === 'create';
    if (mode === 'delete') {
      return commit(
        async ({ resolveId }) => {
          const resolved = isTempId(txn.id) ? await resolveId(txn.id) : txn.id;
          const serverId = transactionServerId('delete', txn.id, resolved);
          if (!serverId) return { error: null, skipped: true };
          return removeTransaction(serverId);
        },
        {
          success: 'Transaction removed',
          apply: (current, idOf) =>
            withoutTransaction(current, idOf(txn.id)),
          undo: (current, idOf) =>
            showTransaction(
              undoTransactionChange(current, txn, prior, idOf(txn.id), false),
            ),
        },
      );
    }
    return commit(
      async ({ resolveId }) => {
        const resolved = !creating && isTempId(txn.id)
          ? await resolveId(txn.id)
          : txn.id;
        const serverId = transactionServerId(
          creating ? 'create' : 'upsert',
          txn.id,
          resolved,
        );
        if (serverId === null) return { error: null, skipped: true };
        let lineItemId = txn.lineItemId;
        if (lineItemId && isTempId(lineItemId)) {
          lineItemId = await resolveId(lineItemId);
          if (!lineItemId) return { error: null, skipped: true };
        }
        return saveTransaction({
          id: serverId,
          amount: txn.amount,
          description: txn.description,
          date: txn.date ?? '',
          lineItemId,
          accountId: accountsLinked ? txn.accountId : undefined,
          kind: txn.kind,
          monthParam,
        });
      },
      {
        success: creating ? 'Transaction added' : 'Transaction updated',
        tempId: creating ? txn.id : undefined,
        apply: (current, idOf) =>
          showTransaction(
            upsertTransaction(current, { ...txn, id: idOf(txn.id) }),
          ),
        undo: (current, idOf) =>
          showTransaction(
            undoTransactionChange(current, txn, prior, idOf(txn.id), creating),
          ),
      },
    );
  }

  const openCount = budget.transactions.filter((txn) => !txn.lineItemId).length;
  const account = accounts.find((row) => row.id === accountId);

  const allHref = withMonth(keepAccount('/transactions', accountId), monthParam);
  const openHref = withMonth(
    keepAccount('/transactions?track=open', accountId),
    monthParam,
  );
  const clearAccountHref = withMonth('/transactions', monthParam);

  const visible = openOnly
    ? budget.transactions.filter((txn) => !txn.lineItemId)
    : budget.transactions;
  const grouped = groupByDate(visible);
  const adding = editor !== null && !editor.draft.id;

  function onAddOpenChange(next: boolean) {
    if (next) {
      setEditor({
        token: Date.now(),
        draft: draftForNew(monthParam, undefined, accountId),
      });
      return;
    }
    setEditor((current) => {
      if (current && !current.draft.id) return null;
      return current;
    });
  }

  return (
    <>
      <div>
        <h1 className='bb-title'>Transactions</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          Spending and income recorded on this month&apos;s budget.
          {account
            ? ` Showing ${account.name}.`
            : ''}
          {openCount > 0 ? ` ${openCount} still unassigned.` : ''}
        </p>
      </div>

      <div className='flex flex-wrap items-center gap-2'>
        {accountId ? (
          <Link
            href={clearAccountHref}
            className='bb-chip'
          >
            All accounts
          </Link>
        ) : null}
        <Tabs
          value={openOnly ? 'open' : 'all'}
          onValueChange={(value) => {
            const next = value === 'open';
            setOpenOnly(next);
            // Update the address without a server round trip, so the list stays put.
            window.history.replaceState(
              window.history.state,
              '',
              next ? openHref : allHref,
            );
          }}
        >
          <TabsList aria-label='Transaction filter'>
            <TabsTrigger value='all'>All</TabsTrigger>
            <TabsTrigger value='open'>
              Unassigned{openCount > 0 ? ` · ${openCount}` : ''}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className='bb-card px-4 pt-2 pb-4 sm:px-6'>
        {visible.length === 0 ? (
          <p className='py-10 text-center text-[13.5px] text-[var(--bb-sub)]'>
            {openOnly
              ? 'No unassigned transactions this month.'
              : 'No transactions this month yet. Add one and assign it to a budget item.'}
          </p>
        ) : (
          grouped.map((day) => (
            <div key={day.date}>
              <div className='pt-4 pb-1 text-[12.5px] font-semibold tracking-[0.04em] text-[var(--bb-dim)] uppercase'>
                {day.label}
              </div>
              {day.rows.map((txn) => (
                <button
                  key={txn.id}
                  type='button'
                  className='bb-row w-full cursor-pointer text-left'
                  onClick={() =>
                    setEditor({
                      token: Date.now(),
                      draft: draftForEdit(txn, monthParam),
                    })
                  }
                >
                  <span className='min-w-0 flex-1'>
                    <span className='block truncate font-semibold'>
                      {transactionTitle(txn.description)}
                    </span>
                    <span className='flex min-w-0 items-center gap-1.5 text-[12.5px] text-[var(--bb-dim)]'>
                      {txn.groupColor ? (
                        <CategoryDot
                          color={txn.groupColor}
                          className='size-2'
                        />
                      ) : null}
                      <span className='truncate'>{transactionDetail(txn)}</span>
                    </span>
                  </span>
                  <span
                    className='bb-amount shrink-0 text-right font-semibold tabular-nums'
                    data-income={txn.kind === 'income'}
                  >
                    {formatCurrency(txn.amount)}
                  </span>
                </button>
              ))}
            </div>
          ))
        )}
      </div>

      <AddTransactionFab
        open={adding}
        editor={adding ? editor : null}
        onOpenChange={onAddOpenChange}
        onClose={() => setEditor(null)}
        groups={groups}
        accounts={accounts}
        accountsLinked={accountsLinked}
        monthParam={monthParam}
        onCommitTransaction={commitTransaction}
      />

      <TransactionFormDialog
        editor={editor?.draft.id ? editor : null}
        groups={groups}
        accounts={accounts}
        accountsLinked={accountsLinked}
        monthParam={monthParam}
        onClose={() => setEditor(null)}
        onCommitTransaction={commitTransaction}
      />
    </>
  );
}

function keepAccount(path: string, accountId: string | undefined) {
  if (!accountId) return path;
  const [pathname, query] = path.split('?');
  const params = new URLSearchParams(query ?? '');
  params.set('account', accountId);
  return `${pathname}?${params.toString()}`;
}

function transactionDetail(txn: BudgetTransaction) {
  let detail = 'Unassigned';
  if (txn.lineItemName) {
    detail = txn.lineItemName;
    if (txn.groupName) detail = `${txn.groupName} · ${detail}`;
  }
  if (txn.accountName) detail = `${detail} · ${txn.accountName}`;
  if (txn.kind === 'income') detail = `${detail} · Income`;
  return detail;
}

function groupByDate(rows: BudgetTransaction[]) {
  const groups: { date: string; label: string; rows: BudgetTransaction[] }[] =
    [];
  for (const row of rows) {
    const key = row.date ?? 'unknown';
    const last = groups[groups.length - 1];
    if (last && last.date === key) {
      last.rows.push(row);
      continue;
    }
    groups.push({
      date: key,
      label: key === 'unknown' ? 'No date' : longDate(key),
      rows: [row],
    });
  }
  return groups;
}

function longDate(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}
