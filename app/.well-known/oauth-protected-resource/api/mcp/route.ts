import { appOriginFromRequest } from '@/lib/oauth/config';
import { protectedResourceMetadata } from '@/lib/oauth/metadata';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const origin = appOriginFromRequest(request);
  return Response.json(protectedResourceMetadata(origin), {
    headers: { 'cache-control': 'public, max-age=3600' },
  });
}