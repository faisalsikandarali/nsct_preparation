import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us — nsctpreparation HEC NSCT Support',
  description:
    'Have a question, MCQ correction, or feedback about HEC NSCT preparation in Pakistan? Contact the nsctpreparation team.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
