import { hashApiKey } from './keys';
import { lookupApiKey, touchApiKey, type ApiKeyRow } from './db';
import { lookupOAuthAccessToken, touchOAuthConnection } from '@/lib/oauth/store';
import { type ApiScope } from './scopes';

export type ApiCaller =
  | {
      kind: 'api_key';
      userId: string;
      householdId: string;
      apiKeyId: string;
      apiKeyLabel: string;
      scopes: ApiScope[];
    }
  | {
      kind: 'oauth';
      connectionId: string;
      userId: string;
      householdId: string;
      apiKeyId: string;
      apiKeyLabel: string;
      scopes: ApiScope[];
    };

function bearerToken(request: Request) {
  const header = request.headers.get('authorization');
  if (!header?.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return token;
}

export function wwwAuthenticateHeader(resourceOrigin: string, resourcePath = '/api/mcp') {
  const origin = resourceOrigin.replace(/\/$/, '');
  const metadata =
    resourcePath === '/mcp'
      ? `${origin}/.well-known/oauth-protected-resource/mcp`
      : `${origin}/.well-known/oauth-protected-resource`;
  return `Bearer realm="budget-brain", resource_metadata="${metadata}"`;
}

export async function authenticateBearer(request: Request): Promise<
  | { ok: true; caller: ApiCaller }
  | { ok: false; reason: 'missing' | 'invalid' | 'revoked' }
> {
  const token = bearerToken(request);
  if (!token) return { ok: false, reason: 'missing' };

  if (token.startsWith('bb_oauth_')) {
    let oauth;
    try {
      oauth = await lookupOAuthAccessToken(token);
    } catch {
      return { ok: false, reason: 'invalid' };
    }
    if (!oauth) return { ok: false, reason: 'invalid' };
    try {
      await touchOAuthConnection(oauth.connectionId);
    } catch {
      // non-fatal
    }
    return {
      ok: true,
      caller: {
        kind: 'oauth',
        connectionId: oauth.connectionId,
        userId: oauth.userId,
        householdId: oauth.householdId,
        apiKeyId: oauth.apiKeyId,
        apiKeyLabel: oauth.apiKeyLabel,
        scopes: oauth.scopes,
      },
    };
  }

  let key: ApiKeyRow | null;
  try {
    key = await lookupApiKey(hashApiKey(token));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!key || key.revoked_at) {
    return { ok: false, reason: key?.revoked_at ? 'revoked' : 'invalid' };
  }
  try {
    await touchApiKey(key.id);
  } catch {
    // non-fatal
  }
  return {
    ok: true,
    caller: {
      kind: 'api_key',
      userId: key.user_id,
      householdId: key.household_id,
      apiKeyId: key.id,
      apiKeyLabel: key.label,
      scopes: key.scopes as ApiScope[],
    },
  };
}

export function callerHasScope(caller: ApiCaller, scope: ApiScope) {
  return caller.scopes.includes(scope);
}