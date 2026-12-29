/** When true, LoginForm shows Continue with Google (requires Supabase Google provider). */
export function isGoogleAuthEnabled() {
  return process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true';
}
