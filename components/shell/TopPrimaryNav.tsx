'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wordmark } from '@/components/ui/wordmark';
import { NAV_ITEMS, isNavActive } from './nav';

/**
 * Full-width primary nav for the top-bar layout (artboards 14–21).
 */
export function TopPrimaryNav({
  userMenu,
}: {
  userMenu: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <nav
      className='bb-topnav hidden w-full md:flex'
      aria-label='Primary'
    >
      <Link
        href='/'
        className='bb-topnav-brand'
        aria-label='Budget Brain'
      >
        <Wordmark
          iconSize={30}
          className='text-[var(--bb-text)]'
          textClassName='text-[15.5px] font-semibold tracking-[-0.035em]'
        />
      </Link>
      {NAV_ITEMS.map((item) => {
        const active = isNavActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            className='bb-topnav-link'
            data-active={active}
            aria-current={active ? 'page' : undefined}
          >
            {item.label}
          </Link>
        );
      })}
      <span className='flex-1' aria-hidden />
      {userMenu}
    </nav>
  );
}