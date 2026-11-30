import type { ResolvedMetadata } from 'next';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import denylist from '../scripts/privacy-denylist.json';
import { scanText } from '../scripts/privacy-scan.ts';
import { metadata as layout } from '../src/app/layout.tsx';
import * as home from '../src/app/page.tsx';
import * as cooPage from '../src/app/coo/page.tsx';
import * as resumePage from '../src/app/resume/page.tsx';
import * as verifiedPage from '../src/app/verified/page.tsx';
import robots from '../src/app/robots.ts';
import sitemap from '../src/app/sitemap.ts';
import { personJsonLd } from '../src/components/person-json-ld.tsx';
import { coo } from '../src/content/coo.ts';
import { copy } from '../src/content/copy.ts';
import { EMAIL_PARTS, GITHUB_URL, LINKEDIN_URL, PAGE_PATHS } from '../src/content/site.ts';

// next/font only runs inside the Next compiler. The layout's metadata doesn't depend on it.
vi.mock('next/font/google', () => {
  const font = () => ({ className: '', variable: '', style: { fontFamily: '' } });
  return { Instrument_Sans: font, Instrument_Serif: font, JetBrains_Mono: font };
});

const ORIGIN = 'https://brennanneilson.com';
const OG_IMAGE = { url: `${ORIGIN}/opengraph-image?abc`, width: 1200, height: 630, type: 'image/png', alt: 'share card' };
/** What Next hands a page: the layout's resolved metadata, share image included. */
const parent = Promise.resolve({ openGraph: { images: [OG_IMAGE] } } as unknown as ResolvedMetadata);

const PAGES = [
  { path: '/', mod: home, title: copy.meta.title, description: copy.meta.description },
  { path: '/coo', mod: cooPage, title: 'The COO · Brennan Neilson', description: coo.meta.description },
  { path: '/resume', mod: resumePage, title: 'Resume · Brennan Neilson', description: copy.resume.description },
  { path: '/verified', mod: verifiedPage, title: 'Verified · Brennan Neilson', description: copy.verified.description },
];

describe('root layout metadata', () => {
  it('resolves every relative URL against the canonical domain', () => {
    expect(String(layout.metadataBase)).toBe(`${ORIGIN}/`);
  });

  it('titles pages "<page> · Brennan Neilson", with the home title as the default', () => {
    expect(layout.title).toEqual({ default: copy.meta.title, template: '%s · Brennan Neilson' });
    expect(layout.description).toBe(copy.meta.description);
  });

  it('gives any page without its own tags a full Open Graph card', () => {
    expect(layout.openGraph).toEqual({
      siteName: 'Brennan Neilson',
      type: 'website',
      locale: 'en_US',
      title: copy.meta.title,
      description: copy.meta.description,
    });
  });

  it('asks for the large Twitter card', () => {
    expect(layout.twitter).toEqual({ card: 'summary_large_image' });
  });
});

describe('page metadata', () => {
  it('covers every page in the sitemap', () => {
    expect(PAGES.map((p) => p.path)).toEqual([...PAGE_PATHS]);
  });

  it.each(PAGES)('$path has its canonical path and an Open Graph card that matches its title', async (page) => {
    const meta = await page.mod.generateMetadata({}, parent);
    expect(meta.title).toEqual({ absolute: page.title });
    expect(meta.description).toBe(page.description);
    expect(meta.alternates).toEqual({ canonical: page.path });
    expect(meta.openGraph).toEqual({
      siteName: 'Brennan Neilson',
      type: 'website',
      locale: 'en_US',
      title: page.title,
      description: page.description,
      url: page.path,
      images: [OG_IMAGE],
    });
  });
});

describe('robots.txt', () => {
  it('allows everything and points at the sitemap', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', allow: '/' }, sitemap: `${ORIGIN}/sitemap.xml` });
  });
});

describe('sitemap.xml', () => {
  it('lists every page on the canonical domain', () => {
    expect(sitemap()).toEqual([
      { url: `${ORIGIN}/` },
      { url: `${ORIGIN}/coo` },
      { url: `${ORIGIN}/resume` },
      { url: `${ORIGIN}/verified` },
    ]);
  });
});

describe('Person JSON-LD', () => {
  const NOW = new Date('2026-11-23T15:00:00.000Z');
  const ldScripts = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => m[1]);

  // The pages fetch live results. A failed fetch renders them without, which is all this needs.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('unavailable', { status: 503 })));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('describes Brennan on the home page', async () => {
    const scripts = ldScripts(renderToStaticMarkup(await home.default()));
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0])).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Brennan Neilson',
      url: ORIGIN,
      jobTitle: 'AI and full-stack engineer',
      sameAs: [GITHUB_URL, LINKEDIN_URL],
    });
  });

  it('holds no email address and nothing the privacy scan flags', async () => {
    const [json] = ldScripts(renderToStaticMarkup(await home.default()));
    expect(json).not.toMatch(/email|mailto/i);
    expect(json).not.toContain(`${EMAIL_PARTS.user}@`);
    expect(json).not.toContain(EMAIL_PARTS.domain);
    expect(scanText('person-json-ld', JSON.stringify(personJsonLd), new Set(denylist.hashes))).toEqual([]);
  });

  it('is on the home page only', async () => {
    for (const html of [
      renderToStaticMarkup(await cooPage.default()),
      renderToStaticMarkup(await resumePage.default()),
      renderToStaticMarkup(await verifiedPage.default()),
    ]) {
      expect(ldScripts(html)).toEqual([]);
    }
  });
});
