'use client';

import { LoginForm } from '@/app/(auth)/components/LoginForm';

/** Side-by-side login fixtures for OAuth UI captures (dev preview only). */
export function OAuthLoginCompare({ googleAuthEnabled = false }: { googleAuthEnabled?: boolean }) {
  return (
    <div className='grid items-start gap-8 lg:grid-cols-2'>
      <div>
        <p className='bb-kicker mb-3 text-center'>Default login</p>
        <LoginForm className='w-full' googleAuthEnabled={googleAuthEnabled} />
      </div>
      <div>
        <p className='bb-kicker mb-3 text-center'>Connect flow</p>
        <LoginForm
          className='w-full'
          googleAuthEnabled={googleAuthEnabled}
          oauthConnect={{ kind: 'named', appName: 'Cursor' }}
        />
      </div>
    </div>
  );
}