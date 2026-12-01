'use client';

import { useRef, useState } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer';
import { defaultTransactionDate } from '@/lib/budget/month';
import { money } from '@/lib/budget/math';
import type {
  BudgetAccount,
  BudgetGroup,
  BudgetKind,
  BudgetTransaction,
  TransactionDraft,
} from '@/lib/budget/types';
import {
  claimSubmit,
  createTempId,
  releaseSubmit,
  transactionFromDraft,
} from '@/lib/budget/draft';
import { CategoryDot } from '@/components/bb/CategoryColorPicker';
import { resolveCategoryColor } from '@/lib/category-colors';

export type TransactionEditor = {
  token: number;
  draft: TransactionDraft;
};

export function draftForNew(
  monthParam: string,
  lineItemId?: string,
  accountId?: string,
): TransactionDraft {
  return {
    amount: '',
    description: '',
    date: defaultTransactionDate(monthParam),
    lineItemId: lineItemId ?? '',
    accountId: accountId ?? '',
    kind: 'expense',
  };
}

export function draftForEdit(
  txn: BudgetTransaction,
  monthParam: string,
): TransactionDraft {
  return {
    id: txn.id,
    amount: txn.amount.toFixed(2),
    description: txn.description,
    date: txn.date ?? defaultTransactionDate(monthParam),
    lineItemId: txn.lineItemId ?? '',
    accountId: txn.accountId ?? '',
    kind: txn.kind,
  };
}

export type TransactionFormSurface = 'dialog' | 'drawer';

/**
 * Desktop dialogs land on the amount, not the date.
 * Focusing a date input opens the calendar and covers the form.
 */
export function focusAmountField(event: Event) {
  event.preventDefault();
  const content = event.currentTarget;
  if (!(content instanceof HTMLElement)) return;
  content.querySelector<HTMLInputElement>('[data-field="amount"]')?.focus();
}

export type LiveTransactionCommit = (
  txn: BudgetTransaction,
  mode: 'create' | 'upsert' | 'delete',
) => Promise<boolean>;

