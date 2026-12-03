import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Why HEC NSCT 2027? Registration, Eligibility & CBT Test Centers',
  description:
    'Complete guide to the free mandatory HEC NSCT 2027 for 7th & 8th semester computing students: university focal person registration, nsct.hec.gov.pk, January 2027 sitting, 2h 30m Part A + Part B format, and Pakistan CBT centers.',
  path: '/why-nsct',
  keywords: [
    'why HEC NSCT 2027',
    'HEC NSCT mandatory 7th 8th semester',
    'HEC NSCT focal person registration',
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
