import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'What is HEC NSCT? Complete Exam Guide, Pattern & Preparation Strategy',
  description:
    'Everything Pakistani students need to know about the HEC National Skill Competency Test (NSCT): exam structure (100 MCQs in 120 minutes), subject weights, eligibility, scoring strategy, and high-yield preparation tips.',
  path: '/exam-guide',
  keywords: [
    'what is HEC NSCT',
    'HEC NSCT exam guide',
    'HEC NSCT passing marks',
    'HEC NSCT paper pattern Pakistan',
    'how to prepare for HEC NSCT',
  ],
});

export default function ExamGuideLayout({ children }: { children: React.ReactNode }) {
  return children;
}
