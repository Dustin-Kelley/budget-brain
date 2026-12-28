export function appOriginFromRequest(request: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '');
  if (configured) return configured;
  const url = new URL(request.url);
  return url.origin;
}

export function oauthIssuer(origin: string) {
  return origin.replace(/\/$/, '');
}

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
export const AUTHORIZATION_CODE_TTL_SECONDS = 10 * 60;

export const MCP_RESOURCE_PATH = '/api/mcp';

export function mcpResourceIdentifier(origin: string) {
  return `${oauthIssuer(origin)}${MCP_RESOURCE_PATH}`;
}