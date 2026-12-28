import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/queries/getCurrentUser';
import { createClient } from '@/utils/supabase/server';
import { SCOPE_DETAILS, normalizeScopes } from '@/lib/api/scopes';
import { getOAuthClientByClientId, redirectUriAllowed } from '@/lib/oauth/store';
import {
  agentConnectDisplayName,
  resolveAgentTrust,
} from '@/lib/oauth/clientTrust';
import { OAUTH_NEXT_COOKIE, oauthNextCookieOptions, safeOAuthReturnPath } from '@/lib/oauth/redirect';
import {
  OAuthAgentAccessSummary,
  OAuthAgentTrustNotice,
} from '@/components/oauth/OAuthAgentTrustNotice';
import { AgentBrandMark } from '@/components/oauth/AgentBrandMark';
import { BrainMark } from '@/lib/brand/brain-mark';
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
    const nextPath = safeOAuthReturnPath(next);
    if (nextPath) {
      const cookieStore = await cookies();
      cookieStore.set(OAUTH_NEXT_COOKIE, nextPath, oauthNextCookieOptions());
    }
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
  const trust = resolveAgentTrust(redirectUri);
  const allowName = agentConnectDisplayName(trust, client.client_name);
  const showAccessSummary = trust.kind === 'verified' || trust.kind === 'local';

  return (
    <main className='mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center bg-[var(--bb-bg)] px-5 py-12'>
      <div className='bb-card px-6 py-7 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 motion-safe:ease-out'>
        <p className='bb-kicker'>Connect an agent</p>
        {trust.kind === 'verified' ? (
          <div className='mt-4 flex items-center justify-center gap-3'>
            <AgentBrandMark brandKey={trust.brandKey} />
            <span className='text-[15px] text-[var(--bb-dim)]' aria-hidden>
              ↔
            </span>
            <span className='flex size-11 items-center justify-center rounded-[14px] bg-[var(--bb-accent-tint)]'>
              <BrainMark width={28} height={28} />
            </span>
          </div>
        ) : null}
        <h1 className='bb-title mt-3 text-[22px] leading-snug'>
          Allow {allowName} to use your budget?
        </h1>
        <p className='mt-3 text-[14px] leading-relaxed text-[var(--bb-sub)]'>
          This agent will work on{' '}
          <strong className='font-medium text-[var(--bb-text)]'>{householdName}</strong>.
        </p>

        <OAuthAgentTrustNotice trust={trust} selfReportedName={client.client_name} />
        {showAccessSummary ? <OAuthAgentAccessSummary /> : null}

        <OAuthConsentForm
          clientId={clientId}
          allowName={allowName}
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