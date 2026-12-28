import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { SCOPE_DETAILS } from '@/lib/api/scopes';
import { resolveAgentTrust } from '@/lib/oauth/clientTrust';
import { AgentConnectGlyph } from '@/components/oauth/AgentConnectGlyph';
import { BrainMark } from '@/lib/brand/brain-mark';
import {
  OAuthAgentAccessSummary,
  OAuthAgentTrustNotice,
} from '@/components/oauth/OAuthAgentTrustNotice';
import { OAuthConsentForm } from '../consent/OAuthConsentForm';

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

  return (
    <main className='mx-auto max-w-[920px] bg-[var(--bb-bg)] px-5 py-10'>
      <h1 className='bb-title text-lg text-[var(--bb-sub)]'>OAuth connect UI preview (dev only)</h1>
      <div className='mt-8 grid gap-10 lg:grid-cols-2'>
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
            Allow Cursor to use your budget?
          </h2>
          <p className='mt-3 text-[14px] tracking-normal text-[var(--bb-sub)]'>
            This agent will work on{' '}
            <strong className='font-medium text-[var(--bb-text)]'>Demo household</strong>.
          </p>
          <OAuthAgentTrustNotice
            trust={verifiedTrust}
            selfReportedName='Cursor'
            redirectUri='https://www.cursor.com/agents/mcp/oauth/callback'
          />
          <OAuthAgentAccessSummary />
          <OAuthConsentForm
            clientId='preview_client'
            allowName='Cursor'
            redirectUri='https://www.cursor.com/agents/mcp/oauth/callback'
            requestedScopes={[...scopes]}
            scopeRows={scopeRows}
            state='preview'
            codeChallenge='preview_challenge_not_used'
            codeChallengeMethod='S256'
          />
        </PreviewCard>

        <PreviewCard title='Unverified host'>
          <h2 className='bb-title mt-3 text-[22px] leading-snug tracking-[-0.02em]'>
            Allow Fake Cursor to use your budget?
          </h2>
          <p className='mt-3 text-[14px] tracking-normal text-[var(--bb-sub)]'>
            This agent will work on{' '}
            <strong className='font-medium text-[var(--bb-text)]'>Demo household</strong>.
          </p>
          <OAuthAgentTrustNotice
            trust={unknownTrust}
            selfReportedName='Fake Cursor'
            redirectUri='https://evil.example/oauth/callback'
          />
          <OAuthConsentForm
            clientId='preview_client'
            allowName='Fake Cursor'
            redirectUri='https://evil.example/oauth/callback'
            requestedScopes={[...scopes]}
            scopeRows={scopeRows}
            codeChallenge='preview_challenge_not_used'
            codeChallengeMethod='S256'
          />
        </PreviewCard>
      </div>

      <PreviewCard className='mt-10 max-w-md' title='Login with OAuth context'>
        <div className='bb-card flex flex-col gap-6 py-8 tracking-normal'>
          <div className='flex flex-col gap-3 px-5 text-center sm:px-8'>
            <h2 className='text-2xl font-semibold tracking-tight'>Sign in to connect Cursor</h2>
            <p className='text-base leading-relaxed text-pretty text-[var(--bb-sub)]'>
              We’ll email you a one-time code to confirm it’s you, then finish connecting Cursor to
              Budget Brain.
            </p>
          </div>
          <div className='px-5 sm:px-8'>
            <label className='text-base font-medium'>Email</label>
            <div className='mt-2 h-11 rounded-xl border border-[var(--bb-line)] bg-[var(--bb-bg)] px-3.5 text-[var(--bb-dim)]'>
              you@example.com
            </div>
            <PreviewContinueButton>Continue</PreviewContinueButton>
          </div>
        </div>
      </PreviewCard>
    </main>
  );
}

function PreviewCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <p className='bb-kicker mb-3'>{title}</p>
      <div className='bb-card px-6 py-7 tracking-normal'>{children}</div>
    </section>
  );
}

function MotionHeader({ children }: { children: ReactNode }) {
  return <div className='mt-1 flex items-center justify-center gap-3'>{children}</div>;
}

function PreviewContinueButton({ children }: { children: ReactNode }) {
  return (
    <button
      type='button'
      className='bb-solid mt-6 h-11 w-full rounded-xl text-base font-medium text-[var(--bb-accent-contrast)]'
    >
      {children}
    </button>
  );
}