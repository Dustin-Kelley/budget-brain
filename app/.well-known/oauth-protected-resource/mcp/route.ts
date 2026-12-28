import { appOriginFromRequest, oauthIssuer } from '@/lib/oauth/config';
import { protectedResourceMetadata } from '@/lib/oauth/metadata';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const origin = appOriginFromRequest(request);
  const body = protectedResourceMetadata(origin);
  const issuer = oauthIssuer(origin);
  return Response.json(
    {
      ...body,
      resource: `${issuer}/mcp`,
      mcp_endpoint: `${issuer}/mcp`,
    },
    { headers: { 'cache-control': 'public, max-age=3600' } },
  );
}