import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Why HEC NSCT 2027? Eligibility, Sittings & Test Centers',
  description:
    'Complete guide to the mandatory HEC NSCT 2027 for 7th & 8th semester computing students: two sittings (January + improvement), 2h 30m Part A + Part B format, 10 eligible BS programmes, benefits, and city-wise test centers across Pakistan.',
  path: '/why-nsct',
  keywords: [
    'why HEC NSCT 2027',
    'HEC NSCT mandatory 7th 8th semester',
    'HEC NSCT test centers Pakistan',
    'HEC NSCT January sitting 2027',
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
