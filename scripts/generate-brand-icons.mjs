/**
 * Rasterize lib/brand/app-icon.svg into PNG favicons and PWA icons.
 * Run: node scripts/generate-brand-icons.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const svgPath = path.join(root, 'lib/brand/app-icon.svg');
const svg = await readFile(svgPath);

const iconDir = path.join(root, 'public/icons');
const appDir = path.join(root, 'app');

const sizes = [
  { file: 'favicon-16x16.png', size: 16 },
  { file: 'favicon-32x32.png', size: 32 },
  { file: 'favicon-48x48.png', size: 48 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
];

for (const { file, size } of sizes) {
  const png = await sharp(svg).resize(size, size).png().toBuffer();
  await writeFile(path.join(iconDir, file), png);
}

const maskable = await sharp(svg)
  .resize(512, 512, { fit: 'contain', background: '#5E6AD2' })
  .extend({
    top: 64,
    bottom: 64,
    left: 64,
    right: 64,
    background: '#5E6AD2',
  })
  .resize(512, 512)
  .png()
  .toBuffer();
await writeFile(path.join(iconDir, 'icon-512-maskable.png'), maskable);

const faviconIco = await sharp(svg).resize(48, 48).png().toBuffer();
await writeFile(path.join(root, 'app/favicon.ico'), faviconIco);
await writeFile(path.join(iconDir, 'favicon.ico'), faviconIco);
await writeFile(path.join(appDir, 'apple-icon.png'), await sharp(svg).resize(180, 180).png().toBuffer());

console.log('Wrote brand PNG icons to public/icons and app/');