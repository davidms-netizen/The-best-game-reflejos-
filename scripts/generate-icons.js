import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'public', 'icons');
await mkdir(outputDirectory, { recursive: true });

function createIconSvg(maskable = false) {
  const inset = maskable ? 86 : 28;
  const size = 512 - inset * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="#080a0b"/>
    <rect x="${inset}" y="${inset}" width="${size}" height="${size}" rx="${maskable ? 88 : 44}" fill="#101617" stroke="#e44872" stroke-width="${maskable ? 12 : 9}"/>
    <path d="M142 158h38v126l66-76h47l-70 79 74 77h-49l-68-73v73h-38z" fill="#f3f0e5"/>
    <path d="M278 168c-17-10-37-15-57-15-40 0-67 21-67 52 0 29 20 43 59 52l17 4c18 4 25 10 25 20 0 12-12 20-31 20-23 0-47-10-65-27l-22 31c22 21 54 33 88 33 45 0 73-22 73-58 0-29-18-45-57-54l-20-5c-17-4-24-9-24-18 0-10 10-17 26-17 17 0 35 6 50 17z" fill="#ff6a8b" transform="translate(85 0)"/>
    <circle cx="386" cy="142" r="13" fill="#67d9c2"/>
  </svg>`;
}

for (const size of [180, 192, 512]) {
  await sharp(Buffer.from(createIconSvg())).resize(size, size).png().toFile(path.join(outputDirectory, `icon-${size}.png`));
}
await sharp(Buffer.from(createIconSvg(true)))
  .resize(512, 512)
  .png()
  .toFile(path.join(outputDirectory, 'icon-maskable-512.png'));
