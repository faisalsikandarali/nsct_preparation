import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: '100-MCQ HEC NSCT Timed Mock Test',
  description:
    'Take the official-style 100-MCQ, 120-minute HEC NSCT weighted mock test with randomized questions across all 10 computing categories, instant scoring, subject-wise breakdown, and explanations.',
  path: '/mock-test',
  keywords: [
    'HEC NSCT 100 MCQ mock test',
    'NSCT timed mock test 120 minutes',
    'free NSCT online mock exam',
    'NSCT full length mock test Pakistan',
  ],
});

export default function MockTestLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
