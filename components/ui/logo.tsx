import { BRAND_INDIGO, BrainMarkWhitePaths } from '@/lib/brand/brain-mark';

/**
 * Budget Brain app mark — indigo rounded square with a white brain outline.
 * Fixed brand colors match favicons and the PWA, not theme text color.
 */
export function Logo({
  size = 30,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 32 32'
      fill='none'
      className={className}
      role='img'
      aria-label='Budget Brain'
    >
      <rect
        x='1'
        y='1'
        width='30'
        height='30'
        rx='6.5'
        fill={BRAND_INDIGO}
      />
      <BrainMarkWhitePaths />
    </svg>
  );
}