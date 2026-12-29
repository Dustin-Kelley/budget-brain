import { cn } from '@/lib/utils';

const SPINNER_SIZES = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

export type SpinnerSize = keyof typeof SPINNER_SIZES | number;

function resolveSpinnerPx(size: SpinnerSize): number {
  if (typeof size === 'number') return size;
  return SPINNER_SIZES[size];
}

type SpinnerProps = {
  /** Named steps or explicit pixel width/height. */
  size?: SpinnerSize;
  /** Accent indigo on neutral surfaces; inherit uses `currentColor` (solid buttons). */
  tone?: 'accent' | 'inherit';
  className?: string;
  label?: string;
};

/**
 * Budget Brain loader — solid arc on a faint track, 0.8s linear spin.
 * See `.bb-loader` in `app/globals.css` for motion and reduced-motion handling.
 */
export function Spinner({
  size = 'md',
  tone = 'accent',
  className,
  label = 'Loading',
}: SpinnerProps) {
  const px = resolveSpinnerPx(size);
  const stroke = Math.max(2, px * 0.125);
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.28;

  return (
    <span
      role='status'
      aria-label={label}
      className={cn(
        'bb-loader inline-flex shrink-0 items-center justify-center',
        tone === 'accent' ? 'text-[var(--bb-accent)]' : 'text-current',
        className,
      )}
    >
      <svg
        className='bb-loader-svg'
        width={px}
        height={px}
        viewBox='0 0 24 24'
        fill='none'
        aria-hidden
      >
        <circle
          cx='12'
          cy='12'
          r={radius}
          stroke='currentColor'
          strokeOpacity={0.22}
          strokeWidth={stroke}
        />
        <circle
          cx='12'
          cy='12'
          r={radius}
          stroke='currentColor'
          strokeWidth={stroke}
          strokeLinecap='round'
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          transform='rotate(-90 12 12)'
        />
      </svg>
    </span>
  );
}

/** Alias for the same component. */
export const Loader = Spinner;