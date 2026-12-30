import type { ReactNode } from 'react';
import Link from 'next/link';
import { Wordmark } from '@/components/ui/wordmark';

export function PublicPageHeader() {
  return (
    <header className='bb-safe-top sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-lg'>
      <div className='container flex h-16 items-center justify-between gap-4 px-4 md:px-6'>
        <Link
          href='/welcome'
          className='text-[var(--bb-text)] hover:no-underline'
        >
          <Wordmark iconSize={28} />
        </Link>
        <nav className='flex items-center gap-3 text-xs sm:gap-4 sm:text-sm'>
          <Link
            href='/help'
            className='text-muted-foreground transition-colors hover:text-foreground'
          >
            Help
          </Link>
          <Link
            href='/login'
            className='bb-accent-cta rounded-[10px] bg-[var(--bb-accent)] px-3 py-1.5 font-medium transition-[transform,opacity] duration-150 ease-out active:scale-[0.97] hover:opacity-90'
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicPageFooter() {
  return (
    <footer className='bb-safe-bottom w-full border-t'>
      <div className='container flex flex-col items-center justify-between gap-4 px-4 py-6 md:px-6 sm:flex-row'>
        <p className='text-xs text-muted-foreground'>
          &copy; {new Date().getFullYear()} Budget Brain. All rights reserved.
        </p>
        <PublicFooterLinks className='text-xs' />
      </div>
    </footer>
  );
}

export function PublicFooterLinks({
  className,
  linkClassName,
}: {
  className?: string;
  linkClassName?: string;
}) {
  const linkClass =
    linkClassName ??
    `text-muted-foreground transition-colors hover:text-foreground ${className ?? ''}`;
  return (
    <div className='flex flex-wrap justify-center gap-x-4 gap-y-2 sm:justify-end'>
      <Link href='/help' className={linkClass}>
        Help center
      </Link>
      <Link href='/security' className={linkClass}>
        Security
      </Link>
      <Link href='/docs' className={linkClass}>
        Connect your agent
      </Link>
      <Link href='/docs/api' className={linkClass}>
        API reference
      </Link>
      <Link href='/changelog' className={linkClass}>
        Changelog
      </Link>
      <Link href='/privacy' className={linkClass}>
        Privacy
      </Link>
      <Link href='/support' className={linkClass}>
        Support
      </Link>
    </div>
  );
}

export function PublicPageLayout({ children }: { children: ReactNode }) {
  return (
    <div className='flex min-h-[100dvh] flex-col pb-[env(safe-area-inset-bottom,0px)]'>
      <PublicPageHeader />
      {children}
      <PublicPageFooter />
    </div>
  );
}