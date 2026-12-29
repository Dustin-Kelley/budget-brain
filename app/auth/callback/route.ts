import { type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

import { createClient } from '@/utils/supabase/server';
import { ensureAppUserAfterAuth } from '@/lib/auth/completeSignIn';
import {
  authCallbackFailureFromSearchParams,
  loginPathWithAuthError,
  resolvePostAuthRedirectPath,
} from '@/lib/auth/authCallback';
import { OAUTH_NEXT_COOKIE } from '@/lib/oauth/redirect';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const failure = authCallbackFailureFromSearchParams(searchParams, {
    hasCode: Boolean(code),
  });

  const cookieStore = await cookies();
  const oauthNext = cookieStore.get(OAUTH_NEXT_COOKIE)?.value ?? null;

  if (failure) {
    return redirect(loginPathWithAuthError(failure, oauthNext));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code!);

  if (error) {
    console.error('Google OAuth code exchange failed:', error);
    return redirect(loginPathWithAuthError('exchange_failed', oauthNext));
  }

  const { error: profileError } = await ensureAppUserAfterAuth(supabase);
  if (profileError) {
    console.error('Post Google sign-in profile setup failed:', profileError);
    return redirect(loginPathWithAuthError('exchange_failed', oauthNext));
  }

  revalidatePath('/', 'layout');
  const nextPath = resolvePostAuthRedirectPath(null, oauthNext);
  cookieStore.set(OAUTH_NEXT_COOKIE, '', { path: '/', maxAge: 0 });
  return redirect(nextPath);
}
