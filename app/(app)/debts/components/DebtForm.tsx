'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { MoneyInput } from '@/components/ui/money-input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DEBT_KINDS } from '@/lib/debts/kinds';
import type { DebtDraft } from '@/lib/debts/input';
import { createDebt, deleteDebt, updateDebt } from '../actions';

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

export function DebtForm({
  mode,
  debtId,
  initial,
}: {
  mode: 'create' | 'edit';
  debtId?: string;
  initial: DebtDraft;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function setText<K extends keyof DebtDraft>(key: K, value: DebtDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    if (mode === 'create') {
      const result = await createDebt(draft);
      setPending(false);
      if (result.error || !result.id) {
        toast.error(result.error ?? 'Could not save that debt.');
        return;
      }
      toast.success('Debt saved');
      router.push(`/debts/${result.id}`);
      return;
    }
    if (!debtId) {
      setPending(false);
      return;
    }
    const result = await updateDebt(debtId, draft);
    setPending(false);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    toast.success('Debt saved');
    router.push(`/debts/${debtId}`);
  }

  async function onDelete() {
    if (!debtId) return false;
    const result = await deleteDebt(debtId);
    if (result.error) {
      toast.error(result.error);
      return false;
    }
    toast.success('Debt deleted');
    router.push('/debts');
    return true;
  }

  const title = mode === 'create' ? 'Add a debt' : 'Edit debt';

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='flex flex-col gap-4'
    >
      <div>
        <h1 className='bb-title'>{title}</h1>
        <p className='mt-1.5 text-[14px] text-[var(--bb-sub)]'>
          A loan, card, or mortgage. Payments you assign to a linked budget
          item reduce the balance.
        </p>
      </div>

      <Field label='Name' htmlFor='debt-name'>
        <input
          id='debt-name'
          required
          value={draft.name}
          onChange={(event) => setText('name', event.target.value)}
          className='bb-field'
          style={{ width: '100%' }}
          placeholder='2024 Kia Carnival'
        />
      </Field>

      <Field label='Lender' htmlFor='debt-lender'>
        <input
          id='debt-lender'
          value={draft.lender}
          onChange={(event) => setText('lender', event.target.value)}
          className='bb-field'
          style={{ width: '100%' }}
          placeholder='Consumers Credit Union'
        />
      </Field>

      <Field label='Kind' htmlFor='debt-kind'>
        <select
          id='debt-kind'
          value={draft.kind}
          onChange={(event) => setText('kind', event.target.value)}
          className='bb-field'
          style={{ width: '100%' }}
        >
          {DEBT_KINDS.map((kind) => (
            <option
              key={kind.id}
              value={kind.id}
            >
              {kind.label}
            </option>
          ))}
        </select>
      </Field>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <Field label='Original balance' htmlFor='debt-original'>
          <MoneyInput
            id='debt-original'
            required
            value={draft.originalBalance}
            onChange={(event) => setText('originalBalance', event.target.value)}
            aria-label='Original balance'
            wrapperClassName='w-full'
            className='w-full'
          />
        </Field>
        <Field label='Balance' htmlFor='debt-balance'>
          <MoneyInput
            id='debt-balance'
            required
            value={draft.balance}
            onChange={(event) => setText('balance', event.target.value)}
            aria-label='Balance'
            wrapperClassName='w-full'
            className='w-full'
          />
        </Field>
      </div>

      <Field
        label='Balance as of'
        htmlFor='debt-as-of'
        hint='Payments you log after this date come off the balance.'
      >
        <input
          id='debt-as-of'
          type='date'
          required
          value={draft.balanceAsOf}
          onChange={(event) => setText('balanceAsOf', event.target.value)}
          className='bb-field'
          style={{ width: '100%' }}
        />
      </Field>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <Field label='APR %' htmlFor='debt-apr'>
          <input
            id='debt-apr'
            inputMode='decimal'
            value={draft.apr}
            onChange={(event) => setText('apr', event.target.value)}
            className='bb-field'
            style={{ width: '100%' }}
            placeholder='6.74'
          />
        </Field>
        <Field label='Term in months' htmlFor='debt-term' hint='Optional.'>
          <input
            id='debt-term'
            inputMode='numeric'
            value={draft.termMonths}
            onChange={(event) => setText('termMonths', event.target.value)}
            className='bb-field'
            style={{ width: '100%' }}
            placeholder='72'
          />
        </Field>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <Field label='Required payment' htmlFor='debt-required'>
          <MoneyInput
            id='debt-required'
            required
            value={draft.requiredPayment}
            onChange={(event) => setText('requiredPayment', event.target.value)}
            aria-label='Required payment'
            wrapperClassName='w-full'
            className='w-full'
          />
        </Field>
        <Field
          label='Planned payment'
          htmlFor='debt-planned'
          hint='Optional. Used to compare payoff and interest.'
        >
          <MoneyInput
            id='debt-planned'
            value={draft.plannedPayment}
            onChange={(event) => setText('plannedPayment', event.target.value)}
            aria-label='Planned payment'
            wrapperClassName='w-full'
            className='w-full'
          />
        </Field>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <Field label='Due day' htmlFor='debt-due'>
          <select
            id='debt-due'
            value={draft.dueDay}
            onChange={(event) => setText('dueDay', event.target.value)}
            className='bb-field'
            style={{ width: '100%' }}
          >
            <option value=''>No due day</option>
            {DAYS.map((day) => (
              <option
                key={day}
                value={day}
              >
                {day}
              </option>
            ))}
          </select>
        </Field>
        <Field label='First payment' htmlFor='debt-start'>
          <input
            id='debt-start'
            type='date'
            value={draft.startDate}
            onChange={(event) => setText('startDate', event.target.value)}
            className='bb-field'
            style={{ width: '100%' }}
          />
        </Field>
      </div>

      <Field
        label='Final scheduled payment'
        htmlFor='debt-final'
        hint='Optional date on the lender contract.'
      >
        <input
          id='debt-final'
          type='date'
          value={draft.finalPaymentDate}
          onChange={(event) => setText('finalPaymentDate', event.target.value)}
          className='bb-field'
          style={{ width: '100%' }}
        />
      </Field>

      <Field label='Notes' htmlFor='debt-notes'>
        <textarea
          id='debt-notes'
          value={draft.notes}
          onChange={(event) => setText('notes', event.target.value)}
          className='bb-field'
          style={{ width: '100%', borderRadius: 16, minHeight: 96 }}
        />
      </Field>

      {mode === 'edit' ? (
        <label className='flex min-h-11 items-center gap-2 text-[14px]'>
          <input
            type='checkbox'
            checked={draft.archived}
            style={{ accentColor: 'var(--bb-text)' }}
            onChange={(event) => setText('archived', event.target.checked)}
          />
          Archived
        </label>
      ) : null}

      <div className='flex flex-wrap items-center justify-between gap-3 pt-1'>
        {mode === 'edit' ? (
          <button
            type='button'
            className='bb-ghost min-h-11'
            onClick={() => setConfirmDelete(true)}
          >
            Delete
          </button>
        ) : (
          <span />
        )}
        <div className='flex gap-2'>
          <button
            type='button'
            className='bb-ghost min-h-11'
            onClick={() => router.back()}
          >
            Cancel
          </button>
          <button
            type='submit'
            className='bb-solid min-h-11 data-[pending=true]:opacity-70'
            disabled={pending}
            data-pending={pending ? 'true' : undefined}
          >
            Save
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title='Delete this debt?'
        description='Budget items stay. They just stop pointing at this debt.'
        confirmLabel='Delete'
        pendingLabel='Deleting…'
        onConfirm={onDelete}
      />
    </form>
  );
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex flex-col gap-1'>
      <Label
        htmlFor={htmlFor}
        className='text-[13px] font-medium text-[var(--bb-sub)]'
      >
        {label}
      </Label>
      {children}
      {hint ? (
        <span className='text-[12px] text-[var(--bb-dim)]'>{hint}</span>
      ) : null}
    </div>
  );
}
