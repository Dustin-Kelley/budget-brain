'use client';

import { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { MonthStepper } from './MonthStepper';
import { TopPrimaryNav } from './TopPrimaryNav';
import { UserMenu } from './UserMenu';
import { screenTitle, type NavMode } from './nav';

/**
 * Sticky app header. Top-bar mode uses a full-width primary nav; sidebar mode
 * shows the screen title and month controls only.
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
  const userMenu = (
    <UserMenu
      initial={initial}
      imageUrl={imageUrl}
    />
  );

  if (isTop) {
    return (
      <header className='bb-header bb-header-top sticky top-0 z-20 flex-none border-b border-[var(--bb-line)] bg-[var(--bb-bg)]/95 backdrop-blur-md'>
        <Suspense fallback={null}>
          <TopPrimaryNav userMenu={userMenu} />
        </Suspense>
        <div className='flex min-h-14 items-center justify-between gap-2 px-4 md:hidden'>
          <span className='truncate text-[15px] font-semibold tracking-[-0.01em]'>
            Budget Brain
          </span>
          <div className='flex items-center gap-2'>
            <Suspense
              fallback={
                <span className='h-8 w-[120px] rounded-full bg-[var(--bb-surface-2)]' />
              }
            >
              <MonthStepper />
            </Suspense>
            {userMenu}
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className='bb-header sticky top-0 z-20 flex min-h-14 flex-none flex-nowrap items-center gap-2 border-b border-[var(--bb-line)] bg-[var(--bb-bg)]/95 backdrop-blur-md'>
      <span className='min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.01em]'>
        {screenTitle(pathname)}
      </span>
      <div className='ml-auto flex min-w-0 shrink items-center gap-2 md:gap-5'>
        <Suspense
          fallback={
            <span className='h-10 w-[148px] rounded-full bg-[var(--bb-surface-2)] md:h-8 md:w-[168px]' />
          }
        >
          <MonthStepper />
        </Suspense>
        {userMenu}
      </div>
    </header>
  );
}