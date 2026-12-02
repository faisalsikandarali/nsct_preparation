import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT Syllabus 2026 — 10 Subjects & 149 Topics',
  description:
    'Complete HEC National Skill Competency Test (NSCT) syllabus breakdown for Pakistani CS, SE & IT students: 10 official areas, exact paper weightages (20% Algorithms, 15% Programming, 12% Data Structures, 12% Databases), and all 149 topics.',
  path: '/syllabus',
  keywords: [
    'HEC NSCT syllabus',
    'NSCT syllabus 2026',
    'NSCT 149 topics',
    'HEC NSCT subject weightage',
    'NSCT computer science syllabus Pakistan',
  ],
});

const SYLLABUS_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Syllabus', item: `${SITE_URL}/syllabus` },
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
