import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest } from 'next/server';

import { createClient } from '@/utils/supabase/server';
import { ensureAppUserAfterAuth } from '@/lib/auth/completeSignIn';
import { resolvePostAuthRedirectPath } from '@/lib/auth/authCallback';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { OAUTH_NEXT_COOKIE } from '@/lib/oauth/redirect';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  console.log('Verification attempt:', {
    token_hash,
    type,
    url: request.url,
  });

  if (!token_hash || !type) {
    console.log('Missing required parameters');
    return redirect('/error');
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.verifyOtp({
    type: 'email',
    token_hash,
  });

  if (error) {
    console.error('Verification failed:', error);
    return redirect('/error');
  }

  const { error: profileError } = await ensureAppUserAfterAuth(supabase);
  if (profileError) {
    console.error('Register household error:', profileError);
    return redirect('/error');
  }

  const cookieStore = await cookies();
  const nextPath = resolvePostAuthRedirectPath(
    null,
    cookieStore.get(OAUTH_NEXT_COOKIE)?.value,
  );
  cookieStore.set(OAUTH_NEXT_COOKIE, '', { path: '/', maxAge: 0 });
  return redirect(nextPath);
}
