import { Bot } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Neutral agent glyph for connect UI (not a third-party brand mark). */
export function AgentConnectGlyph({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-[var(--bb-radius-card)] border border-[var(--bb-line)] bg-[var(--bb-bg)] text-[var(--bb-sub)]',
        className,
      )}
      aria-hidden
    >
      <Bot className='size-5' strokeWidth={1.75} />
    </span>
  );
}