import Link from 'next/link';

export function ConnectAgentCard() {
  return (
    <div className='bb-card flex flex-col gap-3 border border-[var(--bb-accent)]/25 bg-[var(--bb-accent)]/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between'>
      <div>
        <p className='text-[12px] font-medium uppercase tracking-wide text-[var(--bb-accent)]'>
          Bring your own agent
        </p>
        <p className='mt-1 text-[14px] text-[var(--bb-text)]'>
          Connect ChatGPT, Claude, or Grok with the MCP connector and OAuth sign-in so your agent
          can log spending for you.
        </p>
      </div>
      <Link
        href='/onboarding?mode=connect'
        className='inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--bb-accent)] px-4 py-2 text-[13px] font-medium text-white transition-opacity hover:opacity-90'
      >
        Connect agent
      </Link>
    </div>
  );
}