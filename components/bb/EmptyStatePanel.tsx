import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function EmptyStatePanel({
  testId,
  topBar,
  icon,
  title,
  body,
  actions,
  iconTone = 'muted',
}: {
  testId?: string;
  topBar?: boolean;
  icon: ReactNode;
  title: string;
  body: string;
  actions: ReactNode;
  iconTone?: 'muted' | 'success';
}) {
  return (
    <section
      data-testid={testId}
      className={cn(
        'flex min-h-[min(560px,70vh)] w-full flex-col items-center justify-center px-6 py-12 text-center sm:px-12',
        topBar ? 'bb-top-card' : 'bb-card',
      )}
    >
      <div
        className={cn(
          'flex h-20 w-20 items-center justify-center rounded-full',
          iconTone === 'success'
            ? 'bg-[var(--bb-good-tint)] text-[var(--bb-good-text)]'
            : 'bg-[var(--bb-surface-3)] text-[var(--bb-sub)]',
        )}
      >
        {icon}
      </div>
      <h2 className='mt-5 text-[22px] font-bold tracking-[-0.01em] text-[var(--bb-text)]'>
        {title}
      </h2>
      <p className='mt-2 max-w-[300px] text-[15px] leading-normal text-[var(--bb-sub)]'>
        {body}
      </p>
      <div className='mt-6 flex flex-wrap items-center justify-center gap-2.5'>
        {actions}
      </div>
    </section>
  );
}

export function emptyStateButtonClass(primary: boolean) {
  if (primary) {
    return 'bb-solid inline-flex h-12 min-w-[9rem] items-center justify-center px-6 text-[15px] font-bold';
  }
  return 'bb-ghost inline-flex h-12 min-w-[9rem] items-center justify-center px-6 text-[15px] font-bold';
}