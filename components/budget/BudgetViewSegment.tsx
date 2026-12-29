'use client';

import type { BudgetView } from '@/lib/budget/types';

const OPTIONS: { id: BudgetView; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'spent', label: 'Spent' },
  { id: 'remaining', label: 'Remaining' },
];

export function BudgetViewSegment({
  value,
  onChange,
}: {
  value: BudgetView;
  onChange: (view: BudgetView) => void;
}) {
  return (
    <div
      role='group'
      aria-label='Show amounts as'
      data-testid='budget-view-segment'
      className='bb-budget-view-seg'
    >
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type='button'
          className='bb-budget-view-seg-btn'
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}