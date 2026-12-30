'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { transactionTitle } from '@/lib/budget/math';
import {
  accountScopedTransactions,
  activitySummary,
  emptyTransactionQuery,
  hasDateOutsideMonth,
  sectionTransactions,
  signedTransactionAmount,
  visibleTransactions,
  type TransactionListQuery,
} from '@/lib/budget/transactionList';
import {
  isTempId,
  transactionServerId,
  undoTransactionChange,
  upsertTransaction,
  withoutTransaction,
} from '@/lib/budget/draft';
import type { BudgetMonth, BudgetTransaction } from '@/lib/budget/types';
import { saveTransaction, removeTransaction } from '@/app/(app)/plan/actions';
import { useLiveBudget } from '@/app/(app)/plan/components/useLiveBudget';
import { AddTransactionFab } from '@/app/(app)/plan/components/AddTransactionFab';
import {
  TransactionFormDialog,
  draftForEdit,
  draftForNew,
  type TransactionEditor,
} from '@/app/(app)/plan/components/TransactionFormDialog';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TransactionFilters } from './TransactionFilters';
import { TransactionSections } from './TransactionRows';
import { TransactionSummary } from './TransactionSummary';
import { useTransactionQuery } from './useTransactionQuery';
import { AppPageHeader } from '@/components/shell/AppPageHeader';
import { useNavMode } from '@/components/shell/AppFrame';
import { Icon } from '@/components/shell/Icon';
import {
  EmptyStatePanel,
  emptyStateButtonClass,
} from '@/components/bb/EmptyStatePanel';
import { withMonth } from '@/lib/budget/month';

