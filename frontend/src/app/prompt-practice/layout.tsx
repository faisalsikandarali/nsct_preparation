import type { Metadata } from 'next';
import { buildPageMetadata, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'NSCT 2027 Part B AI Prompt Writing Studio — 30-Min C1–C5 Simulator',
  description:
    'Practice HEC NSCT 2027 Part B AI prompt-writing tasks (300–600 words, 30-minute timer, 100 marks) aligned with the official C1–C5 assessment rubric.',
  path: '/prompt-practice',
  keywords: [
    'NSCT 2027 Part B',
    'NSCT AI prompt writing task',
    'NSCT 300 to 600 words prompt',
    'HEC NSCT C1 C5 rubric',
    'NSCT prompt writing studio',
    'computer science prompt engineering exam Pakistan',
  ],
});

const PROMPT_PRACTICE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Part B Prompt Writing Studio',
      item: `${SITE_URL}/prompt-practice`,
    },
  ],
};

export default function PromptPracticeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PROMPT_PRACTICE_SCHEMA) }}
      />
      {children}
    </>
  );
}
