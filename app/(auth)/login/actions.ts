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
import { registerCurrentUserWithHousehold } from '@/lib/household/registerUser'
import { OAUTH_NEXT_COOKIE, safeOAuthReturnPath } from '@/lib/oauth/redirect'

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

  // Check if user record exists in our users table
  if (data.user) {
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('id', data.user.id)
      .single()

    if (!existingUser) {
      const { error: registerError } = await registerCurrentUserWithHousehold(
        supabase,
      )
      if (registerError) {
        return { error: registerError }
      }
    }
  }

  if (data.user) {
    await clearColorThemeCookie()
  }

  revalidatePath('/', 'layout')
  const cookieStore = await cookies()
  const nextPath =
    safeOAuthReturnPath(next) ??
    safeOAuthReturnPath(cookieStore.get(OAUTH_NEXT_COOKIE)?.value)
  cookieStore.set(OAUTH_NEXT_COOKIE, '', { path: '/', maxAge: 0 })
  redirect(nextPath ?? '/')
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
