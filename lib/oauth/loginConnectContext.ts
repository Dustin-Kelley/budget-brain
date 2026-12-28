import { resolveDatabaseUrl } from '@/lib/api/db';
import { agentConnectDisplayName, resolveAgentTrust } from './clientTrust';
import { safeOAuthReturnPath } from './redirect';
import { getOAuthClientByClientId } from './store';

export type OAuthLoginConnectContext = {
  appName: string;
};

function parseConsentSearch(nextPath: string) {
  const q = nextPath.indexOf('?');
  if (q < 0) return null;
  const params = new URLSearchParams(nextPath.slice(q + 1));
  const clientId = params.get('client_id');
  const redirectUri = params.get('redirect_uri');
  if (!clientId || !redirectUri) return null;
  return { clientId, redirectUri };
}

/** Server-only: safe app name for login copy when returning to OAuth consent. */
export async function oauthLoginConnectContext(
  nextParam: string | null | undefined,
): Promise<OAuthLoginConnectContext | null> {
  const nextPath = safeOAuthReturnPath(nextParam);
  if (!nextPath?.startsWith('/oauth/consent')) return null;

  const parsed = parseConsentSearch(nextPath);
  if (!parsed) return null;

  const trust = resolveAgentTrust(parsed.redirectUri);
  if (trust.kind === 'verified' || trust.kind === 'local') {
    return { appName: trust.displayName };
  }

  if (!resolveDatabaseUrl()) {
    return { appName: 'your app' };
  }

  try {
    const client = await getOAuthClientByClientId(parsed.clientId);
    if (client) {
      return {
        appName: agentConnectDisplayName(trust, client.client_name),
      };
    }
  } catch {
    // Pool or DB unavailable — still show generic connect copy.
  }

  return { appName: 'your app' };
}