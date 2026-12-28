const KNOWN_AGENT_HOSTS = new Set([
  'claude.ai',
  'claude.com',
  'chatgpt.com',
  'chat.openai.com',
  'platform.openai.com',
  'openai.com',
  'localhost',
  '127.0.0.1',
  '[::1]',
]);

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

/** Known connector hosts. Anything else is an unverified client. */
export function isKnownAgentRedirect(redirectUri: string) {
  const host = redirectHost(redirectUri);
  if (!host) return false;
  for (const known of KNOWN_AGENT_HOSTS) {
    if (hostMatches(host, known)) return true;
  }
  return false;
}