import type { SVGProps } from 'react';

const BRAIN_STROKE = 1.35;

function brainPaths(stroke: string) {
  return (
    <g
      stroke={stroke}
      strokeWidth={BRAIN_STROKE}
      strokeLinecap='round'
      strokeLinejoin='round'
      fill='none'
    >
      <path d='M13.1 6.2a2.9 2.9 0 0 0-4.7 1.8 2.8 2.8 0 0 0-2.6 3 2.8 2.8 0 0 0-1 4.5 2.9 2.9 0 0 0 1.4 4.1 2.9 2.9 0 0 0 3 3.1 2.9 2.9 0 0 0 3.9 1.3' />
      <path d='M18.9 6.2a2.9 2.9 0 0 1 4.7 1.8 2.8 2.8 0 0 1 2.6 3 2.8 2.8 0 0 1 1 4.5 2.9 2.9 0 0 1-1.4 4.1 2.9 2.9 0 0 1-3 3.1 2.9 2.9 0 0 1-3.9 1.3' />
      <path
        d='M9 10.5a1.8 1.8 0 0 0 2 1.6M9.2 17.6a1.8 1.8 0 0 1 2 1.4'
        opacity={0.55}
      />
      <path
        d='M23 10.5a1.8 1.8 0 0 1-2 1.6M22.8 17.6a1.8 1.8 0 0 0-2 1.4'
        opacity={0.55}
      />
    </g>
  );
}

/** White brain lobes for the indigo app icon. */
export function BrainMarkWhite(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox='0 0 32 32'
      fill='none'
      aria-hidden
      {...props}
    >
      {brainPaths('#ffffff')}
    </svg>
  );
}

/** Brain paths only, for nesting inside the app icon svg. */
export function BrainMarkWhitePaths() {
  return brainPaths('#ffffff');
}

/** Brain outline for wordmarks — uses currentColor on light and dark chrome. */
export function BrainMarkMono(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox='0 0 32 32'
      fill='none'
      aria-hidden
      {...props}
    >
      {brainPaths('currentColor')}
    </svg>
  );
}

export const BRAND_INDIGO = '#5E6AD2';