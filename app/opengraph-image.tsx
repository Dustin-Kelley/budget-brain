import { ImageResponse } from 'next/og';

export const alt = 'Budget Brain';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const BRAIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 32 32" fill="none">
  <rect x="1" y="1" width="30" height="30" rx="6.5" fill="#5E6AD2"/>
  <g stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M13.1 6.2a2.9 2.9 0 0 0-4.7 1.8 2.8 2.8 0 0 0-2.6 3 2.8 2.8 0 0 0-1 4.5 2.9 2.9 0 0 0 1.4 4.1 2.9 2.9 0 0 0 3 3.1 2.9 2.9 0 0 0 3.9 1.3"/>
    <path d="M18.9 6.2a2.9 2.9 0 0 1 4.7 1.8 2.8 2.8 0 0 1 2.6 3 2.8 2.8 0 0 1 1 4.5 2.9 2.9 0 0 1-1.4 4.1 2.9 2.9 0 0 1-3 3.1 2.9 2.9 0 0 1-3.9 1.3"/>
    <path d="M9 10.5a1.8 1.8 0 0 0 2 1.6M9.2 17.6a1.8 1.8 0 0 1 2 1.4" opacity=".55"/>
    <path d="M23 10.5a1.8 1.8 0 0 1-2 1.6M22.8 17.6a1.8 1.8 0 0 0-2 1.4" opacity=".55"/>
  </g>
</svg>`;

export default function OpenGraphImage() {
  const brain = `data:image/svg+xml,${encodeURIComponent(BRAIN_SVG)}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#08090a',
          gap: 28,
        }}
      >
        <img
          src={brain}
          alt=''
          width={120}
          height={120}
        />
        <span
          style={{
            fontSize: 56,
            fontWeight: 600,
            letterSpacing: '-0.03em',
            color: '#f1f2f4',
          }}
        >
          Budget Brain
        </span>
        <span
          style={{
            fontSize: 26,
            color: '#9a9ca6',
            marginTop: -12,
          }}
        >
          Plan the month. Track spending.
        </span>
      </div>
    ),
    size,
  );
}