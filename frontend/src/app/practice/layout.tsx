import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Free HEC NSCT Practice MCQs & Weighted Timed Mock Tests',
  description:
    'Practice subject-wise HEC NSCT MCQs with detailed explanations or attempt weighted timed mock tests calibrated to the official 100-MCQ, 120-minute Pakistan HEC NSCT exam format.',
  path: '/practice',
  keywords: [
    'HEC NSCT practice test',
    'HEC NSCT online MCQs',
    'HEC NSCT mock test free',
    'NSCT timed quiz Pakistan',
  ],
});

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
