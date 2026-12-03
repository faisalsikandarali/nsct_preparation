import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT 2027 Preparation Blog — Study Guides, Big-O & SQL Cheat Sheets',
  description:
    'Read expert HEC NSCT 2027 preparation articles, Big-O complexity cheat sheets, SQL normalization & ACID guides, and exam-day pacing strategies for Pakistani computing students.',
  path: '/blog',
  keywords: [
    'HEC NSCT 2027 preparation tips',
    'HEC NSCT study blog',
    'NSCT Big-O cheat sheet',
    'NSCT SQL normalization guide',
  ],
});

const BLOG_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
  ],
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(BLOG_SCHEMA) }}
      />
      {children}
    </>
  );
}
