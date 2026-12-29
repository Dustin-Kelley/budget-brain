import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { SCOPE_DETAILS } from '@/lib/api/scopes';
import {
  agentConsentAllowButtonLabel,
  agentConsentHeadingName,
  resolveAgentTrust,
} from '@/lib/oauth/clientTrust';
import { AgentConnectGlyph } from '@/components/oauth/AgentConnectGlyph';
import { BrainMark } from '@/lib/brand/brain-mark';
import {
  OAuthAgentAccessSummary,
  OAuthAgentTrustNotice,
} from '@/components/oauth/OAuthAgentTrustNotice';
import { OAuthConsentForm } from '../consent/OAuthConsentForm';
import { isGoogleAuthEnabled } from '@/lib/auth/googleAuthEnabled';
import { OAuthLoginCompare } from './OAuthLoginCompare';

/** Local-only fixture for OAuth UI screenshots (404 in production). */
export default function OAuthConnectPreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  const scopes = ['budget:read', 'budget:write', 'debts:read', 'debts:write'] as const;
  const scopeRows = SCOPE_DETAILS.filter((row) =>
    (scopes as readonly string[]).includes(row.id),
  );
  const verifiedTrust = resolveAgentTrust('https://www.cursor.com/agents/mcp/oauth/callback');
  const unknownTrust = resolveAgentTrust('https://evil.example/oauth/callback');
  const verifiedRedirect = 'https://www.cursor.com/agents/mcp/oauth/callback';
  const unknownRedirect = 'https://evil.example/oauth/callback';
  const fakeClientName = 'Fake Cursor';

  return (
    <main className='mx-auto max-w-[1080px] bg-[var(--bb-bg)] px-5 py-10 tracking-normal'>
      <h1 className='bb-title text-lg text-[var(--bb-sub)]'>OAuth connect UI preview (dev only)</h1>

      <section className='mt-10'>
        <p className='bb-kicker mb-4'>Login comparison</p>
        <OAuthLoginCompare googleAuthEnabled={isGoogleAuthEnabled()} />
      </section>

      <div className='mt-12 grid gap-10 lg:grid-cols-2'>
        <PreviewCard title='Verified (Cursor)'>
          {verifiedTrust.kind === 'verified' ? (
            <MotionHeader>
              <AgentConnectGlyph />
              <span className='text-[15px] text-[var(--bb-dim)]' aria-hidden>
                ↔
              </span>
              <span className='flex size-11 items-center justify-center rounded-[var(--bb-radius-card)] bg-[var(--bb-accent-tint)]'>
                <BrainMark width={28} height={28} />
              </span>
            </MotionHeader>
          ) : null}
          <h2 className='bb-title mt-3 text-[22px] leading-snug tracking-[-0.02em]'>
            Allow {agentConsentHeadingName(verifiedTrust, 'Cursor')} to use your budget?
          </h2>
          <p className='mt-3 text-[14px] text-[var(--bb-sub)]'>
            This agent will work on{' '}
            <strong className='font-medium text-[var(--bb-text)]'>Demo household</strong>.
          </p>
          <OAuthAgentTrustNotice
            trust={verifiedTrust}
            selfReportedName='Cursor'
            redirectUri={verifiedRedirect}
          />
          <OAuthAgentAccessSummary />
          <OAuthConsentForm
            clientId='preview_client'
            allowButtonLabel={agentConsentAllowButtonLabel(verifiedTrust, 'Cursor')}
            redirectUri={verifiedRedirect}
            requestedScopes={[...scopes]}
            scopeRows={scopeRows}
            state='preview'
            codeChallenge='preview_challenge_not_used'
            codeChallengeMethod='S256'
          />
        </PreviewCard>

        <PreviewCard title='Unverified host'>
          <h2 className='bb-title mt-3 text-[22px] leading-snug tracking-[-0.02em]'>
            Allow {agentConsentHeadingName(unknownTrust, fakeClientName)} to use your budget?
          </h2>
          <p className='mt-3 text-[14px] text-[var(--bb-sub)]'>
            This agent will work on{' '}
            <strong className='font-medium text-[var(--bb-text)]'>Demo household</strong>.
          </p>
          <OAuthAgentTrustNotice
            trust={unknownTrust}
            selfReportedName={fakeClientName}
            redirectUri={unknownRedirect}
          />
          <OAuthConsentForm
            clientId='preview_client'
            allowButtonLabel={agentConsentAllowButtonLabel(unknownTrust, fakeClientName)}
            redirectUri={unknownRedirect}
            requestedScopes={[...scopes]}
            scopeRows={scopeRows}
            codeChallenge='preview_challenge_not_used'
            codeChallengeMethod='S256'
          />
        </PreviewCard>
      </div>
    </main>
  );
}

function PreviewCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <p className='bb-kicker mb-3'>{title}</p>
      <div className='bb-card px-6 py-7'>{children}</div>
    </section>
  );
}

function MotionHeader({ children }: { children: ReactNode }) {
  return <div className='mt-1 flex items-center justify-center gap-3'>{children}</div>;
}