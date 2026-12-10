import { LLMS_TXT } from '@/lib/api/discovery';

export const dynamic = 'force-dynamic';

export function GET() {
  return new Response(LLMS_TXT, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
