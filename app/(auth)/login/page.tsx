import { Suspense } from 'react';
import { LoginForm } from '../components/LoginForm';
import { Wordmark } from '@/components/ui/wordmark';
import { pageMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';

export const metadata = pageMetadata({
  title: 'Sign in',
  description: 'Sign in to Budget Brain with your email.',
  path: '/login',
  index: false,
});

export default function Page() {
  return (
    <div className='bb-safe-screen flex min-h-svh flex-col items-center justify-center'>
      <div className='flex w-full max-w-md flex-col items-center gap-8'>
        <Link
          href='/welcome'
          className='text-[var(--bb-text)] hover:no-underline'
        >
          <Wordmark
            iconSize={36}
            className='flex-col gap-2 text-[var(--bb-text)]'
            textClassName='text-base font-semibold tracking-[-0.035em]'
          />
        </Link>
        <Suspense fallback={<div className='h-40 w-full' />}>
          <LoginForm className='w-full' />
        </Suspense>
      </div>
    </div>
  );
}