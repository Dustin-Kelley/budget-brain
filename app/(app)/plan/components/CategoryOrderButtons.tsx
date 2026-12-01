'use client';

import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CategoryOrderButtons({
  name,
  index,
  count,
  upDisabled,
  downDisabled,
  onMove,
}: {
  name: string;
  index: number;
  count: number;
  upDisabled?: boolean;
  downDisabled?: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  const first = index === 0 || Boolean(upDisabled);
  const last = index === count - 1 || Boolean(downDisabled);

  return (
    <div
      className='flex shrink-0 items-center gap-1'
      role='group'
      aria-label={`Reorder ${name}`}
    >
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Move ${name} up`}
        disabled={first}
        onClick={() => onMove(index, -1)}
      >
        <ChevronUp aria-hidden />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Move ${name} down`}
        disabled={last}
        onClick={() => onMove(index, 1)}
      >
        <ChevronDown aria-hidden />
      </Button>
    </div>
  );
}
