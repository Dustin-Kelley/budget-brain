import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {
  authenticateBearer,
  wwwAuthenticateHeader,
  type ApiCaller,
} from '@/lib/api/authenticate';
import { resolveDatabaseUrl } from '@/lib/api/db';
import { appOriginFromRequest } from '@/lib/oauth/config';
import { createBudgetBrainMcpServer } from '@/lib/mcp/createServer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function corsHeaders() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-allow-headers':
      'Authorization, Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
    'access-control-expose-headers': 'Mcp-Session-Id, WWW-Authenticate',
  };
}

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders())) {
    headers.set(key, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

function resourcePath(request: Request) {
  const path = new URL(request.url).pathname;
  if (path === '/mcp' || path.startsWith('/mcp/')) return '/mcp';
  return '/api/mcp';
}

async function handleMcp(request: Request) {
  const origin = appOriginFromRequest(request);
  if (!resolveDatabaseUrl()) {
    return withCors(
      new Response(JSON.stringify({ error: 'database_unavailable' }), {
        status: 503,
        headers: { 'content-type': 'application/json' },
      }),
    );
  }

  const auth = await authenticateBearer(request);
  if (!auth.ok) {
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.set('www-authenticate', wwwAuthenticateHeader(origin, resourcePath(request)));
    return withCors(
      new Response(
        JSON.stringify({
          error: 'unauthorized',
          detail: 'Sign in with OAuth or send Authorization: Bearer bb_live_…',
        }),
        { status: 401, headers },
      ),
    );
  }

  const caller: ApiCaller = auth.caller;
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  const server = createBudgetBrainMcpServer(() => caller);
  await server.connect(transport);

  try {
    return withCors(await transport.handleRequest(request));
  } finally {
    await server.close();
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function GET(request: Request) {
  return handleMcp(request);
}

export async function POST(request: Request) {
  return handleMcp(request);
}

export async function DELETE(request: Request) {
  return handleMcp(request);
}