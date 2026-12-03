import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Free Student Sign Up | Start NSCT 2027 Prep',
  description:
    'Register free on nsctpreparation to practice HEC NSCT 2027 MCQs, Part A CBT mocks, Part B Prompt Writing, and join Pakistan Top 10 rankings.',
  path: '/signup',
  noIndex: true,
});

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
