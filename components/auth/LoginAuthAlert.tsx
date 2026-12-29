'use client';

import { authCallbackFailureMessage, parseLoginAuthErrorParam } from '@/lib/auth/authCallback';

export function LoginAuthAlert({ authError }: { authError?: string | null }) {
  const code = parseLoginAuthErrorParam(authError);
  if (!code) return null;

  return (
    <div
      role='alert'
      className='mb-4 rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-left text-sm leading-relaxed text-[var(--bb-text)]'
    >
      {authCallbackFailureMessage(code)}
    </div>
  );
}
