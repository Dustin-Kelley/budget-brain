'use client';

import type { BudgetView } from '@/lib/budget/types';
import { SlidingSegment } from '@/components/bb/SlidingSegment';

const OPTIONS = [
  { id: 'planned' as const, label: 'Planned' },
  { id: 'spent' as const, label: 'Spent' },
  { id: 'remaining' as const, label: 'Remaining' },
];

export function BudgetViewSegment({
  value,
  onChange,
}: {
  value: BudgetView;
  onChange: (view: BudgetView) => void;
}) {
  return (
    <SlidingSegment
      options={OPTIONS}
      value={value}
      onChange={onChange}
      ariaLabel='Show amounts as'
      testId='budget-view-segment'
    />
  );
}