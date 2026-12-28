export type AgentTrust =
  | { kind: 'verified'; displayName: string; brandKey: string; host: string }
  | { kind: 'local'; displayName: 'Local development'; host: string }
  | { kind: 'unknown'; host: string };

type VerifiedAgentEntry = {
  displayName: string;
  brandKey: string;
  hosts: string[];
  /** Optional public logo URL for consent UI. */
  logoUrl?: string;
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
  const host = redirectHost(redirectUri);
  if (!host) return { kind: 'unknown', host: 'unknown' };

  if (LOCAL_DEV_HOSTS.has(host)) {
    return { kind: 'local', displayName: 'Local development', host };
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

export function agentLogoUrl(trust: AgentTrust): string | undefined {
  if (trust.kind !== 'verified') return undefined;
  const entry = VERIFIED_AGENTS.find((row) => row.brandKey === trust.brandKey);
  return entry?.logoUrl;
}

/** Label shown on consent and login. Verified names come from the registry, not client_name. */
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

/** True only for registered agent brands (not localhost). */
export function isKnownAgentRedirect(redirectUri: string) {
  return resolveAgentTrust(redirectUri).kind === 'verified';
}