export function TransactionFormDialog({
  editor,
  groups,
  accounts,
  accountsLinked,
  monthParam,
  onClose,
  onCommitTransaction,
}: {
  editor: TransactionEditor | null;
  groups: BudgetGroup[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  monthParam: string;
  onClose: () => void;
  onCommitTransaction: LiveTransactionCommit;
}) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const form = editor ? (
    <TransactionForm
      key={editor.token}
      initial={editor.draft}
      groups={groups}
      accounts={accounts}
      accountsLinked={accountsLinked}
      monthParam={monthParam}
      onClose={onClose}
      onCommitTransaction={onCommitTransaction}
      surface={isMobile ? 'drawer' : 'dialog'}
    />
  ) : null;

  if (isMobile) {
    return (
      <Drawer
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DrawerContent className='rounded-t-2xl data-[vaul-drawer-direction=bottom]:max-h-[min(92dvh,760px)]!'>
          <div className='max-h-[min(84dvh,700px)] overflow-y-auto overscroll-contain px-4 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]'>
            {form}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog
      open={editor !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className='sm:max-w-[440px]'
        onOpenAutoFocus={focusAmountField}
      >
        {form}
      </DialogContent>
    </Dialog>
  );
}

function TransactionFormHeading({
  surface,
  title,
  description,
}: {
  surface: TransactionFormSurface;
  title: string;
  description: string;
}) {
  if (surface === 'drawer') {
    return (
      <div className='flex flex-col gap-1.5 pb-1 text-left'>
        <DrawerTitle className='text-left text-[16px] font-semibold'>
          {title}
        </DrawerTitle>
        <DrawerDescription className='text-left text-[13.5px]'>
          {description}
        </DrawerDescription>
      </div>
    );
  }

  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
    </DialogHeader>
  );
}

export function TransactionForm({
  initial,
  groups,
  accounts,
  accountsLinked,
  monthParam,
  onClose,
  onViewDetails,
  onCommitTransaction,
  surface = 'dialog',
}: {
  initial: TransactionDraft;
  groups: BudgetGroup[];
  accounts: BudgetAccount[];
  accountsLinked: boolean;
  monthParam: string;
  onClose: () => void;
  onViewDetails?: (lineItemId: string, draft: TransactionDraft) => void;
  onCommitTransaction: LiveTransactionCommit;
  surface?: TransactionFormSurface;
}) {
  const [pending, setPending] = useState(false);
  const gate = useRef(false);
  const [form, setForm] = useState(initial);
  const editing = Boolean(form.id);
  const monthName = monthParam.replace('-', ' ');

  function draftTxn() {
    const id = form.id ?? createTempId();
    return transactionFromDraft(
      { groups, accounts },
      { ...form, accountId: accountsLinked ? form.accountId : '' },
      id,
    );
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const amount = money(form.amount.replace(/[$,\s]/g, ''));
    if (amount <= 0) {
      toast.error('Enter an amount greater than zero.');
      return;
    }
    if (!claimSubmit(gate)) return;
    setPending(true);
    const creating = !form.id;
    const txn = transactionFromDraft(
      { groups, accounts },
      { ...form, accountId: accountsLinked ? form.accountId : '' },
      form.id ?? createTempId(),
    );
    const saved = await onCommitTransaction(txn, creating ? 'create' : 'upsert');
    releaseSubmit(gate);
    setPending(false);
    if (!saved) return;
    onClose();
  }

  async function onDelete() {
    if (!form.id) return;
    if (!claimSubmit(gate)) return;
    setPending(true);
    const txn = draftTxn();
    const saved = await onCommitTransaction(
      { ...txn, id: form.id },
      'delete',
    );
    releaseSubmit(gate);
    setPending(false);
    if (!saved) return;
    onClose();
  }

  const title = editing ? 'Edit transaction' : 'Add transaction';
  const selectedGroupIndex = groups.findIndex((group) =>
    group.items.some((item) => item.id === form.lineItemId),
  );
  let selectedGroupColor: string | null = null;
  let selectedGroupName: string | null = null;
  let selectedItemName: string | null = null;
  if (selectedGroupIndex >= 0) {
    const selectedGroup = groups[selectedGroupIndex];
    selectedGroupName = selectedGroup.name;
    selectedGroupColor = resolveCategoryColor(
      selectedGroup.colorKey,
      selectedGroupIndex,
    );
    const selectedItem = selectedGroup.items.find(
      (item) => item.id === form.lineItemId,
    );
    if (selectedItem) selectedItemName = selectedItem.name;
  }

  let description = `Record spending or income for ${monthName}. Expenses count against the budget item you assign.`;
  if (!editing && selectedItemName && selectedGroupName) {
    description = `For ${selectedItemName} in ${selectedGroupName}. Enter the amount, merchant, and date.`;
  }

  return (
    <>
      <TransactionFormHeading
        surface={surface}
        title={title}
        description={description}
      />
      <form
        onSubmit={(event) => {
          void onSubmit(event);
        }}
        className='flex flex-col gap-3'
      >
        <label className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
          Date
          <input
            required
            type='date'
            value={form.date}
            onChange={(event) =>
              setForm({ ...form, date: event.target.value })
            }
            className='bb-field'
          />
        </label>
        <label className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
          Amount
          <input
            required
            data-field='amount'
            inputMode='decimal'
            value={form.amount}
            placeholder='0.00'
            onChange={(event) =>
              setForm({ ...form, amount: event.target.value })
            }
            className='bb-field'
          />
        </label>
        <label className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
          Merchant or note
          <input
            value={form.description}
            placeholder='Grocery store'
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            className='bb-field'
          />
        </label>
        <div className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
          Type
          <div
            className='bb-segments'
            role='group'
            aria-label='Transaction type'
          >
            {(['expense', 'income'] as BudgetKind[]).map((kind) => (
              <button
                key={kind}
                type='button'
                className='bb-chip capitalize'
                data-on={form.kind === kind}
                aria-pressed={form.kind === kind}
                onClick={() => setForm({ ...form, kind })}
              >
                {kind}
              </button>
            ))}
          </div>
        </div>
        <div className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
          <span className='flex items-center justify-between gap-2'>
            <span className='flex min-w-0 items-center gap-2'>
              Budget item
              {selectedGroupColor ? (
                <CategoryDot
                  color={selectedGroupColor}
                  className='size-2'
                />
              ) : null}
              {selectedGroupName ? (
                <span className='truncate font-medium text-[var(--bb-text)]'>
                  {selectedGroupName}
                </span>
              ) : null}
            </span>
            {!editing && form.lineItemId && onViewDetails ? (
              <button
                type='button'
                className='inline-flex min-h-11 shrink-0 cursor-pointer items-center text-[13px] text-[var(--bb-text)] md:min-h-0'
                onClick={() => onViewDetails(form.lineItemId, form)}
              >
                View details
              </button>
            ) : null}
          </span>
          <select
            aria-label='Budget item'
            value={form.lineItemId}
            onChange={(event) =>
              setForm({ ...form, lineItemId: event.target.value })
            }
            className='bb-field'
          >
            <option value=''>Unassigned</option>
            {groups.map((group) => (
              <optgroup
                key={group.id}
                label={group.name}
              >
                {group.items.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        {accountsLinked ? (
          <label className='flex flex-col gap-1 text-[13px] text-[var(--bb-sub)]'>
            Account
            <select
              value={form.accountId}
              onChange={(event) =>
                setForm({ ...form, accountId: event.target.value })
              }
              className='bb-field'
            >
              <option value=''>No account</option>
              {accounts.map((account) => (
                <option
                  key={account.id}
                  value={account.id}
                >
                  {account.institution
                    ? `${account.name} · ${account.institution}`
                    : account.name}
                </option>
              ))}
              {form.accountId &&
              !accounts.some((account) => account.id === form.accountId) ? (
                <option value={form.accountId}>Saved account</option>
              ) : null}
            </select>
            {accounts.length === 0 ? (
              <span className='text-[12px] text-[var(--bb-dim)]'>
                Add an account if you want this tied to a balance.
              </span>
            ) : null}
          </label>
        ) : null}
        <div className='mt-2 flex items-center justify-between gap-3'>
          {editing ? (
            <button
              type='button'
              disabled={pending}
              aria-busy={pending}
              className='inline-flex min-h-11 cursor-pointer items-center text-[14px] text-[var(--bb-mg-text)] disabled:opacity-60 md:min-h-0 md:text-[13px]'
              onClick={() => {
                void onDelete();
              }}
            >
              Delete
            </button>
          ) : (
            <span />
          )}
          <button
            type='submit'
            className='bb-solid disabled:opacity-60'
            disabled={pending}
            aria-busy={pending}
          >
            Save
          </button>
        </div>
      </form>
    </>
  );
}
