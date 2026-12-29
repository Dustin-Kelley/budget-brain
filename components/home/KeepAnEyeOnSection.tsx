'use client';

import Link from 'next/link';
import { SpendBar } from '@/components/bb/SpendBar';
import { buildKeepAnEyeOnItems } from '@/lib/budget/keepAnEyeOn';
import { formatCurrency } from '@/lib/ledger/constants';
import { withMonth } from '@/lib/budget/month';
import type { BudgetMonth } from '@/lib/budget/types';

export function KeepAnEyeOnSection({ budget }: { budget: BudgetMonth }) {
  const items = buildKeepAnEyeOnItems(budget);
  if (items.length === 0) return null;

  const planHref = withMonth('/plan', budget.monthParam);

  return (
    <div
      className='flex flex-col gap-2'
      data-testid='keep-an-eye-on'
    >
      <h2 className='mx-1 text-[16px] font-bold text-[var(--bb-text)]'>
        Keep an eye on
      </h2>
      <div className='-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        <div className='flex gap-3'>
          {items.map((item) => {
            const over = item.remaining < -0.004;
            let amountLabel = formatCurrency(item.remaining);
            if (over) {
              amountLabel = formatCurrency(Math.abs(item.remaining));
            }
            let sublabel = 'left';
            if (over) sublabel = 'over';

            return (
              <Link
                key={item.id}
                href={planHref}
                className='bb-card flex w-[140px] shrink-0 flex-col items-start gap-2.5 rounded-[20px] p-3.5 text-left no-underline transition-[transform,opacity] duration-150 ease-out hover:opacity-95 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100'
              >
                <span className='w-full truncate text-[13px] font-semibold text-[var(--bb-text)]'>
                  {item.name}
                </span>
                <span
                  className={
                    over
                      ? 'text-[19px] font-bold tabular-nums text-[var(--bb-bad-text)]'
                      : 'text-[19px] font-bold tabular-nums text-[var(--bb-text)]'
                  }
                >
                  {amountLabel}
                </span>
                <span className='-mt-2 text-[11px] font-medium text-[var(--bb-sub)]'>
                  {sublabel}
                </span>
                <SpendBar
                  name={item.name}
                  planned={item.planned}
                  spent={item.spent}
                  color={item.color}
                  className='pointer-events-none'
                />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}