import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { AgentTrust } from '@/lib/oauth/clientTrust';
import { AgentBrandMark } from './AgentBrandMark';

const AGENT_ACCESS_BULLETS = [
  'Read and update your budget for the permissions you choose below.',
  'Cannot see bank login credentials or move real money.',
  'You can disconnect anytime in Settings → Connected apps.',
] as const;

export function OAuthAgentTrustNotice({
  trust,
  selfReportedName,
}: {
  trust: AgentTrust;
  selfReportedName: string;
}) {
  if (trust.kind === 'verified') {
    return (
      <div className='mt-5 rounded-[14px] border border-[var(--bb-line)] bg-[var(--bb-bg)] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:ease-out'>
        <div className='flex items-start gap-3'>
          <AgentBrandMark brandKey={trust.brandKey} />
          <div className='min-w-0 flex-1'>
            <p className='flex flex-wrap items-center gap-1.5 text-[14px] font-medium text-[var(--bb-text)]'>
              <Check
                className='size-4 shrink-0 text-[var(--bb-good)]'
                strokeWidth={2.25}
                aria-hidden
              />
              <span>Verified: {trust.displayName}</span>
            </p>
            <p className='mt-1 text-[13px] leading-relaxed text-[var(--bb-sub)]'>
              After you allow, you&apos;ll return to{' '}
              <span className='font-medium text-[var(--bb-text)]'>{trust.host}</span>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (trust.kind === 'local') {
    return (
      <div className='mt-5 rounded-[14px] border border-dashed border-[var(--bb-line)] bg-[var(--bb-bg)] px-4 py-3.5'>
        <p className='text-[14px] font-medium text-[var(--bb-text)]'>Local development</p>
        <p className='mt-1 text-[13px] leading-relaxed text-[var(--bb-sub)]'>
          Redirects to <span className='font-medium text-[var(--bb-text)]'>{trust.host}</span> on
          this machine. Only continue if you started this from your dev environment.
        </p>
      </div>
    );
  }

  return (
    <div className='mt-5 space-y-4'>
      <MotionSafeNote
        title={`We couldn't verify this app`}
        body={
          <>
            <span className='font-medium text-[var(--bb-text)]'>&ldquo;{selfReportedName}&rdquo;</span>{' '}
            is a name the app chose itself. Only continue if you started this connection from{' '}
            <span className='font-medium text-[var(--bb-text)]'>{trust.host}</span>.
          </>
        }
      />
      <ul className='space-y-2 text-[13px] leading-relaxed text-[var(--bb-sub)]'>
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

function MotionSafeNote({ title, body }: { title: string; body: ReactNode }) {
  return (
    <div className='rounded-[14px] border border-[var(--bb-warn-line)] bg-[var(--bb-warn-tint)] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200 motion-safe:ease-out'>
      <p className='text-[14px] font-medium text-[var(--bb-text)]'>{title}</p>
      <p className='mt-1.5 text-[13px] leading-relaxed text-[var(--bb-sub)]'>{body}</p>
    </div>
  );
}

export function OAuthAgentAccessSummary() {
  return (
    <ul className='mt-5 space-y-2 border-t border-[var(--bb-line)] pt-5 text-[13px] leading-relaxed text-[var(--bb-sub)]'>
      {AGENT_ACCESS_BULLETS.map((line) => (
        <li key={line} className='flex gap-2'>
          <span className='mt-[7px] size-1.5 shrink-0 rounded-full bg-[var(--bb-dim)]' aria-hidden />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}