import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Why HEC NSCT? Eligibility, Schedule & Test Centers',
  description:
    'Complete guide to the HEC National Skill Competency Test (NSCT) in Pakistan: what it is, when it is held, who is eligible (7th & 8th semester CS/SE/IT), benefits, drawbacks of skipping, and interactive city-wise test center finder across 100+ Pakistani cities.',
  path: '/why-nsct',
  keywords: [
    'why HEC NSCT',
    'HEC NSCT test centers Pakistan',
    'HEC NSCT eligibility 7th 8th semester',
    'HEC NSCT schedule date 2026',
    'what happens if I miss HEC NSCT',
    'nsct.hec.gov.pk test centers',
    'HEC Virtual University CBT centers',
  ],
});

const WHY_NSCT_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Why NSCT', item: `${SITE_URL}/why-nsct` },
  ],
};

export default function WhyNsctLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(WHY_NSCT_SCHEMA) }}
      />
      {children}
    </>
  );
}
