import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT 2027 Top 10 Rankings — Speed & Accuracy Leaderboard Pakistan',
  description:
    'See Pakistan’s Top 10 HEC NSCT 2027 competitors ranked by accuracy, fewest wrong answers, and fastest response speed per question. Compete with students from NUST, FAST, COMSATS, UET, PUCIT & more.',
  path: '/rankings',
  keywords: [
    'HEC NSCT 2027 leaderboard',
    'HEC NSCT top 10 rankings',
    'NSCT Pakistan student rankings',
  ],
});

const RANKINGS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Top 10 Rankings', item: `${SITE_URL}/rankings` },
  ],
};

export default function RankingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(RANKINGS_SCHEMA) }}
      />
      {children}
    </>
  );
}
