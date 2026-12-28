import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest } from 'next/server';

import { createClient } from '@/utils/supabase/server';
import { clearColorThemeCookie } from '@/app/queries/colorThemeCookie';
import { registerCurrentUserWithHousehold } from '@/lib/household/registerUser';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { OAUTH_NEXT_COOKIE, safeOAuthReturnPath } from '@/lib/oauth/redirect';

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

  const { error, data } = await supabase.auth.verifyOtp({
    type: 'email',
    token_hash,
  });

  if (error) {
    console.error('Verification failed:', error);
    return redirect('/error');
  }

  if (data.user?.id) {
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle();

    if (!existingUser) {
      const { error: registerError } = await registerCurrentUserWithHousehold(
        supabase,
      );
      if (registerError) {
        console.error('Register household error:', registerError);
        return redirect('/error');
      }
    }
  }

  if (data.user?.id) {
    await clearColorThemeCookie();
  }

  // If we get here, verification was successful
  const cookieStore = await cookies();
  const nextPath = safeOAuthReturnPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value);
  cookieStore.set(OAUTH_NEXT_COOKIE, '', { path: '/', maxAge: 0 });
  return redirect(nextPath ?? '/');
}
