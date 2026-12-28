import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import {
  ONBOARDING_DONE_COOKIE,
  isOnboardingDoneForUser,
  onboardingDoneCookieOptions,
  onboardingDoneCookieValue,
} from '@/lib/onboarding/onboardingCookie'

const PWA_PATHS = new Set(['/manifest.webmanifest', '/sw.js', '/offline'])

function isPwaPath(pathname: string) {
  if (PWA_PATHS.has(pathname)) return true
  if (pathname.startsWith('/icons/')) return true
  if (pathname.startsWith('/offline/')) return true
  return false
}

function isPublicAgentPath(pathname: string) {
  if (pathname.startsWith('/api/mcp')) return true
  if (pathname === '/mcp' || pathname.startsWith('/mcp/')) return true
  if (pathname.startsWith('/api/oauth')) return true
  if (pathname.startsWith('/.well-known/')) return true
  if (pathname.startsWith('/oauth/authorize')) return true
  return false
}

export async function updateSession(request: NextRequest) {
  // The manifest, service worker, icons, and offline page must load
  // before anyone is signed in. Skip the session lookup entirely.
  if (isPwaPath(request.nextUrl.pathname)) {
    return NextResponse.next({ request })
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: Do not remove getClaims(). Calling it refreshes a session that
  // is about to expire and writes the new cookies through setAll above.
  // Asymmetric signing keys are verified locally. A legacy HS256 token falls
  // back to the Auth server. This result is only used for redirects. Pages
  // and actions that decide which data to load still call getUser().

  // A hand-edited cookie can throw (missing exp, or a payload that is not
  // JSON) instead of returning an auth error. Treat that as signed out so
  // the welcome redirect still runs.
  let claims = null
  try {
    const { data } = await supabase.auth.getClaims()
    claims = data?.claims ?? null
  } catch {
    claims = null
  }

  const pathname = request.nextUrl.pathname
  const userId = typeof claims?.sub === 'string' ? claims.sub : null

  const onboardingCookieDone =
    userId &&
    isOnboardingDoneForUser(
      request.cookies.get(ONBOARDING_DONE_COOKIE)?.value,
      userId,
    )

  if (
    userId &&
    !onboardingCookieDone &&
    !pathname.startsWith('/onboarding') &&
    !pathname.startsWith('/activity') &&
    !pathname.startsWith('/login') &&
    !pathname.startsWith('/auth') &&
    !pathname.startsWith('/docs') &&
    !pathname.startsWith('/faq') &&
    !pathname.startsWith('/agents') &&
    !pathname.startsWith('/compare') &&
    !pathname.startsWith('/use-with-chatgpt') &&
    !pathname.startsWith('/use-with-claude') &&
    !pathname.startsWith('/use-with-grok') &&
    !pathname.startsWith('/api/v1') &&
    !pathname.startsWith('/llms.txt') &&
    !pathname.startsWith('/llms-full.txt') &&
    !pathname.startsWith('/opengraph-image') &&
    !pathname.startsWith('/twitter-image') &&
    !pathname.startsWith('/oauth') &&
    !isPublicAgentPath(pathname)
  ) {
    const { data: profile } = await supabase
      .from('users')
      .select('onboarding_completed_at')
      .eq('id', userId)
      .maybeSingle()

    if (profile?.onboarding_completed_at) {
      supabaseResponse.cookies.set(
        ONBOARDING_DONE_COOKIE,
        onboardingDoneCookieValue(userId),
        onboardingDoneCookieOptions(),
      )
    } else if (profile && !profile.onboarding_completed_at) {
      const url = request.nextUrl.clone()
      url.pathname = '/onboarding'
      const redirectResponse = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie)
      })
      return redirectResponse
    }
  }

  if (!claims && request.nextUrl.pathname.startsWith('/oauth/consent')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search)
    const redirectResponse = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return redirectResponse
  }

  if (
    !claims &&
    !request.nextUrl.pathname.startsWith('/login') &&
    !request.nextUrl.pathname.startsWith('/auth') &&
    !request.nextUrl.pathname.startsWith('/welcome') &&
    !request.nextUrl.pathname.startsWith('/sign-up') &&
    !request.nextUrl.pathname.startsWith('/verify-email') &&
    !request.nextUrl.pathname.startsWith('/reset-password') &&
    !request.nextUrl.pathname.startsWith('/privacy') &&
    !request.nextUrl.pathname.startsWith('/support') &&
    !request.nextUrl.pathname.startsWith('/docs') &&
    !request.nextUrl.pathname.startsWith('/faq') &&
    !request.nextUrl.pathname.startsWith('/agents') &&
    !request.nextUrl.pathname.startsWith('/compare') &&
    !request.nextUrl.pathname.startsWith('/use-with-chatgpt') &&
    !request.nextUrl.pathname.startsWith('/use-with-claude') &&
    !request.nextUrl.pathname.startsWith('/use-with-grok') &&
    !request.nextUrl.pathname.startsWith('/api/v1') &&
    !request.nextUrl.pathname.startsWith('/llms.txt') &&
    !request.nextUrl.pathname.startsWith('/llms-full.txt') &&
    !request.nextUrl.pathname.startsWith('/opengraph-image') &&
    !request.nextUrl.pathname.startsWith('/twitter-image') &&
    !isPublicAgentPath(request.nextUrl.pathname)
  ) {
    // no session, potentially respond by redirecting the user to the welcome page
    const url = request.nextUrl.clone()
    url.pathname = '/welcome'
    const redirectResponse = NextResponse.redirect(url)
    // A failed refresh may have cleared the session cookies. Copy them onto
    // the redirect or the browser keeps the stale cookie.
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie)
    })
    return redirectResponse
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse
}