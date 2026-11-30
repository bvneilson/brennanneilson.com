import { VerifiedPage } from '../../components/verified-page.tsx';
import { copy } from '../../content/copy.ts';
import { fullTitle, pageMetadata } from '../../lib/metadata.ts';
import { fetchTruthResults } from '../../lib/site-data.ts';

// Per request, like home, so both pages always read the same results (R32).
export const dynamic = 'force-dynamic';

export const generateMetadata = pageMetadata({
  path: '/verified',
  title: fullTitle(copy.verified.title),
  description: copy.verified.description,
});

export default async function Verified() {
  return <VerifiedPage truth={await fetchTruthResults()} now={new Date()} />;
}
