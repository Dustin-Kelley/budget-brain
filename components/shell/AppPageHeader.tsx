'use client';

import { Suspense } from 'react';
import { MonthStepper } from './MonthStepper';
import { useNavMode } from './AppFrame';

export function AppPageHeader({
  title,
  showMonth = true,
  trailing,
}: {
  title: string;
  showMonth?: boolean;
  trailing?: React.ReactNode;
}) {
  const { mode } = useNavMode();

  return (
    <header className='bb-page-header mb-3 flex min-h-14 flex-wrap items-center justify-between gap-3'>
      <h1 className='bb-page-title'>{title}</h1>
      <div className='flex shrink-0 items-center gap-3'>
        {trailing}
        {showMonth && mode === 'top' ? (
          <Suspense
            fallback={
              <span className='inline-block h-8 w-[168px] rounded-full bg-[var(--bb-surface-2)]' />
            }
          >
            <MonthStepper />
          </Suspense>
        ) : null}
      </div>
    </header>
  );
}