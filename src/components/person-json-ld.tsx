import { GITHUB_URL, LINKEDIN_URL, SITE_URL, siteName } from '../content/site.ts';

/** Who the site is about, for search engines. No email and no employer, same as the HTML. */
export const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: siteName,
  url: SITE_URL,
  jobTitle: 'AI and full-stack engineer',
  sameAs: [GITHUB_URL, LINKEDIN_URL],
} as const;

/** The home page's structured data. `<` is escaped so no value can close the script tag early. */
export function PersonJsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c') }}
    />
  );
}
