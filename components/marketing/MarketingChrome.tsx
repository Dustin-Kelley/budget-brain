import type { ReactNode } from 'react';
import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';

import './landing.css';

const NAV_LINKS = [
  { href: '/faq', label: 'FAQ' },
  { href: '/agents', label: 'Agents' },
  { href: '/compare', label: 'Compare' },
  { href: '/docs', label: 'Connect' },
] as const;

export function MarketingChrome({
  children,
  active,
}: {
  children: ReactNode;
  active?: string;
}) {
  return (
    <div className='bb-landing flex min-h-[100svh] flex-col'>
      <header className='bb-safe-top sticky top-0 z-50 border-b border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-bg)_92%,transparent)] backdrop-blur-md'>
        <div className='landing-shell flex h-14 items-center justify-between gap-3 md:h-16'>
          <Link
            href='/welcome'
            className='text-[var(--landing-text)] hover:no-underline'
          >
            <Wordmark
              iconSize={28}
              className='text-[var(--landing-text)]'
              textClassName='text-[15px] font-semibold tracking-[-0.035em] md:text-[16px]'
            />
          </Link>
          <nav
            className='flex items-center gap-3 md:gap-4'
            aria-label='Public pages'
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                active === link.href ||
                (link.href === '/compare' && Boolean(active?.startsWith('/compare')));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    isActive
                      ? 'landing-docs-nav-active hidden text-sm md:inline'
                      : 'landing-link hidden text-sm md:inline'
                  }
                  aria-current={isActive ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link href='/faq' className='landing-link text-sm md:hidden'>
              FAQ
            </Link>
            <Link href='/login' className='landing-btn-outline' data-slot='button'>
              Sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className='flex-1'>{children}</main>
      <MarketingFooter />
    </div>
  );
}

export function MarketingFooter() {
  return (
    <footer className='bb-safe-bottom border-t border-[var(--landing-border)]'>
      <div className='landing-shell flex flex-col items-center justify-between gap-4 py-6 sm:flex-row'>
        <p className='text-xs text-[var(--landing-dim)]'>
          &copy; {new Date().getFullYear()} Budget Brain
        </p>
        <MarketingFooterLinks />
      </div>
    </footer>
  );
}

export function MarketingFooterLinks() {
  return (
    <div className='flex flex-wrap justify-center gap-4 sm:justify-end'>
      <Link href='/faq' className='landing-link text-xs'>
        FAQ
      </Link>
      <Link href='/agents' className='landing-link text-xs'>
        Agents
      </Link>
      <Link href='/compare' className='landing-link text-xs'>
        Compare apps
      </Link>
      <Link href='/docs' className='landing-link text-xs'>
        Connect your agent
      </Link>
      <Link href='/docs/api' className='landing-link text-xs'>
        API reference
      </Link>
      <Link href='/privacy' className='landing-link text-xs'>
        <span className='hidden sm:inline'>Privacy Policy</span>
        <span className='sm:hidden'>Privacy</span>
      </Link>
      <Link href='/support' className='landing-link text-xs'>
        Support
      </Link>
    </div>
  );
}
