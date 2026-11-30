// Draws src/app/icon.svg at 16, 32 and 48 px in Chromium and packs the PNGs into
// src/app/favicon.ico, for the clients that still ask for /favicon.ico. Run it after changing the SVG.
// Runs under plain `node` (R3): relative `.ts` imports and erasable syntax only.
//
//   npm run favicon

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const SVG = fileURLToPath(new URL('../src/app/icon.svg', import.meta.url));
const OUT = fileURLToPath(new URL('../src/app/favicon.ico', import.meta.url));
const ICO_SIZES = [16, 32, 48];

/** An ICO file holding PNG images, which every current browser reads. */
function packIco(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size % 256, 0); // width (0 means 256)
    entry.writeUInt8(size % 256, 1); // height
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

async function main(): Promise<void> {
  const src = `data:image/svg+xml;base64,${readFileSync(SVG).toString('base64')}`;
  const browser = await chromium.launch();
  try {
    const images: { size: number; png: Buffer }[] = [];
    for (const size of ICO_SIZES) {
      const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      await page.setContent(`<style>*{margin:0}</style><img src="${src}" width="${size}" height="${size}">`);
      await page.locator('img').evaluate((img: HTMLImageElement) => img.decode());
      images.push({ size, png: await page.screenshot({ omitBackground: true }) });
      await page.close();
    }
    writeFileSync(OUT, packIco(images));
    console.log(`wrote ${OUT} (${ICO_SIZES.join(', ')} px)`);
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
