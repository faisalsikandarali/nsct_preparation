import type { Metadata } from 'next';
import { buildPageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Prompt Writing — HEC NSCT 2027 Part B AI Prompt Simulator (C1–C5)',
  description:
    'Practice HEC NSCT 2027 Part B AI Prompt Writing online free: 30-minute timed simulator, 300–600 word scenario tasks, instant C1–C5 rubric scoring (100 marks), and model prompt feedback for Pakistani computing students.',
  path: '/prompt-practice',
  keywords: [
    'NSCT prompt writing',
    'HEC NSCT 2027 Part B prompt writing',
    'NSCT 2027 Part B',
    'NSCT AI prompt writing task',
    'NSCT prompt writing examples',
    'NSCT 300 to 600 words prompt',
    'HEC NSCT C1 C5 rubric',
    'NSCT prompt writing studio',
    'prompt engineering test Pakistan HEC',
    'computer science prompt writing exam Pakistan',
  ],
});

const PROMPT_PRACTICE_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/prompt-practice#webpage`,
      url: `${SITE_URL}/prompt-practice`,
      name: 'Prompt Writing — HEC NSCT 2027 Part B AI Prompt Simulator',
      description:
        '30-minute timed HEC NSCT 2027 Part B AI Prompt Writing practice studio aligned with the 100-mark C1–C5 assessment rubric and 300–600 word target.',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      inLanguage: 'en-PK',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Prompt Writing',
          item: `${SITE_URL}/prompt-practice`,
        },
      ],
    },
    {
      '@type': 'LearningResource',
      name: 'HEC NSCT 2027 Part B Prompt Writing Studio',
      description:
        'Interactive scenario-based AI prompt writing simulator (30 minutes, 300–600 words, 100 marks across C1–C5 criteria) for HEC NSCT 2027 candidates.',
      educationalLevel: 'Undergraduate Computing (7th & 8th Semester)',
      learningResourceType: 'Interactive Simulator',
      timeRequired: 'PT30M',
      isAccessibleForFree: true,
      provider: {
        '@type': 'EducationalOrganization',
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is HEC NSCT 2027 Part B Prompt Writing?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Part B of HEC NSCT 2027 is a 30-minute, 100-mark AI Prompt-Writing Task where computing students write a structured 300–600 word prompt for a real-world engineering scenario without external AI tools.',
          },
        },
        {
          '@type': 'Question',
          name: 'How is NSCT 2027 Part B Prompt Writing graded (C1–C5 Rubric)?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Submissions are evaluated out of 100 marks across five official criteria (C1–C5): Problem Framing & Role Clarity, Technical Requirements & Architecture, Constraints & Edge Cases, Output Format & Verification, and Engineering Precision.',
          },
        },
      ],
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
