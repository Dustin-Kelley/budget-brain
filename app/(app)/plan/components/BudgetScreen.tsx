'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Icon } from '@/components/shell/Icon';
import { dueDayLabel, dueDayFromInput } from '@/lib/budget/dueDay';
import { formatCurrency } from '@/lib/ledger/constants';
import {
  budgetTotals,
  figureFor,
  groupFigures,
  isZeroBased,
  lineSpendProgress,
  money,
  spentByItemId,
} from '@/lib/budget/math';
import {
  categoryColorByKey,
  resolveCategoryColor,
  type CategoryColorKey,
} from '@/lib/category-colors';
import type {
  BudgetMonth,
  BudgetTransaction,
  BudgetView,
  TransactionDraft,
} from '@/lib/budget/types';
import {
  claimSubmit,
  moveGroupAt,
  createTempId,
  isTempId,
  releaseSubmit,
  revertGroupColor,
  revertGroupName,
  revertIncomePatch,
  transactionServerId,
  undoTransactionChange,
  upsertTransaction,
  withoutTransaction,
  withGroup,
  withGroupColor,
  withGroupName,
  withIncome,
  withIncomePatch,
  withItem,
  withoutGroup,
  withoutIncome,
  withoutItem,
} from '@/lib/budget/draft';
import { useLiveBudget, type Commit } from './useLiveBudget';
import { MoneyInput } from '@/components/ui/money-input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  addGroup,
  addIncomeLine,
  addItem,
  copyPreviousBudget,
  moveCategoryOrder,
  removeTransaction,
  saveTransaction,
  removeGroup,
  removeIncomeLine,
  removeItem,
  renameGroup,
  saveIncomeLine,
  setGroupColor,
} from '../actions';
import {
  CategoryColorPicker,
  CategoryDot,
} from '@/components/bb/CategoryColorPicker';
import { SpendBar } from '@/components/bb/SpendBar';
import { BudgetMeterPill } from '@/components/bb/BudgetMeterPill';
import { MoneyField, NameField } from './BudgetFields';
import { CategoryOrderButtons } from './CategoryOrderButtons';
import { AddTransactionFab } from './AddTransactionFab';
import { DueDayField } from './DueDayField';
import { LineItemDetail } from './LineItemDetail';
import type { DebtChoice } from '@/app/queries/getDebts';
import {
  TransactionFormDialog,
  draftForEdit,
  draftForNew,
  type TransactionEditor,
} from './TransactionFormDialog';
import { useNavMode } from '@/components/shell/AppFrame';
import { PlannedBudgetSidebar } from '@/components/top-bar/PlannedBudgetSidebar';
import { BudgetIncomeCard } from '@/components/top-bar/BudgetIncomeCard';

const VIEWS: { id: BudgetView; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'spent', label: 'Spent' },
  { id: 'remaining', label: 'Remaining' },
];

