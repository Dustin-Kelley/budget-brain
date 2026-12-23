import { BrainMark } from '@/lib/brand/brain-mark';
import { cn } from '@/lib/utils';

/** In-app brain mark — square, `currentColor` (#222326 light / #F7F8F8 dark). */
export function Logo({
  size = 30,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <BrainMark
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      role='img'
      aria-label='Budget Brain'
    />
  );
}