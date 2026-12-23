'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wordmark } from '@/components/ui/wordmark';
import { MonthStepper } from './MonthStepper';
import { UserAvatar } from './UserAvatar';
import { screenTitle, type NavMode } from './nav';
import { TopNav } from './TopNav';

/**
 * Sticky app header. In top-bar mode it carries the brand and, from the md
 * breakpoint up, the tab nav. Phones use the bottom bar instead, so this row
 * stays a single line: brand, month, and settings.
 */
export function AppHeader({
  mode,
  initial,
  imageUrl,
}: {
  mode: NavMode;
  initial: string;
  imageUrl?: string | null;
}) {
  const pathname = usePathname();
  const isTop = mode === 'top';

  return (
    <header className='bb-header sticky top-0 z-20 flex min-h-14 flex-none flex-nowrap items-center gap-2 border-b border-[var(--bb-line)] bg-[var(--bb-bg)]/95 backdrop-blur-md'>
      {isTop ? (
        <div className='flex min-w-0 flex-1 items-center gap-3 md:gap-[18px]'>
          <Link
            href='/'
            aria-label='Budget Brain'
            className='flex min-w-0 items-center gap-2.5 text-[var(--bb-text)] hover:text-[var(--bb-text)]'
          >
            <Wordmark
              iconSize={32}
              className='min-w-0 text-[var(--bb-text)]'
              textClassName='hidden truncate text-[15.5px] font-semibold tracking-[-0.035em] sm:inline'
            />
          </Link>
          <TopNav />
        </div>
      ) : (
        <span className='min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.01em]'>
          {screenTitle(pathname)}
        </span>
      )}

      <div className='ml-auto flex min-w-0 shrink items-center gap-2 md:gap-5'>
        <Suspense
          fallback={
            <span className='h-10 w-[148px] rounded-full bg-[var(--bb-surface-2)] md:h-8 md:w-[168px]' />
          }
        >
          <MonthStepper />
        </Suspense>
        <Link
          href='/settings'
          className={`bb-avatar-link rounded-full ${isTop ? '' : 'md:hidden'}`}
          aria-label='Settings'
        >
          <UserAvatar
            initial={initial}
            imageUrl={imageUrl}
            className='size-11 md:size-8 md:text-[12px]'
          />
        </Link>
      </div>
    </header>
  );
}
