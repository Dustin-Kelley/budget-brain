/**
 * Budget Brain app mark — brain outline, bolt, and rounded-square frame from
 * the 1408×1408 brand icon. Inline SVG keeps chrome crisp; fixed brand colors
 * (white on black) match favicons and the PWA, not theme text color.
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
        fill='#000000'
      />
      <rect
        x='1.5'
        y='1.5'
        width='29'
        height='29'
        rx='6'
        stroke='#434445'
        strokeWidth='1.1'
      />
      <g
        stroke='#ffffff'
        strokeWidth='1.35'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      >
        <path d='M13.1 6.2a2.9 2.9 0 0 0-4.7 1.8 2.8 2.8 0 0 0-2.6 3 2.8 2.8 0 0 0-1 4.5 2.9 2.9 0 0 0 1.4 4.1 2.9 2.9 0 0 0 3 3.1 2.9 2.9 0 0 0 3.9 1.3' />
        <path d='M18.9 6.2a2.9 2.9 0 0 1 4.7 1.8 2.8 2.8 0 0 1 2.6 3 2.8 2.8 0 0 1 1 4.5 2.9 2.9 0 0 1-1.4 4.1 2.9 2.9 0 0 1-3 3.1 2.9 2.9 0 0 1-3.9 1.3' />
        <path
          d='M9 10.5a1.8 1.8 0 0 0 2 1.6M9.2 17.6a1.8 1.8 0 0 1 2 1.4'
          opacity='.55'
        />
        <path
          d='M23 10.5a1.8 1.8 0 0 1-2 1.6M22.8 17.6a1.8 1.8 0 0 0-2 1.4'
          opacity='.55'
        />
      </g>
      <path
        d='M17.1 5.1 12.4 15.5h3.1l-1 9.8L20.6 14.9h-3.2l-.3-9.8Z'
        fill='#ffffff'
      />
    </svg>
  );
}