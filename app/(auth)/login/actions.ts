'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'

import { revalidateAuthenticatedApp } from '@/app/mutations/revalidateAppPaths'
import {
  ONBOARDING_DONE_COOKIE,
  clearOnboardingDoneCookieOptions,
} from '@/lib/onboarding/onboardingCookie'
import { redirect } from 'next/navigation'

import { createClient } from '@/utils/supabase/server'
import { clearColorThemeCookie } from '@/app/queries/colorThemeCookie'
import { googleOAuthRedirectTo, resolvePostAuthRedirectPath } from '@/lib/auth/authCallback'
import { resolveAppOrigin } from '@/lib/auth/appOrigin'
import { isGoogleAuthEnabled } from '@/lib/auth/googleAuthEnabled'
import { ensureAppUserAfterAuth } from '@/lib/auth/completeSignIn'
import {
  OAUTH_NEXT_COOKIE,
  oauthNextCookieOptions,
  safeOAuthReturnPath,
} from '@/lib/oauth/redirect'

export async function signInWithGoogle(next?: string | null) {
  if (!isGoogleAuthEnabled()) {
    return { error: 'Google sign-in is not available right now.' }
  }

  const supabase = await createClient()
  const origin = await resolveAppOrigin()
  const cookieStore = await cookies()
  const nextPath =
    safeOAuthReturnPath(next) ??
    safeOAuthReturnPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value)

  if (nextPath) {
    cookieStore.set(OAUTH_NEXT_COOKIE, nextPath, oauthNextCookieOptions())
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: googleOAuthRedirectTo(origin),
      skipBrowserRedirect: true,
    },
  })

  if (error || !data.url) {
    return { error: error?.message ?? 'Could not start Google sign-in.' }
  }

  redirect(data.url)
}

export async function sendOtp(email: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
    },
  })

  if (error) {
    return { error: error.message }
  }

  return { error: null }
}

export async function verifyOtp(email: string, token: string, next?: string | null) {
  const supabase = await createClient()

  const { error, data } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  })

  if (error) {
    return { error: error.message }
  }

  if (data.user) {
    const { error: profileError } = await ensureAppUserAfterAuth(supabase)
    if (profileError) {
      return { error: profileError }
    }
  }

  revalidatePath('/', 'layout')
  const cookieStore = await cookies()
  const nextPath = resolvePostAuthRedirectPath(
    next,
    cookieStore.get(OAUTH_NEXT_COOKIE)?.value,
  )
  cookieStore.set(OAUTH_NEXT_COOKIE, '', { path: '/', maxAge: 0 })
  redirect(nextPath)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  await clearColorThemeCookie()
  const cookieStore = await cookies()
  cookieStore.set(ONBOARDING_DONE_COOKIE, '', clearOnboardingDoneCookieOptions())
  revalidateAuthenticatedApp()
  redirect('/welcome')
}
