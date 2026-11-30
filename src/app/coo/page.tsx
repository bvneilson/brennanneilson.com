import { CooPage } from '../../components/coo-page.tsx';
import { coo } from '../../content/coo.ts';
import { fullTitle, pageMetadata } from '../../lib/metadata.ts';
import { fetchStats, fetchTruthResults } from '../../lib/site-data.ts';

// Per request, like home: a live number that goes stale comes off on the next view (R32).
export const dynamic = 'force-dynamic';

export const generateMetadata = pageMetadata({
  path: '/coo',
  title: fullTitle(coo.meta.title),
  description: coo.meta.description,
});

export default async function Coo() {
  const [truth, stats] = await Promise.all([fetchTruthResults(), fetchStats()]);
  return <CooPage truth={truth} stats={stats} now={new Date()} />;
}
