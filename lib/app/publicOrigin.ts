const DEFAULT_PUBLIC_ORIGIN = 'https://www.budgetbrain.io';

/** Origin embedded in copyable agent prompts and connector URLs (not the local dev host). */
export function publicCopyOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_CANONICAL_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return DEFAULT_PUBLIC_ORIGIN;
}

export function mcpConnectorUrl(): string {
  return `${publicCopyOrigin()}/api/mcp`;
}