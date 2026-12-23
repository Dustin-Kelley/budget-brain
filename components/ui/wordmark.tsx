import { BrainMark } from '@/lib/brand/brain-mark';
import { cn } from '@/lib/utils';

/** Brain mark plus “Budget Brain” wordmark. */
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
      <BrainMark
        width={iconSize}
        height={iconSize}
        className='shrink-0'
      />
      <span
        className={cn(
          'truncate text-[16px] font-semibold tracking-[-0.035em] sm:text-[17px]',
          textClassName,
        )}
      >
        Budget Brain
      </span>
    </span>
  );
}