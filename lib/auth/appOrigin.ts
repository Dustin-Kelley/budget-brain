import { headers } from 'next/headers';

export function appOriginFromEnv() {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  if (configured) return configured;
  return 'http://localhost:3000';
}

/** Server-only: prefer the request Origin header for OAuth redirects. */
export async function resolveAppOrigin() {
  const headerList = await headers();
  const origin = headerList.get('origin')?.trim().replace(/\/$/, '');
  if (origin) return origin;
  return appOriginFromEnv();
}
