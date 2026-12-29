'use client';

import { formatCurrency } from '@/lib/ledger/constants';
import type { BudgetMonth } from '@/lib/budget/types';

export function BudgetIncomeCard({
  budget,
  total,
}: {
  budget: BudgetMonth;
  total: number;
}) {
  return (
    <section className='bb-top-card px-5 py-5'>
      <div className='flex min-h-8 items-center justify-between gap-3'>
        <h2 className='m-0 text-[17px] font-bold'>Income</h2>
        <span className='text-[13px] font-semibold text-[var(--bb-dim)] tabular-nums'>
          {formatCurrency(total)}
        </span>
      </div>
      {budget.income.length === 0 ? (
        <p className='mt-2 text-[13px] text-[var(--bb-sub)]'>
          Add each paycheck you expect this month.
        </p>
      ) : (
        <ul className='mt-1'>
          {budget.income.map((row) => (
            <li
              key={row.id}
              className='flex min-h-14 items-center gap-3 border-b border-[var(--bb-line-2)] last:border-b-0'
            >
              <span
                className='size-2.5 flex-none rounded-full bg-[var(--bb-dim)]'
                aria-hidden
              />
              <span className='min-w-0 flex-1 font-semibold'>{row.name}</span>
              <b className='shrink-0 font-bold text-[var(--bb-text)] tabular-nums'>
                {formatCurrency(row.amount)}
              </b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}