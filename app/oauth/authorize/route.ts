import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { resolveDatabaseUrl } from '@/lib/api/db';
import { normalizeScopes, DEFAULT_API_SCOPES } from '@/lib/api/scopes';
import { getOAuthClientByClientId, redirectUriAllowed } from '@/lib/oauth/store';
import {
  OAUTH_NEXT_COOKIE,
  oauthNextCookieOptions,
  safeOAuthReturnPath,
} from '@/lib/oauth/redirect';
import { mcpResourceIdentifier } from '@/lib/oauth/config';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const clientId = url.searchParams.get('client_id');
  const redirectUri = url.searchParams.get('redirect_uri');
  const responseType = url.searchParams.get('response_type');
  const scope = url.searchParams.get('scope');
  const state = url.searchParams.get('state');
  const codeChallenge = url.searchParams.get('code_challenge');
  const codeChallengeMethod = url.searchParams.get('code_challenge_method');
  const resource = url.searchParams.get('resource');

  if (
    !clientId ||
    !redirectUri ||
    responseType !== 'code' ||
    !codeChallenge ||
    codeChallengeMethod !== 'S256'
  ) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  if (!resolveDatabaseUrl()) {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }

  const client = await getOAuthClientByClientId(clientId);
  if (!client || !redirectUriAllowed(client, redirectUri)) {
    return NextResponse.json({ error: 'invalid_client' }, { status: 400 });
  }

  if (resource) {
    const expected = mcpResourceIdentifier(url.origin);
    if (resource !== expected && resource !== `${url.origin.replace(/\/$/, '')}/mcp`) {
      return NextResponse.json({ error: 'invalid_target' }, { status: 400 });
    }
  }

  const scopeList = scope?.split(' ').filter(Boolean) ?? [...DEFAULT_API_SCOPES, 'profile:read'];
  const normalized = normalizeScopes(scopeList);
  if (!normalized) {
    return NextResponse.json({ error: 'invalid_scope' }, { status: 400 });
  }

  const consent = new URL('/oauth/consent', url.origin);
  consent.searchParams.set('client_id', clientId);
  consent.searchParams.set('redirect_uri', redirectUri);
  consent.searchParams.set('scope', normalized.join(' '));
  if (state) consent.searchParams.set('state', state);
  consent.searchParams.set('code_challenge', codeChallenge);
  consent.searchParams.set('code_challenge_method', codeChallengeMethod);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const login = new URL('/login', url.origin);
    const nextPath = safeOAuthReturnPath(consent.pathname + consent.search);
    if (nextPath) login.searchParams.set('next', nextPath);
    const response = NextResponse.redirect(login);
    if (nextPath) {
      response.cookies.set(OAUTH_NEXT_COOKIE, nextPath, oauthNextCookieOptions());
    }
    return response;
  }

  return NextResponse.redirect(consent);
}