export function BudgetScreen({
  budget: serverBudget,
  debts,
}: {
  budget: BudgetMonth;
  debts: { ready: boolean; debts: DebtChoice[] };
}) {
  const router = useRouter();
  const { mode } = useNavMode();
  const topBar = mode === 'top';
  const { budget, commit, canonicalId, reloadFromServer } =
    useLiveBudget(serverBudget);

  useEffect(() => {
    const onReload = () => reloadFromServer();
    window.addEventListener('bb-reload-plan', onReload);
    return () => window.removeEventListener('bb-reload-plan', onReload);
  }, [reloadFromServer]);
  const [view, setView] = useState<BudgetView>('planned');
  const [editing, setEditing] = useState(false);
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [editor, setEditor] = useState<TransactionEditor | null>(null);
  const [heldDraft, setHeldDraft] = useState<TransactionDraft | null>(null);
  const [copying, setCopying] = useState(false);
  const [confirmCopy, setConfirmCopy] = useState(false);

  const totals = budgetTotals(budget);
  const spent = spentByItemId(budget.transactions);
  const zero = isZeroBased(totals.left);
  const moveQueue = useRef(Promise.resolve());
  const figures = groupFigures(budget);

  function moveGroup(index: number, direction: -1 | 1) {
    let movedId = '';
    let neighborId = '';
    let skip = false;
    const run = moveQueue.current.then(() => {
      if (skip || !movedId || !neighborId) return { error: null, skipped: true };
      return moveCategoryOrder({
        categoryId: movedId,
        neighborId,
      });
    });
    moveQueue.current = run.then(
      () => undefined,
      () => undefined,
    );
    void commit(() => run, {
      apply: (current) => {
        const step = moveGroupAt(current.groups, index, direction);
        if (!step || isTempId(step.movedId) || isTempId(step.neighborId)) {
          skip = true;
          return current;
        }
        movedId = step.movedId;
        neighborId = step.neighborId;
        return { ...current, groups: step.groups };
      },
      undo: (current, canonicalId) => {
        const left = canonicalId(movedId);
        const right = canonicalId(neighborId);
        const ids = current.groups.map((group) => group.id);
        const leftAt = ids.indexOf(left);
        const rightAt = ids.indexOf(right);
        if (leftAt < 0 || rightAt < 0 || Math.abs(leftAt - rightAt) !== 1) {
          return current;
        }
        const groups = current.groups.slice();
        const swap = groups[leftAt];
        groups[leftAt] = groups[rightAt];
        groups[rightAt] = swap;
        return { ...current, groups };
      },
    });
  }

  function openNew(lineItemId?: string) {
    setEditor({
      token: Date.now(),
      draft: draftForNew(budget.monthParam, lineItemId),
    });
  }

  function onLineItemOpen(id: string) {
    if (!topBar && view === 'remaining' && !editing) {
      openNew(id);
      return;
    }
    setHeldDraft(null);
    setOpenItemId(id);
  }

  function showItemDetails(lineItemId: string, draft: TransactionDraft) {
    setHeldDraft(draft);
    setEditor(null);
    setOpenItemId(lineItemId);
  }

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
          apply: (current, idOf) =>
            withoutTransaction(current, idOf(txn.id)),
          undo: (current, idOf) =>
            undoTransactionChange(current, txn, prior, idOf(txn.id), false),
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
          accountId: budget.accountsLinked ? txn.accountId : undefined,
          kind: txn.kind,
          monthParam: budget.monthParam,
        });
      },
      {
        success: creating ? 'Transaction added' : 'Transaction updated',
        tempId: creating ? txn.id : undefined,
        apply: (current, idOf) =>
          upsertTransaction(current, { ...txn, id: idOf(txn.id) }),
        undo: (current, idOf) =>
          undoTransactionChange(current, txn, prior, idOf(txn.id), creating),
      },
    );
  }

  function closeDetails() {
    setOpenItemId(null);
    if (!heldDraft) return;
    setEditor({ token: Date.now(), draft: heldDraft });
    setHeldDraft(null);
  }

  async function onCopy() {
    setCopying(true);
    let saved = false;
    try {
      saved = await commit(
        () =>
          copyPreviousBudget({
            fromMonth: budget.previousMonthParam,
            toMonth: budget.monthParam,
          }),
        {
          success: `Copied ${budget.previousMonthLabel}`,
          refresh: true,
        },
      );
      if (saved) setConfirmCopy(false);
    } finally {
      setCopying(false);
      if (!saved) router.refresh();
    }
  }

  const adding = editor !== null && !editor.draft.id;
  const openItem = findOpenItem(
    budget,
    openItemId ? canonicalId(openItemId) : null,
    spent,
  );
  let editClass = 'bb-ghost';
  if (editing) editClass = 'bb-ghost bb-ghost-accent';

  function onViewChange(value: string) {
    const next = VIEWS.find((option) => option.id === value);
    if (next) setView(next.id);
  }

  function onAddOpenChange(next: boolean) {
    if (next) {
      setEditor((current) => {
        if (current && !current.draft.id) return current;
        return {
          token: Date.now(),
          draft: draftForNew(budget.monthParam),
        };
      });
      return;
    }
    setEditor((current) => {
      if (current && !current.draft.id) return null;
      return current;
    });
  }

  return (
    <div className='flex flex-col gap-4 md:pb-[calc(5rem+env(safe-area-inset-bottom,0px))]'>
      {budget.loadError ? (
        <p className='rounded-[14px] border border-[var(--bb-mg)] bg-[var(--bb-mg-tint)] px-4 py-3 text-[13.5px] text-[var(--bb-mg-text)]'>
          {budget.loadError}
        </p>
      ) : null}

      {topBar ? (
        <>
          <div className='flex justify-end'>
            <button
              type='button'
              className={editClass}
              aria-pressed={editing}
              onClick={() => setEditing((current) => !current)}
            >
              <Icon
                name='pencil-simple'
                size={15}
              />
              {editing ? 'Done' : 'Edit'}
            </button>
          </div>
          <div className='flex flex-wrap items-start gap-4'>
            <div className='flex min-w-0 flex-[2_1_560px] flex-col gap-4'>
              <TopBarAssignBanner
                left={totals.left}
                income={totals.income}
                budgeted={totals.budgeted}
                zero={zero}
                onAssign={() => {
                  setEditing(true);
                  document.getElementById('budget-groups')?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
              />
              {budget.groups.length === 0 ? (
                <EmptyMonth
                  previousLabel={budget.previousMonthLabel}
                  canCopy={budget.canCopyPrevious}
                  confirmCopy={confirmCopy}
                  copying={copying}
                  onAskCopy={() => setConfirmCopy(true)}
                  onCancelCopy={() => setConfirmCopy(false)}
                  onCopy={() => {
                    void onCopy();
                  }}
                />
              ) : (
                <div
                  id='budget-groups'
                  className='flex flex-wrap items-start gap-4'
                >
                  <TopBarGroupColumn
                    figures={figures}
                    budget={budget}
                    spent={spent}
                    editing={editing}
                    onOpenItem={onLineItemOpen}
                    onCommit={commit}
                    moveGroup={moveGroup}
                    parity='even'
                  />
                  <TopBarGroupColumn
                    figures={figures}
                    budget={budget}
                    spent={spent}
                    editing={editing}
                    onOpenItem={onLineItemOpen}
                    onCommit={commit}
                    moveGroup={moveGroup}
                    parity='odd'
                  />
                </div>
              )}
              {editing || budget.groups.length === 0 ? (
                <AddGroupForm
                  monthParam={budget.monthParam}
                  onCommit={commit}
                />
              ) : null}
            </div>
            <aside className='flex min-w-0 flex-[1_1_300px] flex-col gap-4'>
              <PlannedBudgetSidebar
                groups={figures}
                income={money(totals.income)}
                leftToBudget={money(totals.left)}
              />
              {editing || budget.income.length === 0 ? (
                <IncomeSection
                  budget={budget}
                  editing={editing}
                  onCommit={commit}
                  className='bb-top-card px-5 py-5'
                />
              ) : (
                <BudgetIncomeCard
                  budget={budget}
                  total={totals.income}
                />
              )}
            </aside>
          </div>
        </>
      ) : (
        <>
          <BudgetMeterPill
            income={totals.income}
            budgeted={totals.budgeted}
            spent={totals.spent}
            left={totals.left}
            zero={zero}
            groups={figures}
            onAssign={() => {
              setEditing(true);
              document.getElementById('budget-groups')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
          />
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <Tabs
              value={view}
              onValueChange={onViewChange}
              className='w-full md:w-auto'
            >
              <TabsList
                aria-label='Budget view'
                className='w-full md:w-fit'
              >
                {VIEWS.map((option) => (
                  <TabsTrigger
                    key={option.id}
                    value={option.id}
                  >
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <button
              type='button'
              className={`${editClass} ml-auto`}
              aria-pressed={editing}
              onClick={() => setEditing((current) => !current)}
            >
              <Icon
                name='pencil-simple'
                size={15}
              />
              {editing ? 'Done' : 'Edit'}
            </button>
          </div>
          <IncomeSection
            budget={budget}
            editing={editing}
            onCommit={commit}
          />
          {budget.groups.length === 0 ? (
            <EmptyMonth
              previousLabel={budget.previousMonthLabel}
              canCopy={budget.canCopyPrevious}
              confirmCopy={confirmCopy}
              copying={copying}
              onAskCopy={() => setConfirmCopy(true)}
              onCancelCopy={() => setConfirmCopy(false)}
              onCopy={() => {
                void onCopy();
              }}
            />
          ) : (
            <div
              id='budget-groups'
              className='flex flex-col gap-4'
            >
              {figures.map((group, index) => {
                const source = budget.groups.find((row) => row.id === group.id);
                if (!source) return null;
                const above = budget.groups[index - 1];
                const below = budget.groups[index + 1];
                const stillSaving = isTempId(source.id);
                return (
                  <GroupCard
                    key={group.id}
                    group={source}
                    planned={group.planned}
                    spentTotal={group.spent}
                    remaining={group.remaining}
                    color={group.color}
                    colorKey={group.colorKey}
                    view={view}
                    editing={editing}
                    spentByItem={spent}
                    monthParam={budget.monthParam}
                    onOpenItem={onLineItemOpen}
                    onCommit={commit}
                    orderIndex={index}
                    orderCount={budget.groups.length}
                    moveUpDisabled={
                      stillSaving || Boolean(above && isTempId(above.id))
                    }
                    moveDownDisabled={
                      stillSaving || Boolean(below && isTempId(below.id))
                    }
                    onMove={moveGroup}
                  />
                );
              })}
            </div>
          )}
          {editing || budget.groups.length === 0 ? (
            <AddGroupForm
              monthParam={budget.monthParam}
              onCommit={commit}
            />
          ) : null}
        </>
      )}

      <AddTransactionFab
        open={adding}
        editor={adding ? editor : null}
        onOpenChange={onAddOpenChange}
        onClose={() => setEditor(null)}
        onViewDetails={showItemDetails}
        onCommitTransaction={commitTransaction}
        groups={budget.groups}
        accounts={budget.accounts}
        accountsLinked={budget.accountsLinked}
        monthParam={budget.monthParam}
      />

      <TransactionFormDialog
        editor={editor?.draft.id ? editor : null}
        groups={budget.groups}
        accounts={budget.accounts}
        accountsLinked={budget.accountsLinked}
        monthParam={budget.monthParam}
        onClose={() => setEditor(null)}
        onCommitTransaction={commitTransaction}
      />

      <LineItemDetail
        item={openItem ? openItem.item : null}
        groupName={openItem ? openItem.groupName : ''}
        groupColor={openItem ? openItem.groupColor : 'var(--bb-dim)'}
        spent={openItem ? openItem.spent : 0}
        monthParam={budget.monthParam}
        transactions={budget.transactions}
        onOpenChange={(open) => {
          if (!open) closeDetails();
        }}
        onCommit={commit}
        onAddTransaction={(lineItemId) => {
          setHeldDraft(null);
          setOpenItemId(null);
          openNew(lineItemId);
        }}
        debts={debts}
        onEditTransaction={(id) => {
          const txn = budget.transactions.find((row) => row.id === id);
          setHeldDraft(null);
          setOpenItemId(null);
          if (!txn) return;
          setEditor({
            token: Date.now(),
            draft: draftForEdit(txn, budget.monthParam),
          });
        }}
      />
    </div>
  );
}

function findOpenItem(
  budget: BudgetMonth,
  openItemId: string | null,
  spent: Map<string, number>,
) {
  if (!openItemId) return null;
  for (let index = 0; index < budget.groups.length; index += 1) {
    const group = budget.groups[index];
    const item = group.items.find((row) => row.id === openItemId);
    if (!item) continue;
    return {
      item,
      groupName: group.name,
      groupColor: resolveCategoryColor(group.colorKey, index),
      spent: spent.get(item.id) ?? 0,
    };
  }
  return null;
}

function IncomeSection({
  budget,
  editing,
  onCommit,
  className,
}: {
  budget: BudgetMonth;
  editing: boolean;
  onCommit: Commit;
  className?: string;
}) {
  const showAdd = editing || budget.income.length === 0;
  let sectionClass = 'bb-card px-4 py-4 sm:px-5';
  if (className) sectionClass = className;

  return (
    <section className={sectionClass}>
      <div className='mb-2 flex items-baseline justify-between gap-3'>
        <h2 className='text-[16px] font-semibold'>Income</h2>
        <span className='text-[13px] text-[var(--bb-sub)]'>
          {formatCurrency(budgetTotals(budget).income)} planned
        </span>
      </div>
      {budget.income.length === 0 ? (
        <p className='pb-2 text-[13.5px] text-[var(--bb-sub)]'>
          Add each paycheck you expect this month.
        </p>
      ) : (
        <ul>
          {budget.income.map((row) => (
            <IncomeRow
              key={row.id}
              row={row}
              editing={editing}
              onCommit={onCommit}
            />
          ))}
        </ul>
      )}
      {showAdd ? (
        <AddIncomeForm
          monthParam={budget.monthParam}
          onCommit={onCommit}
        />
      ) : null}
    </section>
  );
}

function IncomeRow({
  row,
  editing,
  onCommit,
}: {
  row: BudgetMonth['income'][number];
  editing: boolean;
  onCommit: Commit;
}) {
  if (!editing) {
    return (
      <li className='flex min-h-11 items-center gap-3 border-b border-[var(--bb-line-2)] py-2'>
        <span className='min-w-0 flex-1 truncate text-base'>{row.name}</span>
        <span className='shrink-0 text-right text-[14px] font-semibold tabular-nums'>
          {formatCurrency(row.amount)}
        </span>
      </li>
    );
  }

  return (
    <li className='flex items-center gap-2 border-b border-[var(--bb-line-2)] py-1 sm:gap-3'>
      <NameField
        value={row.name}
        label={`Income name ${row.name}`}
        onSave={(name) =>
          onCommit(
            async ({ resolveId }) => {
              const id = await resolveId(row.id);
              if (!id) return { error: null, skipped: true };
              return saveIncomeLine({ id, name });
            },
            {
              apply: (current, canonicalId) =>
                withIncomePatch(current, canonicalId(row.id), { name }),
              undo: (current, canonicalId) =>
                revertIncomePatch(
                  current,
                  canonicalId(row.id),
                  { name },
                  { name: row.name },
                ),
            },
          )
        }
      />
      <MoneyField
        value={row.amount}
        label={`Planned amount for ${row.name}`}
        onSave={(amount) =>
          onCommit(
            async ({ resolveId }) => {
              const id = await resolveId(row.id);
              if (!id) return { error: null, skipped: true };
              return saveIncomeLine({ id, amount });
            },
            {
              apply: (current, canonicalId) =>
                withIncomePatch(current, canonicalId(row.id), { amount }),
              undo: (current, canonicalId) =>
                revertIncomePatch(
                  current,
                  canonicalId(row.id),
                  { amount },
                  { amount: row.amount },
                ),
            },
          )
        }
      />
      <RemoveButton
        label={`Remove ${row.name}`}
        onRemove={() =>
          onCommit(
            async ({ resolveId }) => {
              const id = await resolveId(row.id);
              if (!id) return { error: null, skipped: true };
              return removeIncomeLine(id);
            },
            {
              success: 'Income removed',
              apply: (current, canonicalId) =>
                withoutIncome(current, canonicalId(row.id)),
              undo: (current, canonicalId) => {
                const id = canonicalId(row.id);
                if (current.income.some((item) => item.id === id)) return current;
                return withIncome(current, { ...row, id });
              },
            },
          )
        }
      />
    </li>
  );
}

function AddIncomeForm({
  monthParam,
  onCommit,
}: {
  monthParam: string;
  onCommit: Commit;
}) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [pending, setPending] = useState(false);
  const gate = useRef(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextAmount = money(amount.replace(/[$,\s]/g, ''));
    const nextName = name.trim();
    if (!nextName) return;
    if (!claimSubmit(gate)) return;
    const tempId = createTempId();
    setPending(true);
    const saved = await onCommit(
      () =>
        addIncomeLine({
          name: nextName,
          amount: nextAmount,
          monthParam,
        }),
      {
        success: 'Income added',
        tempId,
        apply: (current) =>
          withIncome(current, {
            id: tempId,
            name: nextName,
            amount: nextAmount,
          }),
        undo: (current, canonicalId) =>
          withoutIncome(current, canonicalId(tempId)),
      },
    );
    releaseSubmit(gate);
    setPending(false);
    if (saved) {
      setName('');
      setAmount('');
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'
    >
      <input
        aria-label='New income name'
        value={name}
        placeholder='Paycheck'
        onChange={(event) => setName(event.target.value)}
        className='bb-field sm:min-w-[140px] sm:flex-1'
      />
      <MoneyInput
        aria-label='New income amount'
        value={amount}
        placeholder='0.00'
        onChange={(event) => setAmount(event.target.value)}
        wrapperClassName='sm:w-[7.5rem] sm:flex-none'
        className='text-right'
      />
      <button
        type='submit'
        disabled={pending}
        aria-busy={pending}
        className='bb-ghost disabled:opacity-60'
      >
        Add income
      </button>
    </form>
  );
}

function GroupCard({
  group,
  planned,
  spentTotal,
  remaining,
  color,
  colorKey,
  view,
  editing,
  spentByItem,
  monthParam,
  onOpenItem,
  onCommit,
  orderIndex,
  orderCount,
  moveUpDisabled,
  moveDownDisabled,
  onMove,
  variant = 'default',
}: {
  group: BudgetMonth['groups'][number];
  planned: number;
  spentTotal: number;
  remaining: number;
  color: string;
  colorKey: CategoryColorKey;
  view: BudgetView;
  editing: boolean;
  spentByItem: Map<string, number>;
  monthParam: string;
  onOpenItem: (id: string) => void;
  onCommit: Commit;
  orderIndex: number;
  orderCount: number;
  moveUpDisabled: boolean;
  moveDownDisabled: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
  variant?: 'default' | 'topBar';
}) {
  const headline = figureFor(view, planned, spentTotal);
  const over = view !== 'planned' && lineSpendProgress(planned, spentTotal).over;
  let headlineColor: string | undefined;
  if (over) {
    headlineColor = 'var(--bb-bad-text)';
  } else if (view === 'remaining' && planned > 0) {
    headlineColor = 'var(--bb-good-text)';
  }

  if (variant === 'topBar') {
    return (
      <section className='bb-top-card px-[18px] py-2.5'>
        <div className='flex min-h-10 items-center gap-2.5'>
          {editing ? (
            <CategoryColorPicker
              name={group.name}
              color={color}
              colorKey={colorKey}
              onPick={(key) =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return setGroupColor({ id, color: key });
                  },
                  {
                    apply: (current, canonicalId) =>
                      withGroupColor(current, canonicalId(group.id), key),
                    undo: (current, canonicalId) =>
                      revertGroupColor(
                        current,
                        canonicalId(group.id),
                        key,
                        group.colorKey,
                      ),
                  },
                )
              }
            />
          ) : (
            <CategoryDot
              color={color}
              className='size-2.5'
            />
          )}
          {editing ? (
            <NameField
              value={group.name}
              label={`Group name ${group.name}`}
              onSave={(name) =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return renameGroup({ id, name });
                  },
                  {
                    apply: (current, canonicalId) =>
                      withGroupName(current, canonicalId(group.id), name),
                    undo: (current, canonicalId) =>
                      revertGroupName(
                        current,
                        canonicalId(group.id),
                        name,
                        group.name,
                      ),
                  },
                )
              }
              className='min-h-11 min-w-0 flex-1 bg-transparent text-base font-bold outline-none md:min-h-0'
            />
          ) : (
            <h2 className='m-0 min-w-0 flex-1 truncate text-base font-bold'>
              {group.name}
            </h2>
          )}
          <span className='shrink-0 text-[14px] font-semibold text-[var(--bb-dim)] tabular-nums'>
            {topBarGroupHeaderLabel(remaining, planned)}
          </span>
          {editing ? (
            <RemoveCategoryButton
              name={group.name}
              onRemove={() =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return removeGroup(id);
                  },
                  {
                    success: 'Category removed',
                    apply: (current, canonicalId) =>
                      withoutGroup(current, canonicalId(group.id)),
                    undo: (current, canonicalId) => {
                      const id = canonicalId(group.id);
                      if (current.groups.some((entry) => entry.id === id)) {
                        return current;
                      }
                      const restored = { ...group, id };
                      const groups = current.groups.slice();
                      const at = Math.min(orderIndex, groups.length);
                      groups.splice(at, 0, restored);
                      return { ...current, groups };
                    },
                  },
                )
              }
            />
          ) : null}
        </div>
        {editing ? (
          <div className='mt-2 flex justify-end'>
            <CategoryOrderButtons
              name={group.name}
              index={orderIndex}
              count={orderCount}
              upDisabled={moveUpDisabled}
              downDisabled={moveDownDisabled}
              onMove={onMove}
            />
          </div>
        ) : null}
        <ul>
          {group.items.map((item) => (
            <LineItemRow
              key={item.id}
              name={item.name}
              planned={item.planned}
              dueDay={item.dueDay}
              monthParam={monthParam}
              spent={spentByItem.get(item.id) ?? 0}
              color={color}
              view='remaining'
              editing={editing}
              variant='topBar'
              onOpen={() => onOpenItem(item.id)}
              onRemove={() =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(item.id);
                    if (!id) return { error: null, skipped: true };
                    return removeItem(id);
                  },
                  {
                    success: 'Item removed',
                    apply: (current, canonicalId) =>
                      withoutItem(current, canonicalId(item.id)),
                    undo: (current, canonicalId) => {
                      const id = canonicalId(item.id);
                      const exists = current.groups.some((entry) =>
                        entry.items.some((row) => row.id === id),
                      );
                      if (exists) return current;
                      return withItem(current, canonicalId(group.id), {
                        ...item,
                        id,
                      });
                    },
                  },
                )
              }
            />
          ))}
        </ul>
        {editing || group.items.length === 0 ? (
          <AddItemForm
            categoryId={group.id}
            monthParam={monthParam}
            onCommit={onCommit}
          />
        ) : null}
      </section>
    );
  }

  return (
    <section className='bb-card px-4 py-4 sm:px-5'>
      <div className='border-b border-[var(--bb-line-2)] pb-2'>
        <div className='flex items-center gap-2 sm:gap-3'>
          {editing ? (
            <CategoryColorPicker
              name={group.name}
              color={color}
              colorKey={colorKey}
              onPick={(key) =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return setGroupColor({ id, color: key });
                  },
                  {
                    apply: (current, canonicalId) =>
                      withGroupColor(current, canonicalId(group.id), key),
                    undo: (current, canonicalId) =>
                      revertGroupColor(
                        current,
                        canonicalId(group.id),
                        key,
                        group.colorKey,
                      ),
                  },
                )
              }
            />
          ) : (
            <span
              className='inline-flex size-6 flex-none items-center justify-center'
              title={categoryColorByKey(colorKey).name}
            >
              <CategoryDot color={color} />
            </span>
          )}
          {editing ? (
            <NameField
              value={group.name}
              label={`Group name ${group.name}`}
              onSave={(name) =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return renameGroup({ id, name });
                  },
                  {
                    apply: (current, canonicalId) =>
                      withGroupName(current, canonicalId(group.id), name),
                    undo: (current, canonicalId) =>
                      revertGroupName(
                        current,
                        canonicalId(group.id),
                        name,
                        group.name,
                      ),
                  },
                )
              }
              className='min-h-11 min-w-0 flex-1 bg-transparent text-base font-semibold outline-none md:min-h-0'
            />
          ) : (
            <h2 className='min-w-0 flex-1 truncate text-base font-semibold'>
              {group.name}
            </h2>
          )}
          <span
            className='shrink-0 text-[14px] font-semibold tabular-nums'
            style={{ color: headlineColor }}
          >
            {formatCurrency(headline)}
          </span>
          {editing ? (
            <RemoveCategoryButton
              name={group.name}
              onRemove={() =>
                onCommit(
                  async ({ resolveId }) => {
                    const id = await resolveId(group.id);
                    if (!id) return { error: null, skipped: true };
                    return removeGroup(id);
                  },
                  {
                    success: 'Category removed',
                    apply: (current, canonicalId) =>
                      withoutGroup(current, canonicalId(group.id)),
                    undo: (current, canonicalId) => {
                      const id = canonicalId(group.id);
                      if (current.groups.some((entry) => entry.id === id)) {
                        return current;
                      }
                      const restored = { ...group, id };
                      const groups = current.groups.slice();
                      const at = Math.min(orderIndex, groups.length);
                      groups.splice(at, 0, restored);
                      return { ...current, groups };
                    },
                  },
                )
              }
            />
          ) : null}
        </div>
        {editing ? (
          <div className='mt-2 flex justify-end'>
            <CategoryOrderButtons
              name={group.name}
              index={orderIndex}
              count={orderCount}
              upDisabled={moveUpDisabled}
              downDisabled={moveDownDisabled}
              onMove={onMove}
            />
          </div>
        ) : null}
      </div>
      <p className='pt-1 text-[12px] text-[var(--bb-dim)]'>
        {viewCaption(view, planned, remaining)}
      </p>
      <ul>
        {group.items.map((item) => (
          <LineItemRow
            key={item.id}
            name={item.name}
            planned={item.planned}
            dueDay={item.dueDay}
            monthParam={monthParam}
            spent={spentByItem.get(item.id) ?? 0}
            color={color}
            view={view}
            editing={editing}
            onOpen={() => onOpenItem(item.id)}
            onRemove={() =>
              onCommit(
                async ({ resolveId }) => {
                  const id = await resolveId(item.id);
                  if (!id) return { error: null, skipped: true };
                  return removeItem(id);
                },
                {
                  success: 'Item removed',
                  apply: (current, canonicalId) =>
                    withoutItem(current, canonicalId(item.id)),
                  undo: (current, canonicalId) => {
                    const id = canonicalId(item.id);
                    const exists = current.groups.some((entry) =>
                      entry.items.some((row) => row.id === id),
                    );
                    if (exists) return current;
                    return withItem(current, canonicalId(group.id), {
                      ...item,
                      id,
                    });
                  },
                },
              )
            }
          />
        ))}
      </ul>
      {editing || group.items.length === 0 ? (
        <AddItemForm
          categoryId={group.id}
          monthParam={monthParam}
          onCommit={onCommit}
        />
      ) : null}
    </section>
  );
}

