import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Free HEC NSCT 2027 Practice MCQs — Computing Core & Topic Quizzes',
  description:
    'Practice subject-wise and topic-wise HEC NSCT 2027 MCQs with detailed explanations across all 10 Computing Core courses, calibrated for Pakistani BS computing students.',
  path: '/practice',
  keywords: [
    'HEC NSCT 2027 practice test',
    'HEC NSCT online MCQs',
    'HEC NSCT mock test free',
    'NSCT timed quiz Pakistan',
  ],
});

const PRACTICE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Practice MCQs', item: `${SITE_URL}/practice` },
  ],
};

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PRACTICE_SCHEMA) }}
      />
      {children}
    </>
  );
}
