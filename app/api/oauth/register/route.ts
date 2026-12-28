import { isMissingMigration } from '@/lib/api/fields';
import { resolveDatabaseUrl } from '@/lib/api/db';
import { appOriginFromRequest } from '@/lib/oauth/config';
import { authorizationServerMetadata } from '@/lib/oauth/metadata';
import { registerOAuthClient } from '@/lib/oauth/store';

export const runtime = 'nodejs';

type RegisterBody = {
  client_name?: string;
  redirect_uris?: string[];
};

export async function POST(request: Request) {
  if (!resolveDatabaseUrl()) {
    return Response.json({ error: 'unavailable' }, { status: 503 });
  }
  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return Response.json({ error: 'invalid_client_metadata' }, { status: 400 });
  }
  const clientName = body.client_name?.trim();
  const redirectUris = body.redirect_uris;
  if (!clientName || !redirectUris?.length) {
    return Response.json({ error: 'invalid_client_metadata' }, { status: 400 });
  }

  try {
    const registered = await registerOAuthClient(clientName, redirectUris);
    if (!registered.ok) {
      return Response.json({ error: registered.error }, { status: 400 });
    }
    const origin = appOriginFromRequest(request);
    const meta = authorizationServerMetadata(origin);
    return Response.json(
      {
        client_id: registered.clientId,
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        client_id_issued_at: Math.floor(Date.now() / 1000),
        issuer: meta.issuer,
      },
      { status: 201 },
    );
  } catch (error) {
    if (isMissingMigration(error)) {
      return Response.json({ error: 'migration_required' }, { status: 503 });
    }
    console.error(error);
    return Response.json({ error: 'server_error' }, { status: 500 });
  }
}