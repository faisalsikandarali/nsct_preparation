import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Why HEC NSCT? Eligibility, Schedule, Benefits, Drawbacks & Test Centers Pakistan',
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

export default function WhyNsctLayout({ children }: { children: React.ReactNode }) {
  return children;
}
