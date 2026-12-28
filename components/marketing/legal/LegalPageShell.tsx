import type { ReactNode } from 'react';
import Link from 'next/link';

import { Wordmark } from '@/components/ui/wordmark';
import { LegalFooterLinks } from './LegalFooterLinks';
import '../landing.css';

type LegalPageShellProps = {
  variant?: 'landing';
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
};

export function LegalPageShell({
  variant = 'landing',
  title,
  subtitle,
  children,
}: LegalPageShellProps) {
  if (variant !== 'landing') {
    throw new Error('LegalPageShell only supports the landing variant');
  }

  return (
    <div className='bb-landing flex min-h-[100dvh] flex-col pb-[env(safe-area-inset-bottom,0px)]'>
      <header className='bb-safe-top sticky top-0 z-50 border-b border-[var(--landing-border)] bg-[color-mix(in_srgb,var(--landing-bg)_92%,transparent)] backdrop-blur-md'>
        <div className='landing-shell flex h-14 items-center md:h-16'>
          <Link href='/welcome' className='text-[var(--landing-text)] hover:no-underline'>
            <Wordmark
              iconSize={28}
              className='text-[var(--landing-text)]'
              textClassName='text-[15px] font-semibold tracking-[-0.035em] md:text-[16px]'
            />
          </Link>
        </div>
      </header>

      <main className='landing-shell flex-1 py-12 md:py-16'>
        <div className='mx-auto max-w-3xl'>
          <h1 className='landing-h2 !text-[clamp(1.75rem,4vw,2.5rem)]'>{title}</h1>
          {subtitle ? (
            <div className='mt-3 text-sm text-[var(--landing-dim)]'>{subtitle}</div>
          ) : null}
          <div className='mt-10 space-y-10 text-[var(--landing-sub)] leading-relaxed'>{children}</div>
        </div>
      </main>

      <footer className='bb-safe-bottom border-t border-[var(--landing-border)]'>
        <div className='landing-shell flex flex-col items-center justify-between gap-4 py-6 sm:flex-row'>
          <p className='text-xs text-[var(--landing-dim)]'>
            &copy; {new Date().getFullYear()} Budget Brain
          </p>
          <LegalFooterLinks />
        </div>
      </footer>
    </div>
  );
}
