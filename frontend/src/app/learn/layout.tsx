import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'NSCT 2027 Learning Center — 10 Core Courses & 10 BS Programmes',
  description:
    'Learn every HEC NSCT 2027 subject from beginner to exam-ready level: 10 Computing Core courses (75% of Part A), 10 BS programmes with 30 Domain Core courses (25% of Part A), lessons, code examples, and MCQ practice.',
  path: '/learn',
  keywords: [
    'NSCT 2027 learning center',
    'HEC NSCT study material',
    'NSCT Computing Core lessons',
    'NSCT Domain Core courses',
    'learn computer science for HEC NSCT',
  ],
});

const LEARN_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Learning Center', item: `${SITE_URL}/learn` },
  ],
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(LEARN_SCHEMA) }}
      />
      {children}
    </>
  );
}
