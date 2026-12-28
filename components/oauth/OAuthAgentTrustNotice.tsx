import type { ReactNode } from 'react';
import { BadgeCheck, Info } from 'lucide-react';
import type { AgentTrust } from '@/lib/oauth/clientTrust';
import { trustReturnOrigin } from '@/lib/oauth/clientTrust';

const AGENT_ACCESS_BULLETS = [
  'Read and update your budget for the permissions you choose below.',
  'Cannot see bank login credentials or move real money.',
  'You can disconnect anytime in Settings → Connected apps.',
] as const;

export function OAuthAgentTrustNotice({
  trust,
  selfReportedName,
  redirectUri,
}: {
  trust: AgentTrust;
  selfReportedName: string;
  redirectUri: string;
}) {
  const returnOrigin = trustReturnOrigin(redirectUri, trust);
  if (trust.kind === 'verified') {
    return (
      <div className='mt-5 rounded-[var(--bb-radius-card)] border border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:ease-out'>
        <p className='flex flex-wrap items-center gap-1.5 text-[14px] font-medium tracking-normal text-[var(--bb-text)]'>
          <BadgeCheck
            className='size-4 shrink-0 text-[var(--bb-accent)]'
            strokeWidth={2.25}
            aria-hidden
          />
          <span>Verified: {trust.displayName}</span>
        </p>
        <p className='mt-1.5 text-[13px] leading-relaxed tracking-normal text-[var(--bb-sub)]'>
          After you allow, you&apos;ll return to{' '}
          <span className='font-medium text-[var(--bb-text)]'>{returnOrigin}</span>.
        </p>
      </div>
    );
  }

  if (trust.kind === 'local') {
    return (
      <div className='mt-5 rounded-[var(--bb-radius-card)] border border-dashed border-[var(--bb-line)] bg-[var(--bb-bg)] px-4 py-3.5'>
        <p className='text-[14px] font-medium tracking-normal text-[var(--bb-text)]'>
          Local development
        </p>
        <p className='mt-1 text-[13px] leading-relaxed tracking-normal text-[var(--bb-sub)]'>
          Redirects to <span className='font-medium text-[var(--bb-text)]'>{returnOrigin}</span> on
          this machine. Only continue if you started this from your dev environment.
        </p>
      </div>
    );
  }

  return (
    <div className='mt-5 space-y-4'>
      <NeutralNote
        title="We couldn't verify this app"
        body={
          <>
            Only continue if you started this connection from{' '}
            <span className='font-medium text-[var(--bb-text)]'>{returnOrigin}</span>. The name &ldquo;
            {selfReportedName}&rdquo; was chosen by the app, not by Budget Brain.
          </>
        }
      />
      <ul className='space-y-2 text-[13px] leading-relaxed tracking-normal text-[var(--bb-sub)]'>
        {AGENT_ACCESS_BULLETS.map((line) => (
          <li key={line} className='flex gap-2'>
            <span className='mt-[7px] size-1.5 shrink-0 rounded-full bg-[var(--bb-dim)]' aria-hidden />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NeutralNote({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className='rounded-[var(--bb-radius-card)] border border-[var(--bb-line)] bg-[var(--bb-surface)] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:ease-out'>
      <p className='flex items-start gap-2 text-[14px] font-medium tracking-normal text-[var(--bb-text)]'>
        <Info className='mt-0.5 size-4 shrink-0 text-[var(--bb-dim)]' strokeWidth={2} aria-hidden />
        <span>{title}</span>
      </p>
      <p className='mt-1.5 pl-6 text-[13px] leading-relaxed tracking-normal text-[var(--bb-sub)]'>
        {body}
      </p>
    </div>
  );
}

export function OAuthAgentAccessSummary() {
  return (
    <ul className='mt-5 space-y-2 border-t border-[var(--bb-line)] pt-5 text-[13px] leading-relaxed tracking-normal text-[var(--bb-sub)]'>
      {AGENT_ACCESS_BULLETS.map((line) => (
        <li key={line} className='flex gap-2'>
          <span className='mt-[7px] size-1.5 shrink-0 rounded-full bg-[var(--bb-dim)]' aria-hidden />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}