function LineItemRow({
  name,
  planned,
  dueDay,
  monthParam,
  spent,
  color,
  view,
  editing,
  variant = 'default',
  onOpen,
  onRemove,
}: {
  name: string;
  planned: number;
  dueDay: number | null;
  monthParam: string;
  spent: number;
  color: string;
  view: BudgetView;
  editing: boolean;
  variant?: 'default' | 'topBar';
  onOpen: () => void;
  onRemove: () => Promise<boolean>;
}) {
  const shown = figureFor(view, planned, spent);
  const over = lineSpendProgress(planned, spent).over;
  let amountColor: string | undefined;
  if (view !== 'planned' && over) {
    amountColor = 'var(--bb-bad-text)';
  } else if (view === 'remaining' && planned > 0 && !over) {
    amountColor = 'var(--bb-good-text)';
  }

  const dueLabel = dueDayLabel(dueDay, monthParam);
  let rowLabel: string | undefined;
  if (view === 'remaining' && !editing) {
    rowLabel = `Add a transaction for ${name}, ${formatCurrency(shown)} remaining`;
    if (dueLabel) rowLabel = `${rowLabel}, ${dueLabel}`;
  }

  if (variant === 'topBar') {
    const remaining = figureFor('remaining', planned, spent);
    let topAmountColor: string | undefined;
    if (over) topAmountColor = 'var(--bb-bad-text)';
    const subline = topBarLineSubline(planned, spent, dueDay, monthParam);
    const detailLabel = `Edit ${name}, ${subline}, ${formatCurrency(remaining)} remaining`;

    return (
      <li className='border-t border-[var(--bb-line-2)] py-3'>
        <div className='flex items-start gap-2'>
          <div className='relative min-w-0 flex-1'>
            <button
              type='button'
              className='w-full cursor-pointer text-left'
              aria-label={detailLabel}
              onClick={onOpen}
            >
              <div className='mb-2 flex items-baseline gap-2'>
                <span className='font-semibold'>{name}</span>
                <span className='min-w-0 flex-1 truncate text-[12px] text-[var(--bb-dim)]'>
                  {subline}
                </span>
                <span
                  className='shrink-0 text-[14px] font-bold tabular-nums'
                  style={{ color: topAmountColor }}
                >
                  {formatCurrency(remaining)}
                </span>
              </div>
            </button>
            <SpendBar
              name={name}
              planned={planned}
              spent={spent}
              color={color}
              className='h-1.5'
            />
          </div>
          {editing ? (
            <RemoveButton
              label={`Remove ${name}`}
              onRemove={onRemove}
            />
          ) : null}
        </div>
      </li>
    );
  }

  return (
    <li className='border-b border-[var(--bb-line-2)]'>
      <div className='flex items-center gap-1 sm:gap-2'>
        <div className='relative min-w-0 flex-1'>
          <button
            type='button'
            className='flex min-h-11 w-full cursor-pointer items-center gap-3 pt-1.5 pb-3 text-left'
            aria-label={rowLabel}
            onClick={onOpen}
          >
            <span className='flex min-w-0 flex-1 items-baseline gap-2'>
              <span className='truncate text-base md:text-[14.5px]'>{name}</span>
              {dueLabel ? (
                <span className='shrink-0 text-[12px] text-[var(--bb-dim)]'>
                  {dueLabel}
                </span>
              ) : null}
            </span>
            <span
              className='shrink-0 text-right text-[14px] font-semibold tabular-nums'
              style={{ color: amountColor }}
            >
              {formatCurrency(shown)}
            </span>
          </button>
          <SpendBar
            name={name}
            planned={planned}
            spent={spent}
            color={color}
            className='absolute inset-x-0 bottom-1'
          />
        </div>
        {editing ? (
          <RemoveButton
            label={`Remove ${name}`}
            onRemove={onRemove}
          />
        ) : null}
      </div>
    </li>
  );
}

