export type AgentTrust =
  | { kind: 'verified'; displayName: string; brandKey: string; host: string }
  | { kind: 'local'; displayName: 'Local development'; host: string }
  | { kind: 'unknown'; host: string };

type VerifiedAgentEntry = {
  displayName: string;
  brandKey: string;
  hosts: string[];
};

const VERIFIED_AGENTS: VerifiedAgentEntry[] = [
  {
    displayName: 'Claude',
    brandKey: 'claude',
    hosts: ['claude.ai', 'claude.com'],
  },
  {
    displayName: 'ChatGPT',
    brandKey: 'chatgpt',
    hosts: ['chatgpt.com', 'chat.openai.com', 'openai.com', 'platform.openai.com'],
  },
  {
    displayName: 'Cursor',
    brandKey: 'cursor',
    hosts: ['cursor.com'],
  },
  {
    displayName: 'Grok',
    brandKey: 'grok',
    hosts: ['grok.com', 'x.ai'],
  },
  {
    displayName: 'Gemini',
    brandKey: 'gemini',
    hosts: [
      'vertexaisearch.cloud.google.com',
      'oauth-redirect.googleusercontent.com',
      'oauth-redirect-sandbox.googleusercontent.com',
      'oauth-redirect-test.googleusercontent.com',
    ],
  },
];

const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function redirectHost(redirectUri: string) {
  try {
    return new URL(redirectUri).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function hostMatches(hostname: string, known: string) {
  if (hostname === known) return true;
  return hostname.endsWith(`.${known}`);
}

/** Match redirect URI against known agent platforms (verified brands or local dev). */
export function resolveAgentTrust(redirectUri: string): AgentTrust {
  let url: URL;
  try {
    url = new URL(redirectUri);
  } catch {
    return { kind: 'unknown', host: 'unknown' };
  }

  const host = url.hostname.toLowerCase();
  const { protocol } = url;

  if (protocol === 'http:' && LOCAL_DEV_HOSTS.has(host)) {
    return { kind: 'local', displayName: 'Local development', host };
  }

  if (protocol !== 'https:') {
    return { kind: 'unknown', host };
  }

  for (const agent of VERIFIED_AGENTS) {
    for (const known of agent.hosts) {
      if (hostMatches(host, known)) {
        return {
          kind: 'verified',
          displayName: agent.displayName,
          brandKey: agent.brandKey,
          host,
        };
      }
    }
  }

  return { kind: 'unknown', host };
}

/** Label shown on consent. Verified names come from the registry, not client_name. */
export function agentConnectDisplayName(
  trust: AgentTrust,
  registeredClientName: string,
) {
  if (trust.kind === 'verified' || trust.kind === 'local') {
    return trust.displayName;
  }
  const trimmed = registeredClientName.trim();
  return trimmed || 'This app';
}

/** Consent heading includes an unverified qualifier when the name is self-reported. */
export function agentConsentHeadingName(
  trust: AgentTrust,
  registeredClientName: string,
) {
  if (trust.kind === 'unknown') {
    const name = registeredClientName.trim() || 'This app';
    return `"${name}" (unverified)`;
  }
  return agentConnectDisplayName(trust, registeredClientName);
}

/** Primary Allow label — omits unverified self-chosen names. */
export function agentConsentAllowButtonLabel(
  trust: AgentTrust,
  registeredClientName: string,
) {
  if (trust.kind === 'unknown') return 'Allow access';
  return `Allow ${agentConnectDisplayName(trust, registeredClientName)}`;
}

/** True only for registered agent brands on https (not localhost). */
export function isKnownAgentRedirect(redirectUri: string) {
  return resolveAgentTrust(redirectUri).kind === 'verified';
}

/** User-visible origin for trust copy (host, or scheme when host is empty). */
export function trustReturnOrigin(redirectUri: string, trust: AgentTrust): string {
  try {
    const url = new URL(redirectUri);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      if (trust.host && trust.host !== 'unknown') return trust.host;
      if (url.hostname) return url.hostname.toLowerCase();
    } else if (url.hostname) {
      return `${url.protocol}//${url.hostname}`;
    } else if (url.protocol) {
      return `${url.protocol}//`;
    }
  } catch {
    // ignore
  }
  return 'this app';
}