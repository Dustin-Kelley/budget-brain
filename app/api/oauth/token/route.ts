import { isMissingMigration } from '@/lib/api/fields';
import { resolveDatabaseUrl } from '@/lib/api/db';
import { ACCESS_TOKEN_TTL } from '@/lib/oauth/metadata';
import {
  exchangeAuthorizationCode,
  getOAuthClientByClientId,
  refreshOAuthTokens,
} from '@/lib/oauth/store';

export const runtime = 'nodejs';

async function parseBody(request: Request) {
  const contentType = request.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await request.json()) as Record<string, string>;
  }
  const text = await request.text();
  const params = new URLSearchParams(text);
  const record: Record<string, string> = {};
  params.forEach((value, key) => {
    record[key] = value;
  });
  return record;
}

export async function POST(request: Request) {
  if (!resolveDatabaseUrl()) {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }

  try {
    const body = await parseBody(request);
    const grantType = body.grant_type;
    if (grantType === 'authorization_code') {
      const clientId = body.client_id;
      const code = body.code;
      const redirectUri = body.redirect_uri;
      const codeVerifier = body.code_verifier;
      if (!clientId || !code || !redirectUri || !codeVerifier) {
        return Response.json({ error: 'invalid_request' }, { status: 400 });
      }
      const client = await getOAuthClientByClientId(clientId);
      if (!client) {
        return Response.json({ error: 'invalid_client' }, { status: 401 });
      }
      const exchanged = await exchangeAuthorizationCode({
        code,
        client,
        redirectUri,
        codeVerifier,
      });
      if (!exchanged.ok) {
        return Response.json({ error: exchanged.error }, { status: 400 });
      }
      return Response.json({
        access_token: exchanged.accessToken,
        token_type: 'Bearer',
        expires_in: exchanged.expiresIn,
        refresh_token: exchanged.refreshToken,
        scope: exchanged.scope,
      });
    }

    if (grantType === 'refresh_token') {
      const refreshToken = body.refresh_token;
      if (!refreshToken) {
        return Response.json({ error: 'invalid_request' }, { status: 400 });
      }
      const refreshed = await refreshOAuthTokens(refreshToken);
      if (!refreshed.ok) {
        return Response.json({ error: refreshed.error }, { status: 400 });
      }
      return Response.json({
        access_token: refreshed.accessToken,
        token_type: 'Bearer',
        expires_in: ACCESS_TOKEN_TTL,
        refresh_token: refreshed.refreshToken,
      });
    }

    return Response.json({ error: 'unsupported_grant_type' }, { status: 400 });
  } catch (error) {
    if (isMissingMigration(error)) {
      return Response.json({ error: 'migration_required' }, { status: 503 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: 'invalid_request' }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: 'server_error' }, { status: 500 });
  }
}