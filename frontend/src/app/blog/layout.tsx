import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'HEC NSCT Preparation Blog — Study Guides, Big-O & SQL Cheat Sheets',
  description:
    'Read expert HEC NSCT preparation articles, Big-O complexity cheat sheets, SQL normalization & ACID guides, and exam-day pacing strategies for Pakistani computing students.',
  path: '/blog',
  keywords: [
    'HEC NSCT preparation tips',
    'HEC NSCT study blog',
    'NSCT Big-O cheat sheet',
    'NSCT SQL normalization guide',
  ],
});

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
