'use client';

import { useId, type SVGProps } from 'react';

export const BRAND_INDIGO = '#5E6AD2';

const BOLT_PATH =
  'M38 3 19 35h11l-4 26 20-34H35Z';

function MarkBoltMask({ maskId }: { maskId: string }) {
  return (
    <mask
      id={maskId}
      maskUnits='userSpaceOnUse'
      x='0'
      y='0'
      width='64'
      height='64'
    >
      <rect
        width='64'
        height='64'
        fill='#fff'
      />
      <path
        d={BOLT_PATH}
        fill='#000'
        stroke='#000'
        strokeWidth='3'
        strokeLinejoin='round'
      />
    </mask>
  );
}

function MarkShapes({
  maskId,
  fill,
}: {
  maskId: string;
  fill: string;
}) {
  return (
    <g mask={`url(#${maskId})`}>
      <g fill={fill}>
        <circle
          cx='23'
          cy='18'
          r='10'
        />
        <circle
          cx='17'
          cy='32'
          r='11'
        />
        <circle
          cx='23'
          cy='46'
          r='10'
        />
        <rect
          x='20'
          y='8'
          width='11'
          height='48'
          rx='5'
        />
        <circle
          cx='41'
          cy='18'
          r='10'
        />
        <circle
          cx='47'
          cy='32'
          r='11'
        />
        <circle
          cx='41'
          cy='46'
          r='10'
        />
        <rect
          x='33'
          y='8'
          width='11'
          height='48'
          rx='5'
        />
      </g>
    </g>
  );
}

/** Brain + bolt mark from brand-v2 `mark.svg` — uses currentColor in UI chrome. */
export function BrainMark({
  'aria-label': ariaLabel,
  ...props
}: SVGProps<SVGSVGElement>) {
  const maskId = useId().replace(/:/g, '');
  return (
    <svg
      viewBox='0 0 64 64'
      fill='none'
      {...props}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <defs>
        <MarkBoltMask maskId={maskId} />
      </defs>
      <MarkShapes
        maskId={maskId}
        fill='currentColor'
      />
    </svg>
  );
}

/** White mark paths for indigo tiles (favicons / OG), 51/64 scale inside a 64px tile. */
export function BrainMarkOnIndigoTile(props: SVGProps<SVGSVGElement>) {
  const maskId = useId().replace(/:/g, '');
  return (
    <svg
      viewBox='0 0 64 64'
      fill='none'
      aria-hidden
      {...props}
    >
      <defs>
        <MarkBoltMask maskId={maskId} />
      </defs>
      <rect
        width='64'
        height='64'
        rx='15'
        fill={BRAND_INDIGO}
      />
      <g transform='translate(6.5 6.5) scale(0.796875)'>
        <MarkShapes
          maskId={maskId}
          fill='#fff'
        />
      </g>
    </svg>
  );
}