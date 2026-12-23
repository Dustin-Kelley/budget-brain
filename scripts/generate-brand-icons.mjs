/**
 * Rasterize lib/brand/svg sources into favicons and PWA icons.
 * Run: node scripts/generate-brand-icons.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const svgDir = path.join(root, 'lib/brand/svg');
const iconDir = path.join(root, 'public/icons');
const appDir = path.join(root, 'app');

async function readSvg(name) {
  return readFile(path.join(svgDir, name));
}

const favicon64 = await readSvg('favicon.svg');
const favicon32 = await readSvg('favicon-32.svg');
const appIcon = await readSvg('app-icon-ios-1024.svg');

const pngJobs = [
  { file: 'favicon-16x16.png', input: favicon64, size: 16 },
  { file: 'favicon-32x32.png', input: favicon32, size: 32 },
  { file: 'favicon-48x48.png', input: favicon64, size: 48 },
  { file: 'icon-192.png', input: appIcon, size: 192 },
  { file: 'icon-512.png', input: appIcon, size: 512 },
  { file: 'apple-touch-icon.png', input: appIcon, size: 180 },
];

for (const { file, input, size } of pngJobs) {
  const png = await sharp(input).resize(size, size, { fit: 'fill' }).png().toBuffer();
  await writeFile(path.join(iconDir, file), png);
}

const maskable = await sharp(appIcon)
  .resize(512, 512, { fit: 'fill' })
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

function buildIco(images) {
  const count = images.length;
  const headerBytes = 6 + count * 16;
  let dataOffset = headerBytes;
  const parts = images.map(({ size, png }) => {
    const entry = { size, png, offset: dataOffset };
    dataOffset += png.length;
    return entry;
  });

  const ico = Buffer.alloc(dataOffset);
  ico.writeUInt16LE(0, 0);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(count, 4);

  let dirPos = 6;
  for (const { size, png, offset } of parts) {
    const dim = size >= 256 ? 0 : size;
    ico.writeUInt8(dim, dirPos);
    ico.writeUInt8(dim, dirPos + 1);
    ico.writeUInt8(0, dirPos + 2);
    ico.writeUInt8(0, dirPos + 3);
    ico.writeUInt16LE(1, dirPos + 4);
    ico.writeUInt16LE(32, dirPos + 6);
    ico.writeUInt32LE(png.length, dirPos + 8);
    ico.writeUInt32LE(offset, dirPos + 12);
    dirPos += 16;
  }

  for (const { png, offset } of parts) {
    png.copy(ico, offset);
  }

  return ico;
}

const icoSizes = [16, 32];
const icoImages = [];
for (const size of icoSizes) {
  const input = size <= 16 ? favicon64 : favicon32;
  const png = await sharp(input)
    .resize(size, size, { fit: 'fill' })
    .png()
    .toBuffer();
  icoImages.push({ size, png });
}
const faviconIco = buildIco(icoImages);
await writeFile(path.join(root, 'app/favicon.ico'), faviconIco);
await writeFile(path.join(iconDir, 'favicon.ico'), faviconIco);

await writeFile(path.join(appDir, 'apple-icon.png'), await sharp(appIcon).resize(180, 180).png().toBuffer());

console.log('Wrote brand PNG/ICO icons from lib/brand/svg/');