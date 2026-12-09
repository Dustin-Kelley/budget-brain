'use server'

import { revalidatePath } from 'next/cache'

import { revalidateAuthenticatedApp } from '@/app/mutations/revalidateAppPaths'
import { redirect } from 'next/navigation'

import { createClient } from '@/utils/supabase/server'
import { clearColorThemeCookie } from '@/app/queries/colorThemeCookie'
import { syncColorThemeCookieFromAccount } from '@/app/queries/syncColorTheme'
import { registerCurrentUserWithHousehold } from '@/lib/household/registerUser'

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

export async function verifyOtp(email: string, token: string) {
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
    await syncColorThemeCookieFromAccount(data.user.id)
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  await clearColorThemeCookie()
  revalidateAuthenticatedApp()
  redirect('/welcome')
}
