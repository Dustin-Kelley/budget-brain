import { LLMS_TXT } from '@/lib/api/discovery';

export const dynamic = 'force-static';

export function GET() {
  return new Response(LLMS_TXT, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
}