function viewCaption(view: BudgetView, planned: number, remaining: number) {
  if (view === 'planned') return 'Planned';
  if (view === 'spent') return `Spent of ${formatCurrency(planned)} planned`;
  return `${formatCurrency(remaining)} remaining of ${formatCurrency(planned)}`;
}

function AddItemForm({
  categoryId,
  monthParam,
  onCommit,
}: {
  categoryId: string;
  monthParam: string;
  onCommit: Commit;
}) {
  const [name, setName] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [pending, setPending] = useState(false);
  const gate = useRef(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    const nextDue = dueDayFromInput(dueDay);
    if (nextDue === undefined) return;
    if (!claimSubmit(gate)) return;
    const tempId = createTempId();
    setPending(true);
    const saved = await onCommit(
      async ({ resolveId }) => {
        const groupId = await resolveId(categoryId);
        if (!groupId) return { error: null, skipped: true };
        return addItem({
          categoryId: groupId,
          name: nextName,
          monthParam,
          dueDay: nextDue,
        });
      },
      {
        success: 'Item added',
        tempId,
        apply: (current, canonicalId) =>
          withItem(current, canonicalId(categoryId), {
            id: tempId,
            name: nextName,
            planned: 0,
            dueDay: nextDue,
            debtId: null,
          }),
        undo: (current, canonicalId) =>
          withoutItem(current, canonicalId(tempId)),
      },
    );
    releaseSubmit(gate);
    setPending(false);
    if (saved) {
      setName('');
      setDueDay('');
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='mt-3 flex flex-col gap-2'
    >
      <input
        aria-label='New item name'
        value={name}
        placeholder='Add an item'
        onChange={(event) => setName(event.target.value)}
        className='bb-field sm:min-w-[160px] sm:flex-1'
      />
      <DueDayField
        value={dueDay}
        monthParam={monthParam}
        onChange={setDueDay}
      />
      <button
        type='submit'
        disabled={pending}
        aria-busy={pending}
        className='bb-ghost disabled:opacity-60'
      >
        Add item
      </button>
    </form>
  );
}

function AddGroupForm({
  monthParam,
  onCommit,
}: {
  monthParam: string;
  onCommit: Commit;
}) {
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const gate = useRef(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) return;
    if (!claimSubmit(gate)) return;
    const tempId = createTempId();
    setPending(true);
    const saved = await onCommit(
      () => addGroup({ name: nextName, monthParam }),
      {
        success: 'Group added',
        tempId,
        apply: (current) => withGroup(current, nextName, tempId),
        undo: (current, canonicalId) =>
          withoutGroup(current, canonicalId(tempId)),
      },
    );
    releaseSubmit(gate);
    setPending(false);
    if (saved) setName('');
  }

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'
    >
      <input
        aria-label='New group name'
        value={name}
        placeholder='New group'
        onChange={(event) => setName(event.target.value)}
        className='bb-field sm:min-w-[180px] sm:flex-1'
      />
      <button
        type='submit'
        disabled={pending}
        aria-busy={pending}
        className='bb-ghost disabled:opacity-60'
      >
        Add group
      </button>
    </form>
  );
}

