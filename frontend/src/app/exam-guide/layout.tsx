import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'What is HEC NSCT? Exam Guide, Pattern & Strategy',
  description:
    'Everything Pakistani students need to know about the HEC National Skill Competency Test (NSCT): exam structure (100 MCQs in 120 minutes), subject weights, eligibility, scoring strategy, and high-yield preparation tips.',
  path: '/exam-guide',
  keywords: [
    'what is HEC NSCT',
    'HEC NSCT exam guide',
    'HEC NSCT passing marks',
    'HEC NSCT paper pattern Pakistan',
    'how to prepare for HEC NSCT',
  ],
});

const EXAM_GUIDE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Exam Guide', item: `${SITE_URL}/exam-guide` },
  ],
};

export default function ExamGuideLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(EXAM_GUIDE_SCHEMA) }}
      />
      {children}
    </>
  );
}
