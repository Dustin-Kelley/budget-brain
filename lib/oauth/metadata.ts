import {
  ACCESS_TOKEN_TTL_SECONDS,
  MCP_RESOURCE_PATH,
  mcpResourceIdentifier,
  oauthIssuer,
} from './config';

export function authorizationServerMetadata(origin: string) {
  const issuer = oauthIssuer(origin);
  return {
    issuer,
    authorization_endpoint: `${issuer}/oauth/authorize`,
    token_endpoint: `${issuer}/api/oauth/token`,
    registration_endpoint: `${issuer}/api/oauth/register`,
    scopes_supported: [
      'budget:read',
      'budget:write',
      'debts:read',
      'debts:write',
      'profile:read',
    ],
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
  };
}

export function protectedResourceMetadata(origin: string) {
  const issuer = oauthIssuer(origin);
  const resource = mcpResourceIdentifier(origin);
  return {
    resource,
    authorization_servers: [issuer],
    bearer_methods_supported: ['header'],
    scopes_supported: [
      'budget:read',
      'budget:write',
      'debts:read',
      'debts:write',
      'profile:read',
    ],
    resource_documentation: `${issuer}/docs`,
    mcp_endpoint: `${issuer}${MCP_RESOURCE_PATH}`,
  };
}

export const TOKEN_RESPONSE_CACHE = `no-store, max-age=0`;
export const ACCESS_TOKEN_TTL = ACCESS_TOKEN_TTL_SECONDS;