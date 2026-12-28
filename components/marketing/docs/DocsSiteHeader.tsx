import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';

export type DocsNavActive = 'connect' | 'api';

export function DocsSiteHeader({ active }: { active: DocsNavActive }) {
  return (
    <header className='bb-safe-top sticky top-0 z-50 border-b border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-bg)_92%,transparent)] backdrop-blur-md'>
      <div className='landing-shell flex h-14 items-center justify-between md:h-16'>
        <Link href='/welcome' className='text-[var(--landing-text)] hover:no-underline'>
          <Wordmark
            iconSize={28}
            className='text-[var(--landing-text)]'
            textClassName='text-[15px] font-semibold tracking-[-0.035em] md:text-[16px]'
          />
        </Link>
        <nav className='flex items-center gap-2 md:gap-4' aria-label='Documentation'>
          <Link
            href='/docs'
            className={active === 'connect' ? 'landing-docs-nav-active' : 'landing-link text-sm'}
            aria-current={active === 'connect' ? 'page' : undefined}
          >
            Connect
          </Link>
          <Link
            href='/docs/api'
            className={active === 'api' ? 'landing-docs-nav-active' : 'landing-link text-sm'}
            aria-current={active === 'api' ? 'page' : undefined}
          >
            API reference
          </Link>
          <Link href='/faq' className='landing-link hidden text-sm md:inline'>
            FAQ
          </Link>
          <Link href='/login' className='landing-btn-outline' data-slot='button'>
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}