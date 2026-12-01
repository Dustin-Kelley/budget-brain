'use client';

import { createContext, useContext, useState } from 'react';
import { toast } from 'sonner';
import { saveAccountBalance } from '@/app/mutations/accountMutations';
import { formatCurrency } from '@/lib/ledger/constants';

type BalanceState = {
  amount: number | null;
  text: string;
  pending: boolean;
  setText: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
};

function balanceText(balance: number | null) {
  if (balance == null) return '';
  return String(balance);
}

const BalanceContext = createContext<BalanceState | null>(null);

function useBalance() {
  const value = useContext(BalanceContext);
  if (!value) {
    throw new Error('Account balance controls must sit inside the provider.');
  }
  return value;
}

export function AccountBalanceProvider({
  accountId,
  balance,
  children,
}: {
  accountId: string;
  balance: number | null;
  children: React.ReactNode;
}) {
  const [amount, setAmount] = useState(balance);
  const [text, setText] = useState(balanceText(balance));
  const [pending, setPending] = useState(false);
  const [seen, setSeen] = useState(balance);
  const dirty = pending || text !== balanceText(amount);
  if (!dirty && seen !== balance) {
    setSeen(balance);
    setAmount(balance);
    setText(balanceText(balance));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    const next = trimmed === '' ? null : Number(trimmed);
    if (next != null && !Number.isFinite(next)) {
      toast.error('Balance must be a number.');
      return;
    }
    const previous = amount;
    setAmount(next);
    setText(balanceText(next));
    setPending(true);
    const result = await saveAccountBalance(accountId, next);
    setPending(false);
    if (result.error) {
      setAmount(previous);
      setText(balanceText(previous));
      toast.error(result.error);
    }
  }

  return (
    <BalanceContext.Provider
      value={{ amount, text, pending, setText, onSubmit }}
    >
      {children}
    </BalanceContext.Provider>
  );
}

export function AccountBalanceFigure({ className }: { className?: string }) {
  const { amount } = useBalance();
  return (
    <div className={className}>
      {amount == null ? '—' : formatCurrency(amount)}
    </div>
  );
}

export function AccountBalanceForm() {
  const { text, setText, pending, onSubmit } = useBalance();

  return (
    <form
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-end'
    >
      <label className='flex flex-col gap-1'>
        <span className='bb-kicker'>Balance</span>
        <input
          type='number'
          step='0.01'
          value={text}
          aria-busy={pending}
          data-pending={pending ? 'true' : undefined}
          onChange={(event) => setText(event.target.value)}
          className='bb-field w-full bg-[var(--bb-surface-2)] data-[pending=true]:opacity-70 sm:w-36'
        />
      </label>
      <button
        type='submit'
        className='bb-ghost data-[pending=true]:opacity-70'
        aria-busy={pending}
        data-pending={pending ? 'true' : undefined}
      >
        Save
      </button>
    </form>
  );
}
