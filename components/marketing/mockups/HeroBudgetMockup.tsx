import type { CSSProperties } from 'react';

import { DEFAULT_BUDGET_GROUPS } from '@/lib/budget/defaults';
import { resolveCategoryColor } from '@/lib/category-colors';

import { MockSpendBar } from './shared';

const foodGroupIndex = DEFAULT_BUDGET_GROUPS.findIndex((group) => group.name === 'Food');
const foodCategoryColor = resolveCategoryColor(
  null,
  foodGroupIndex >= 0 ? foodGroupIndex : 4,
);

/** Compact budget card for the landing hero — shows Groceries updated after agent log. */

export function HeroBudgetMockup({ className = '' }: { className?: string }) {
  return (
    <div
      className={`landing-mock landing-reveal landing-reveal-delayed overflow-hidden rounded-xl border border-[var(--landing-border)] bg-[var(--mock-bg)] shadow-[0_20px_48px_rgba(0,0,0,0.14)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.5)] ${className}`}
      aria-hidden
    >
      <div
        className='flex items-center justify-between border-b px-3 py-2.5'
        style={{ borderColor: 'var(--mock-line)' }}
      >
        <span className='text-[11px] font-semibold'>December budget</span>
        <span className='text-[10px]' style={{ color: 'var(--mock-sub)' }}>
          Updated just now
        </span>
      </div>
      <div className='p-3'>
        <div
          className='mb-3 flex items-center justify-between rounded-lg border p-2.5'
          style={{ borderColor: 'var(--mock-line)' }}
        >
          <div>
            <p className='text-[11px] font-semibold'>$356 left to budget</p>
            <p className='text-[10px]' style={{ color: 'var(--mock-sub)' }}>
              $5,844 of $6,200 assigned
            </p>
          </div>
          <span
            className='rounded-full px-2.5 py-1 text-[9px] font-medium text-white'
            style={{ background: 'var(--mock-indigo)' }}
          >
            Plan
          </span>
        </div>
        <div
          className='rounded-lg border p-2.5 landing-hero-grocery-pulse'
          style={
            {
              borderColor: 'var(--landing-border)',
              '--landing-food-cat': foodCategoryColor,
            } as CSSProperties
          }
        >
          <div className='mb-2 flex items-center gap-1.5 text-[10px] font-semibold'>
            <span className='size-2 rounded-sm' style={{ background: foodCategoryColor }} />
            <span className='flex-1'>Food</span>
            <span>$714.00 spent</span>
          </div>
          <div className='border-t pt-2' style={{ borderColor: 'var(--mock-line)' }}>
            <div className='flex justify-between text-[10px]'>
              <span style={{ color: 'var(--mock-sub)' }}>Groceries</span>
              <span className='font-medium text-[var(--mock-text)]'>$714.00</span>
            </div>
            <p className='mt-1 text-[9px]' style={{ color: 'var(--mock-good)' }}>
              +$64 Costco · filed in December
            </p>
            <MockSpendBar pct={88} color={foodCategoryColor} />
          </div>
        </div>
      </div>
    </div>
  );
}