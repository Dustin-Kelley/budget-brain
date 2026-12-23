import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'Budget Brain';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const tilePath = path.join(
    process.cwd(),
    'lib/brand/svg/favicon.svg',
  );
  const tileSvg = await readFile(tilePath, 'utf8');
  const brain = `data:image/svg+xml,${encodeURIComponent(tileSvg)}`;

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
            letterSpacing: '-0.035em',
            color: '#f7f8f8',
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