export function BudgetTransactionList({
  budget: serverBudget,
  initialQuery,
}: {
  budget: BudgetMonth;
  initialQuery: TransactionListQuery;
}) {
  const { mode } = useNavMode();
  const topBar = mode === 'top';
  const { budget, commit, canonicalId } = useLiveBudget(serverBudget);
  const { query, update, setSearch } = useTransactionQuery(
    initialQuery,
    budget.monthParam,
  );
  const [editor, setEditor] = useState<TransactionEditor | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BudgetTransaction | null>(
    null,
  );

  const scoped = useMemo(
    () =>
      accountScopedTransactions(
        budget.transactions,
        query.accountId,
        budget.accountsLinked,
      ),
    [budget.transactions, budget.accountsLinked, query.accountId],
  );
  const visible = useMemo(
    () =>
      visibleTransactions(
        budget.transactions,
        budget.groups,
        query,
        budget.accountsLinked,
      ),
    [budget.transactions, budget.groups, budget.accountsLinked, query],
  );
  const sections = useMemo(
    () => sectionTransactions(visible, query.sort, budget.monthParam),
    [visible, query.sort, budget.monthParam],
  );
  const summary = useMemo(() => activitySummary(scoped), [scoped]);
  const outside = hasDateOutsideMonth(visible, budget.monthParam);
  const accountName = budget.accounts.find(
    (account) => account.id === query.accountId,
  )?.name;

  async function commitTransaction(
    txn: BudgetTransaction,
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
          apply: (current, idOf) => withoutTransaction(current, idOf(txn.id)),
          undo: (current, idOf) =>
            undoTransactionChange(current, txn, prior, idOf(txn.id), false),
        },
      );
    }
    return commit(
      async ({ resolveId }) => {
        const resolved =
          !creating && isTempId(txn.id) ? await resolveId(txn.id) : txn.id;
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
          accountId: budget.accountsLinked ? txn.accountId : undefined,
          kind: txn.kind,
          monthParam: budget.monthParam,
        });
      },
      {
        success: creating ? 'Transaction added' : 'Transaction updated',
        tempId: creating ? txn.id : undefined,
        apply: (current, idOf) =>
          upsertTransaction(current, {
            ...txn,
            id: idOf(txn.id),
            createdAt: prior?.createdAt ?? new Date().toISOString(),
          }),
        undo: (current, idOf) =>
          undoTransactionChange(current, txn, prior, idOf(txn.id), creating),
      },
    );
  }

  const adding = editor !== null && !editor.draft.id;

  function onAddOpenChange(next: boolean) {
    if (next) {
      setEditor({
        token: Date.now(),
        draft: draftForNew(
          budget.monthParam,
          undefined,
          query.accountId,
        ),
      });
      return;
    }
    setEditor((current) => {
      if (current && !current.draft.id) return null;
      return current;
    });
  }

  function showUnassigned() {
    if (query.unassigned) {
      update({ unassigned: false });
      return;
    }
    update({
      unassigned: true,
      q: '',
      kind: 'all',
      groupId: undefined,
      itemId: undefined,
    });
  }

  function clearFilters() {
    const cleared = emptyTransactionQuery();
    update({
      ...cleared,
      accountId: undefined,
      groupId: undefined,
      itemId: undefined,
    });
  }

  let intro = `Everything filed in ${budget.monthLabel}.`;
  if (accountName) intro = `${intro} Showing ${accountName}.`;

  const filteredEmpty = scoped.length > 0 && visible.length === 0;
  let emptyTitle = 'No transactions yet';
  let emptyBody = 'Add one, or tell your agent what you spent.';
  if (accountName && scoped.length === 0) {
    emptyTitle = `Nothing from ${accountName} is filed in ${budget.monthLabel}.`;
    emptyBody = 'Use the add button to record income or spending.';
  }
  if (filteredEmpty) {
    emptyTitle = 'No transactions match.';
    emptyBody = 'Clear the search or filters to see the rest of this month.';
  }

  function openNewTransaction() {
    setEditor({
      token: Date.now(),
      draft: draftForNew(budget.monthParam),
    });
  }

  const deleteTitle = pendingDelete
    ? transactionTitle(pendingDelete.description)
    : 'this transaction';
  const deleteAmount = pendingDelete
    ? signedTransactionAmount(pendingDelete)
    : '';

  return (
    <>
      <AppPageHeader
        title='Transactions'
        trailing={
          <Button
            asChild
            variant='outline'
            size='sm'
            className='shrink-0'
          >
            <Link href='/transactions/import'>Import CSV</Link>
          </Button>
        }
      />
      {topBar ? null : (
        <p className='-mt-2 text-[14px] text-[var(--bb-sub)]'>{intro}</p>
      )}

      {budget.loadError ? (
        <p className='rounded-[14px] border border-[var(--bb-mg)] bg-[var(--bb-mg-tint)] px-4 py-3 text-[13.5px] text-[var(--bb-mg-text)]'>
          {budget.loadError}
        </p>
      ) : (
        <>
          <TransactionSummary
            summary={summary}
            monthLabel={budget.monthLabel}
            unassignedOn={query.unassigned}
            onUnassigned={showUnassigned}
            topBar={topBar}
          />

          {outside ? (
            <p className='text-[13.5px] text-[var(--bb-sub)]'>
              Some of these dates fall outside {budget.monthLabel}. They stay
              here because they were filed in this budget month.
            </p>
          ) : null}

          <TransactionFilters
            query={query}
            groups={budget.groups}
            accounts={budget.accounts}
            accountsLinked={budget.accountsLinked}
            shown={visible.length}
            total={scoped.length}
            onSearch={setSearch}
            onUpdate={update}
            onClear={clearFilters}
            topBar={topBar}
          />

          {visible.length === 0 ? (
            filteredEmpty || (accountName && scoped.length === 0) ? (
              <div
                className={
                  topBar
                    ? 'bb-top-card px-5 py-10 text-center'
                    : 'bb-card px-4 py-10 text-center sm:px-6'
                }
              >
                <p className='text-[15px] font-semibold'>{emptyTitle}</p>
                <p className='mt-1 text-[13.5px] text-[var(--bb-sub)]'>
                  {emptyBody}
                </p>
                {filteredEmpty ? (
                  <button
                    type='button'
                    className='bb-ghost mt-4'
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
            ) : (
              <EmptyStatePanel
                testId='empty-state-transactions'
                topBar={topBar}
                title={emptyTitle}
                body={emptyBody}
                icon={
                  <Icon
                    name='arrows-left-right'
                    size={36}
                    strokeWidth={1.9}
                  />
                }
                actions={
                  <>
                    <button
                      type='button'
                      className={emptyStateButtonClass(true)}
                      onClick={openNewTransaction}
                    >
                      Add transaction
                    </button>
                    <Link
                      href={withMonth('/transactions/import', budget.monthParam)}
                      className={emptyStateButtonClass(false)}
                    >
                      Import CSV
                    </Link>
                  </>
                }
              />
            )
          ) : topBar ? (
            <TransactionSections
              sections={sections}
              showDates={query.sort === 'amount'}
              monthParam={budget.monthParam}
              groups={budget.groups}
              topBar
              onEdit={(txn) =>
                setEditor({
                  token: Date.now(),
                  draft: draftForEdit(txn, budget.monthParam),
                })
              }
              onDelete={setPendingDelete}
              onAssign={(txn) => commitTransaction(txn, 'upsert')}
            />
          ) : (
            <div className='bb-card px-4 py-2 sm:px-6 sm:py-3'>
              <TransactionSections
                sections={sections}
                showDates={query.sort === 'amount'}
                monthParam={budget.monthParam}
                groups={budget.groups}
                onEdit={(txn) =>
                  setEditor({
                    token: Date.now(),
                    draft: draftForEdit(txn, budget.monthParam),
                  })
                }
                onDelete={setPendingDelete}
                onAssign={(txn) => commitTransaction(txn, 'upsert')}
              />
            </div>
          )}

          <AddTransactionFab
            open={adding}
            editor={adding ? editor : null}
            onOpenChange={onAddOpenChange}
            onClose={() => setEditor(null)}
            groups={budget.groups}
            accounts={budget.accounts}
            accountsLinked={budget.accountsLinked}
            monthParam={budget.monthParam}
            onCommitTransaction={commitTransaction}
          />
        </>
      )}

      <TransactionFormDialog
        editor={editor?.draft.id ? editor : null}
        groups={budget.groups}
        accounts={budget.accounts}
        accountsLinked={budget.accountsLinked}
        monthParam={budget.monthParam}
        onClose={() => setEditor(null)}
        onCommitTransaction={commitTransaction}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title='Delete this transaction?'
        description={`Remove ${deleteTitle} (${deleteAmount}) from ${budget.monthLabel}.`}
        confirmLabel='Delete'
        pendingLabel='Deleting'
        onConfirm={async () => {
          if (!pendingDelete) return false;
          return commitTransaction(pendingDelete, 'delete');
        }}
      />
    </>
  );
}
