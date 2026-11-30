import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { copy } from '../content/copy.ts';
import { SITE_URL, siteName } from '../content/site.ts';

// The share card for every page, drawn like the home hero. Rendered once at build time
// (force-static), so the fonts are read from the repo then and never fetched from a font host.
export const dynamic = 'force-static';

const HOST = new URL(SITE_URL).host;
export const alt = `${copy.meta.title}. Every project on ${HOST} is tested nightly.`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAPER = '#f4f2ec';
const INK = '#15171a';
const INK_2 = '#3a3e44';
const MUTED = '#5d626a';
const PROOF = '#0a6e43';

const font = (file: string) => readFile(join(process.cwd(), 'assets/fonts', file));

export default async function Image() {
  const [serif, serifItalic, mono] = await Promise.all([
    font('instrument-serif/InstrumentSerif-Regular.ttf'),
    font('instrument-serif/InstrumentSerif-Italic.ttf'),
    font('jetbrains-mono/JetBrainsMono-Regular.ttf'),
  ]);
  const words = copy.hero.headline.split(' ');
  const last = words.pop();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px 64px',
          background: PAPER,
          color: INK,
          fontFamily: 'Instrument Serif',
        }}
      >
        <div style={{ display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 22, letterSpacing: '0.14em', color: MUTED }}>
          {copy.hero.role.toUpperCase()}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 56, color: INK_2 }}>{siteName}</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', fontSize: 140, lineHeight: 1, letterSpacing: '-0.025em' }}>
            <span>{words.join(' ')}&nbsp;</span>
            <span style={{ fontStyle: 'italic' }}>{last}</span>
            <span
              style={{ width: 20, height: 20, margin: '0 0 22px 8px', borderRadius: 10, background: PROOF }}
            />
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            borderTop: `1px solid ${INK}`,
            paddingTop: 24,
            fontFamily: 'JetBrains Mono',
            fontSize: 24,
            color: INK_2,
          }}
        >
          {`${HOST} · every project tested nightly`}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Instrument Serif', data: serif, style: 'normal', weight: 400 },
        { name: 'Instrument Serif', data: serifItalic, style: 'italic', weight: 400 },
        { name: 'JetBrains Mono', data: mono, style: 'normal', weight: 400 },
      ],
    },
  );
}
