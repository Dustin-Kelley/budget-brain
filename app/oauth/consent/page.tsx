import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { createClient } from '@/utils/supabase/server';
import { SCOPE_DETAILS, normalizeScopes } from '@/lib/api/scopes';
import { getOAuthClientByClientId, redirectUriAllowed } from '@/lib/oauth/store';
import { isKnownAgentRedirect, redirectHost } from '@/lib/oauth/clientTrust';
import { OAuthConsentForm } from './OAuthConsentForm';

export const dynamic = 'force-dynamic';

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const clientId = params.client_id;
  const redirectUri = params.redirect_uri;
  const scope = params.scope;
  const state = params.state;
  const codeChallenge = params.code_challenge;
  const codeChallengeMethod = params.code_challenge_method;

  if (!clientId || !redirectUri || !codeChallenge || codeChallengeMethod !== 'S256') {
    redirect('/settings');
  }

  const { currentUser } = await getCurrentUser();
  if (!currentUser) {
    const next = `/oauth/consent?${new URLSearchParams(
      Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString()}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const client = await getOAuthClientByClientId(clientId);
  if (!client || !redirectUriAllowed(client, redirectUri)) {
    redirect('/settings');
  }

  const scopes = normalizeScopes((scope ?? '').split(' ').filter(Boolean));
  if (!scopes) redirect('/settings');

  const supabase = await createClient();
  const { data: household } = await supabase
    .from('household')
    .select('name')
    .eq('id', currentUser.household_id)
    .maybeSingle();
  const householdName = household?.name?.trim() || 'Your household';

  const scopeRows = SCOPE_DETAILS.filter((row) => scopes.includes(row.id));
  const host = redirectHost(redirectUri) ?? 'an unknown site';
  const verified = isKnownAgentRedirect(redirectUri);

  return (
    <main className='mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center bg-[var(--bb-bg)] px-5 py-12'>
      <div className='bb-card px-6 py-7'>
        <p className='bb-kicker'>Connect an agent</p>
        <h1 className='bb-title mt-2 text-[22px] leading-snug'>
          Allow {client.client_name} to use your budget?
        </h1>
        <p className='mt-3 text-[14px] leading-relaxed text-[var(--bb-sub)]'>
          This agent will work on{' '}
          <strong className='font-medium text-[var(--bb-text)]'>{householdName}</strong>.
        </p>
        <p className='mt-4 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--bb-dim)]'>
          Redirects to
        </p>
        <p className='mt-1 text-[20px] font-medium leading-snug text-[var(--bb-text)]'>{host}</p>
        {verified ? null : (
          <p className='mt-3 rounded-[12px] border border-[var(--bb-bad)] bg-[var(--bb-bad-tint)] px-3.5 py-3 text-[13.5px] leading-relaxed text-[var(--bb-text)]'>
            Unverified client. Anyone can pick a name like “{client.client_name}”. Only continue if
            you trust {host}.
          </p>
        )}

        <OAuthConsentForm
          clientId={clientId}
          clientName={client.client_name}
          redirectUri={redirectUri}
          requestedScopes={scopes}
          scopeRows={scopeRows}
          state={state}
          codeChallenge={codeChallenge}
          codeChallengeMethod={codeChallengeMethod}
        />
      </div>
    </main>
  );
}