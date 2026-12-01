import { type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next (static files, image optimizer, and other Next internals)
     * - favicon.ico
     * - the web manifest, service worker, icons, and the offline page
     * - public images and other static files
     */
    '/((?!_next/|favicon.ico|sw\\.js|manifest\\.webmanifest|offline|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|avif|webmanifest|txt|xml|woff2?)$).*)',
  ],
}