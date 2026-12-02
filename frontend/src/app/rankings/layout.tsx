import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT Top 10 Rankings — Speed & Accuracy Leaderboard Pakistan',
  description:
    'See Pakistan’s Top 10 HEC NSCT competitors ranked by accuracy, fewest wrong answers, and fastest response speed per question. Compete with students from NUST, FAST, COMSATS, UET, PUCIT & more.',
  path: '/rankings',
  keywords: [
    'HEC NSCT leaderboard',
    'HEC NSCT top 10 rankings',
    'NSCT Pakistan student rankings',
  ],
});

export default function RankingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
