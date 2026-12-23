import { BrainMarkMono } from '@/lib/brand/brain-mark';
import { cn } from '@/lib/utils';

/** Brain icon plus "Budget Brain" — black on light chrome, white on dark. */
export function Wordmark({
  iconSize = 28,
  className,
  textClassName,
}: {
  iconSize?: number;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex min-w-0 items-center gap-2.5 text-[var(--bb-text)]',
        className,
      )}
    >
      <BrainMarkMono
        width={iconSize}
        height={iconSize}
        className='shrink-0'
      />
      <span
        className={cn(
          'truncate text-[16px] font-semibold tracking-[-0.02em] sm:text-[17px]',
          textClassName,
        )}
      >
        Budget Brain
      </span>
    </span>
  );
}