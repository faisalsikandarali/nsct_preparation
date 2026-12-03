import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT 2027 Syllabus — Computing Core & Domain Courses',
  description:
    'Complete HEC NSCT 2027 syllabus breakdown: Section I Computing Core (75% of Part A across 10 courses, 10% each) and Section II Programme-Specific Domain Core (25% of Part A across 3 courses for CS, SE, AI, DS, Cyber Security, IT, and more).',
  path: '/syllabus',
  keywords: [
    'HEC NSCT 2027 syllabus',
    'NSCT 2027 Computing Core',
    'NSCT 2027 Domain Core',
    'NSCT BS CS SE AI DS syllabus',
    'NSCT 2027 course weightage',
  ],
});

const SYLLABUS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'NSCT 2027 Syllabus', item: `${SITE_URL}/syllabus` },
  ],
};

export default function SyllabusLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(SYLLABUS_SCHEMA) }}
      />
      {children}
    </>
  );
}
