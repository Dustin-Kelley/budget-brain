import { Suspense } from 'react';
import { LoginForm } from '../components/LoginForm';
import { Wordmark } from '@/components/ui/wordmark';
import Link from 'next/link';
import { oauthLoginConnectContext } from '@/lib/oauth/loginConnectContext';
import { isGoogleAuthEnabled } from '@/lib/auth/googleAuthEnabled';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const oauthConnect = await oauthLoginConnectContext(params.next);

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
          <LoginForm
            className='w-full'
            oauthConnect={oauthConnect ?? undefined}
            googleAuthEnabled={isGoogleAuthEnabled()}
            authError={params.auth_error}
          />
        </Suspense>
      </div>
    </div>
  );
}