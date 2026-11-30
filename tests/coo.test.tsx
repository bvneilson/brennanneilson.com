// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import denylist from '../scripts/privacy-denylist.json';
import { scanText } from '../scripts/privacy-scan.ts';
import { CooPage } from '../src/components/coo-page.tsx';
import { coo } from '../src/content/coo.ts';
import { projects } from '../src/content/projects.ts';
import type { Stats, TruthResults } from '../src/content/types.ts';

const NOW = new Date('2026-11-23T15:00:00.000Z');
const DAY = 24 * 3600_000;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

const stat = (metric: string, value: number, asOf: string) => ({
  metric,
  label: `${metric} label`,
  value,
  asOf,
  source: 'GitHub search API',
});
const stats = (...list: ReturnType<typeof stat>[]): Stats => ({ schemaVersion: 1, generatedAt: ago(0), stats: list });
const RUN = 'https://github.com/bvneilson/brennanneilson.com/actions/runs/123';
/** Every project passed its current claim `age` ms ago. */
const truth = (age: number): TruthResults => ({
  schemaVersion: 1,
  generatedAt: ago(age),
  runUrl: RUN,
  results: projects.map((p) => ({ slug: p.slug, claim: p.claim, status: 'pass', finishedAt: ago(age), runUrl: RUN })),
});

const numbers = () => within(screen.getByRole('region', { name: coo.numbers.heading }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('/coo', () => {
  it('says what the COO is in its heading and lede', () => {
    render(<CooPage truth={null} stats={null} now={NOW} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('COO');
    for (const p of coo.lede) expect(screen.getByText(p)).toBeTruthy();
  });

  it('draws the architecture as an ordered list of real text, order to live', () => {
    render(<CooPage truth={null} stats={null} now={NOW} />);
    const diagram = within(screen.getByRole('list', { name: coo.diagram.listLabel }));
    const steps = diagram.getAllByRole('listitem');
    expect(steps.map((li) => li.querySelector('h3')?.textContent)).toEqual(['Order', 'Plan', 'Build', 'Verify', 'Live']);
    for (const s of coo.diagram.steps) expect(diagram.getByText(s.body)).toBeTruthy();
  });

  it('shows a tile per fresh stat, reusing the home tiles, and hides a stale one', () => {
    render(<CooPage truth={null} stats={stats(stat('fresh', 1059, ago(60_000)), stat('stale', 61, ago(8 * DAY)))} now={NOW} />);
    expect(numbers().getByText('1,059')).toBeTruthy();
    expect(numbers().getByText('fresh label')).toBeTruthy();
    expect(numbers().queryByText('stale label')).toBeNull();
    expect(numbers().getAllByText(/GitHub search API/).length).toBe(1);
  });

  it('shows the home page products tile beside the stats, from the same results', () => {
    render(<CooPage truth={truth(3 * 3600_000)} stats={stats(stat('a', 1059, ago(0)), stat('b', 81, ago(0)))} now={NOW} />);
    const tiles = numbers().getAllByRole('listitem');
    expect(tiles).toHaveLength(3);
    const products = within(tiles[2]);
    expect(products.getByText(String(projects.length))).toBeTruthy();
    expect(products.getByText(/products, verified nightly/)).toBeTruthy();
    expect(products.getByText('3 hours ago')).toBeTruthy();
    expect(products.getByRole('link', { name: /every result/ }).getAttribute('href')).toBe('/verified');
  });

  it('drops the products tile when no walk passed in the last 48 hours', () => {
    render(<CooPage truth={truth(49 * 3600_000)} stats={stats(stat('a', 1059, ago(0)))} now={NOW} />);
    expect(numbers().getAllByRole('listitem')).toHaveLength(1);
    expect(numbers().queryByText(/verified nightly/)).toBeNull();
  });

  it('never shows a number it cannot source: no stats means a notice, not a tile', () => {
    const { container } = render(<CooPage truth={null} stats={null} now={NOW} />);
    expect(numbers().getByText(coo.numbers.unavailable)).toBeTruthy();
    expect(container.querySelectorAll('[data-tile]')).toHaveLength(0);
  });

  it('tells both incident stories, each with its fix', () => {
    render(<CooPage truth={null} stats={null} now={NOW} />);
    for (const story of coo.incidents.stories) {
      const card = within(screen.getByRole('article', { name: story.title }));
      for (const p of story.body) expect(card.getByText(p)).toBeTruthy();
      expect(card.getByText(story.fix)).toBeTruthy();
    }
    expect(coo.incidents.stories).toHaveLength(2);
  });

  it('links every claim back to /verified', () => {
    render(<CooPage truth={null} stats={null} now={NOW} />);
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/verified');
  });

  // The stories tell the incidents without a repo link (spec §7.5). The open-source link lives on the home page.
  it('links only pages that exist, and no open-source repo link', () => {
    render(<CooPage truth={null} stats={stats(stat('fresh', 1, ago(0)))} now={NOW} />);
    for (const a of screen.getAllByRole('link')) {
      expect(['/', '/verified', '/resume']).toContain((a.getAttribute('href') ?? '').split('#')[0]);
    }
  });
});

describe('/coo copy (R36, R40)', () => {
  const text = JSON.stringify(coo);
  it('names no domain in the incident stories', () => {
    expect(JSON.stringify(coo.incidents.stories)).not.toMatch(/\b[a-z0-9-]+\.(com|net|org|shop|store|co)\b/i);
  });

  it('passes the privacy scan, the hashed denylist included', () => {
    expect(scanText('src/content/coo.ts', text, new Set(denylist.hashes))).toEqual([]);
  });

  it('has no em dash, no semicolon, and no "hire me"', () => {
    expect(text).not.toMatch(/[—;]/);
    expect(text.toLowerCase()).not.toMatch(/hire me|open to work/);
  });
});
