import { cn } from '@/lib/utils';

const BRAND_MARKS: Record<
  string,
  { initial: string; className: string }
> = {
  claude: {
    initial: 'C',
    className: 'bg-[#d4a27f] text-[#1a120b]',
  },
  chatgpt: {
    initial: 'G',
    className: 'bg-[#0d0d0d] text-white',
  },
  cursor: {
    initial: 'Cu',
    className: 'bg-[var(--bb-accent)] text-[var(--bb-accent-contrast)]',
  },
  grok: {
    initial: 'X',
    className: 'bg-[#0f1014] text-white',
  },
  gemini: {
    initial: 'Ge',
    className: 'bg-[#4285f4] text-white',
  },
};

export function AgentBrandMark({
  brandKey,
  className,
}: {
  brandKey: string;
  className?: string;
}) {
  const mark = BRAND_MARKS[brandKey] ?? {
    initial: '?',
    className: 'bg-[var(--bb-line)] text-[var(--bb-text)]',
  };

  return (
    <span
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-[14px] text-[13px] font-semibold tracking-tight',
        mark.className,
        className,
      )}
      aria-hidden
    >
      {mark.initial}
    </span>
  );
}