function EmptyMonth({
  previousLabel,
  canCopy,
  confirmCopy,
  copying,
  onAskCopy,
  onCancelCopy,
  onCopy,
}: {
  previousLabel: string;
  canCopy: boolean;
  confirmCopy: boolean;
  copying: boolean;
  onAskCopy: () => void;
  onCancelCopy: () => void;
  onCopy: () => void;
}) {
  return (
    <section className='bb-card flex flex-col items-start gap-3 px-4 py-5 sm:px-6 sm:py-6'>
      <h2 className='text-[16px] font-semibold'>This month is empty</h2>
      <p className='max-w-[52ch] text-[14px] text-[var(--bb-sub)]'>
        Add a group below
        {canCopy ? `, or copy the groups and income from ${previousLabel}` : ''}
        .
      </p>
      {canCopy && !confirmCopy ? (
        <button
          type='button'
          className='bb-solid'
          onClick={onAskCopy}
        >
          Copy {previousLabel}
        </button>
      ) : null}
      {canCopy && confirmCopy ? (
        <div className='flex flex-wrap items-center gap-2'>
          <p className='text-[13.5px] text-[var(--bb-sub)]'>
            This replaces any income already entered for this month.
          </p>
          <button
            type='button'
            className='bb-solid'
            disabled={copying}
            onClick={onCopy}
          >
            {copying ? 'Copying…' : 'Copy month'}
          </button>
          <button
            type='button'
            className='bb-ghost'
            disabled={copying}
            onClick={onCancelCopy}
          >
            Cancel
          </button>
        </div>
      ) : null}
    </section>
  );
}

