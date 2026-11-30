import type { Metadata, ResolvingMetadata } from 'next';
import { siteName } from '../content/site.ts';

/** A page's full title, as its tab and its share card show it. The layout's title template uses this too. */
export const fullTitle = (title: string): string => `${title} · ${siteName}`;

export const openGraphBase = { siteName, type: 'website', locale: 'en_US' } as const;

/**
 * A page's `generateMetadata`: its title and description, its canonical path, and Open Graph tags
 * that say the same thing. Next merges metadata shallowly, so a page that sets `openGraph` drops
 * the layout's, share image included. This carries the image over from the parent and builds the
 * rest in full. Paths resolve against the layout's `metadataBase`.
 */
export function pageMetadata({ path, title, description }: { path: string; title: string; description: string }) {
  return async (_props: unknown, parent: ResolvingMetadata): Promise<Metadata> => ({
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { ...openGraphBase, title, description, url: path, images: (await parent).openGraph?.images },
  });
}
