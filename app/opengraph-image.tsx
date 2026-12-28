import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';

export const alt =
  'Budget Brain — zero-based budgeting app that works with ChatGPT, Claude, or Grok';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const tilePath = path.join(process.cwd(), 'lib/brand/svg/favicon.svg');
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
          justifyContent: 'space-between',
          background: '#08090a',
          padding: '64px 72px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <img src={brain} alt='' width={64} height={64} />
          <span
            style={{
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: '-0.035em',
              color: '#f7f8f8',
            }}
          >
            Budget Brain
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <span
            style={{
              fontSize: 58,
              fontWeight: 600,
              letterSpacing: '-0.04em',
              lineHeight: 1.08,
              color: '#f7f8f8',
              maxWidth: 980,
            }}
          >
            The budgeting system your agent can actually use.
          </span>
          <span
            style={{
              fontSize: 26,
              color: '#9a9ca6',
              maxWidth: 860,
            }}
          >
            Zero-based envelopes. Bring ChatGPT, Claude, or Grok.
          </span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: 999,
              background: '#5e6ad2',
            }}
          />
          <span style={{ fontSize: 22, color: '#8a8f98' }}>
            www.budgetbrain.io
          </span>
        </div>
      </div>
    ),
    size,
  );
}
