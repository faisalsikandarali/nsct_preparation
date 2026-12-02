import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Create Free Account — nsctpreparation',
  description:
    'Register free on nsctpreparation to practice HEC NSCT MCQs, track 149 official topics, and join Pakistan Top 10 rankings.',
  path: '/signup',
  noIndex: true,
});

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
