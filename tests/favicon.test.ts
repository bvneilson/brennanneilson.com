import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// src/app/favicon.ico is drawn from icon.svg by scripts/favicon.ts. If this fails, run `npm run favicon`.
const ico = readFileSync(new URL('../src/app/favicon.ico', import.meta.url));
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

describe('src/app/favicon.ico', () => {
  it('is a real ICO holding a 16, 32 and 48 px PNG', () => {
    expect(ico.readUInt16LE(0)).toBe(0);
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    const sizes = [];
    for (let i = 0; i < count; i++) {
      const entry = 6 + 16 * i;
      const [length, offset] = [ico.readUInt32LE(entry + 8), ico.readUInt32LE(entry + 12)];
      const png = ico.subarray(offset, offset + length);
      expect(png.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
      // The PNG's own IHDR width and height agree with the directory entry.
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([ico[entry], ico[entry + 1]]);
      sizes.push(ico[entry]);
    }
    expect(sizes).toEqual([16, 32, 48]);
  });
});
