import { appOriginFromRequest } from '@/lib/oauth/config';
import { authorizationServerMetadata } from '@/lib/oauth/metadata';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const origin = appOriginFromRequest(request);
  const body = authorizationServerMetadata(origin);
  return Response.json(body, {
    headers: {
      'cache-control': 'public, max-age=3600',
    },
  });
}