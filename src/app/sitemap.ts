import type { MetadataRoute } from 'next';
import { PAGE_PATHS, SITE_URL } from '../content/site.ts';

// No lastModified: every page renders per request from live results, so there is no true date to give.
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGE_PATHS.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