function RemoveCategoryButton({
  name,
  onRemove,
}: {
  name: string;
  onRemove: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const label = name.trim() || 'this category';

  return (
    <>
      <Button
        type='button'
        variant='destructive'
        size='icon'
        className='size-11 min-h-11 min-w-11 md:hidden'
        aria-label='Remove category'
        onClick={() => setOpen(true)}
      >
        <Trash2 />
      </Button>
      <Button
        type='button'
        variant='destructive'
        size='sm'
        className='hidden md:inline-flex'
        onClick={() => setOpen(true)}
      >
        Remove
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${label}?`}
        description={`Line items in ${label}, and their planned amounts, will be removed. Transactions stay in your history. Any that were assigned to those items become unassigned.`}
        confirmLabel='Remove'
        pendingLabel='Removing…'
        onConfirm={async () => {
          try {
            return await onRemove();
          } catch (error) {
            console.error('Failed to remove category:', error);
            toast.error('Could not remove that category.');
            return false;
          }
        }}
      />
    </>
  );
}

function RemoveButton({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => Promise<boolean>;
}) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <Button
        type='button'
        variant='destructive-ghost'
        size='sm'
        className='md:text-xs'
        aria-label={label}
        onClick={() => setArmed(true)}
      >
        Remove
      </Button>
    );
  }

  return (
    <span className='flex items-center gap-1'>
      <Button
        type='button'
        variant='destructive'
        size='sm'
        className='md:text-xs'
        onClick={() => {
          void onRemove();
        }}
      >
        Confirm
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='md:text-xs'
        onClick={() => setArmed(false)}
      >
        Keep
      </Button>
    </span>
  );
}

function TopBarAssignBanner({
  left,
  income,
  budgeted,
  zero,
  onAssign,
}: {
  left: number;
  income: number;
  budgeted: number;
  zero: boolean;
  onAssign: () => void;
}) {
  const over = left < -0.004 && !zero;
  const empty = income <= 0.004 && budgeted <= 0.004;
  const showAssign = !zero && !over && left > 0.004;

  let bannerClass =
    'flex min-h-16 items-center gap-3 rounded-full py-0 pl-6 pr-3';
  if (over) {
    bannerClass = `${bannerClass} bg-[color-mix(in_srgb,var(--bb-bad)_16%,transparent)] text-[var(--bb-bad-text)]`;
  } else if (empty) {
    bannerClass = `${bannerClass} bg-[var(--bb-surface-2)] text-[var(--bb-sub)]`;
  } else {
    bannerClass = `${bannerClass} bg-[color-mix(in_srgb,var(--bb-good)_16%,transparent)] text-[var(--bb-good-text)]`;
  }

  let label = `${formatCurrency(left)} left to budget`;
  if (over) {
    label = `${formatCurrency(Math.abs(left))} over budget`;
  } else if (zero) {
    label = `${formatCurrency(0)} left to budget`;
  }

  return (
    <div
      className={bannerClass}
      data-testid='budget-meter'
      aria-live='polite'
    >
      <span className='flex-1 text-lg font-bold tabular-nums'>{label}</span>
      {showAssign ? (
        <button
          type='button'
          className='bb-solid h-11 shrink-0 rounded-full px-6 text-sm font-bold'
          onClick={onAssign}
        >
          Assign
        </button>
      ) : null}
    </div>
  );
}

function TopBarGroupColumn({
  figures,
  budget,
  spent,
  editing,
  onOpenItem,
  onCommit,
  moveGroup,
  parity,
}: {
  figures: ReturnType<typeof groupFigures>;
  budget: BudgetMonth;
  spent: Map<string, number>;
  editing: boolean;
  onOpenItem: (id: string) => void;
  onCommit: Commit;
  moveGroup: (index: number, direction: -1 | 1) => void;
  parity: 'even' | 'odd';
}) {
  const indices = figures
    .map((_, index) => index)
    .filter((index) => (parity === 'even' ? index % 2 === 0 : index % 2 === 1));

  return (
    <div className='flex min-w-[280px] flex-1 flex-col gap-4'>
      {indices.map((index) => {
        const group = figures[index];
        const source = budget.groups.find((row) => row.id === group.id);
        if (!source) return null;
        const above = budget.groups[index - 1];
        const below = budget.groups[index + 1];
        const stillSaving = isTempId(source.id);
        return (
          <GroupCard
            key={group.id}
            group={source}
            planned={group.planned}
            spentTotal={group.spent}
            remaining={group.remaining}
            color={group.color}
            colorKey={group.colorKey}
            view='remaining'
            editing={editing}
            spentByItem={spent}
            monthParam={budget.monthParam}
            onOpenItem={onOpenItem}
            onCommit={onCommit}
            orderIndex={index}
            orderCount={budget.groups.length}
            moveUpDisabled={
              stillSaving || Boolean(above && isTempId(above.id))
            }
            moveDownDisabled={
              stillSaving || Boolean(below && isTempId(below.id))
            }
            onMove={moveGroup}
            variant='topBar'
          />
        );
      })}
    </div>
  );
}

function topBarGroupHeaderLabel(remaining: number, planned: number) {
  if (remaining > 0.004) return `${formatCurrency(remaining)} left`;
  return formatCurrency(planned);
}

function topBarLineSubline(
  planned: number,
  spent: number,
  dueDay: number | null,
  monthParam: string,
) {
  const due = dueDayLabel(dueDay, monthParam);
  if (spent > 0.004) {
    return `${formatCurrency(spent)} spent of ${formatCurrency(planned)}`;
  }
  if (due) return due;
  if (planned > 0.004) return `${formatCurrency(planned)} planned`;
  return '';
}
