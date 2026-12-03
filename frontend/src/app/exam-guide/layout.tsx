import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT 2027 Exam Guide | Part A, Prompt Writing & Pattern',
  description:
    'Complete guide to the official HEC NSCT 2027 format (2 hours 30 minutes): Part A MCQs (2 hours, ~50–70 questions, 75% Computing Core + 25% Domain Core, no negative marking) and Part B Prompt Writing (30 minutes, 100 marks across C1–C5 criteria).',
  path: '/exam-guide',
  keywords: [
    'HEC NSCT 2027 exam guide',
    'NSCT 2027 paper pattern',
    'NSCT 2027 Part A Part B',
    'NSCT 2027 prompt writing rubric',
    'NSCT 2027 2 hours 30 minutes',
  ],
});

const EXAM_GUIDE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'NSCT 2027 Exam Guide', item: `${SITE_URL}/exam-guide` },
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
