import { resolveDatabaseUrl } from '@/lib/api/db';
import { resolveAgentTrust } from './clientTrust';
import { safeOAuthReturnPath } from './redirect';
import { getOAuthClientByClientId, redirectUriAllowed } from './store';

export type OAuthLoginConnectContext =
  | { kind: 'named'; appName: string }
  | { kind: 'generic' };

function parseConsentSearch(nextPath: string) {
  const q = nextPath.indexOf('?');
  if (q < 0) return null;
  const params = new URLSearchParams(nextPath.slice(q + 1));
  const clientId = params.get('client_id');
  const redirectUri = params.get('redirect_uri');
  if (!clientId || !redirectUri) return null;
  return { clientId, redirectUri };
}

/** Server-only: login copy when returning to OAuth consent. Never trusts redirect_uri without DB check. */
export async function oauthLoginConnectContext(
  nextParam: string | null | undefined,
): Promise<OAuthLoginConnectContext | null> {
  const nextPath = safeOAuthReturnPath(nextParam);
  if (!nextPath?.startsWith('/oauth/consent')) return null;

  const parsed = parseConsentSearch(nextPath);
  if (!parsed) return null;

  if (!resolveDatabaseUrl()) {
    return { kind: 'generic' };
  }

  try {
    const client = await getOAuthClientByClientId(parsed.clientId);
    if (!client || !redirectUriAllowed(client, parsed.redirectUri)) {
      return null;
    }

    const trust = resolveAgentTrust(parsed.redirectUri);
    if (trust.kind === 'verified' || trust.kind === 'local') {
      return { kind: 'named', appName: trust.displayName };
    }

    return { kind: 'generic' };
  } catch {
    return { kind: 'generic' };
  }
}