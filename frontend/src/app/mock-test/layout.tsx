import type { Metadata } from 'next';
import { buildPageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'NSCT 2027 Mock Test — Free Part A CBT Timed Mock Exam Pakistan',
  description:
    'Attempt a free HEC NSCT 2027 Part A CBT timed mock test (50–70 MCQs, 120 minutes, no negative marking) calibrated to 75% Computing Core + 25% Domain Core across all 10 BS programmes with instant score and Top 10 rankings.',
  path: '/mock-test',
  keywords: [
    // Primary Mock Test Keywords
    'NSCT 2027 mock test',
    'NSCT mock test',
    'mock test NSCT',
    'NSCT mock test preparation',
    'HEC NSCT 2027 mock test',
    'NSCT Part A CBT mock test',
    'NSCT 50 to 70 MCQs mock test',
    'NSCT online mock test',
    'free NSCT mock test',
    'NSCT timed mock test 120 minutes',
    'NSCT full length mock exam',
    'NSCT practice mock test',
    'HEC NSCT sample paper 2027',
    'HEC NSCT model paper 2027',
    'NSCT past papers online test',
    'NSCT online quiz Pakistan',
    'NSCT mock test with answers',
    'NSCT mock test with explanations',
    'NSCT weighted mock test',
    'NSCT mock exam simulator',
    'NSCT test simulator Pakistan',
    'NSCT preparation mock test',
    'NSCT test preparation online free',
    'HEC National Skill Competency Test mock test',
    'National Skill Competency Test online test',
    'HEC CS exit exam mock test',
    'NCEAC NSCT mock test',

    // Intent & Question Keywords
    'how to pass HEC NSCT mock test',
    'NSCT mock test score calculator',
    'NSCT passing marks mock test',
    'NSCT 60 questions 120 minutes test',
    'NSCT negative marking check',
    'NSCT mock test ranking Pakistan',
    'NSCT leaderboard mock test',
    'best website for NSCT mock test',
    'nsctpreparation mock test',

    // Degree & University Mock Keywords
    'BS CS NSCT mock test',
    'BS SE NSCT mock test',
    'BS IT NSCT mock test',
    'BS AI NSCT mock test',
    'BS Data Science NSCT mock test',
    '7th semester NSCT mock test',
    '8th semester NSCT mock test',
    'NUST NSCT mock test',
    'FAST NUCES NSCT mock test',
    'COMSATS NSCT mock test',
    'UET NSCT mock test',
    'PUCIT NSCT mock test',
    'GCUF NSCT mock test',
    'GIKI NSCT mock test',
    'NED NSCT mock test',
    'Bahria University NSCT mock test',
    'Air University NSCT mock test',
    'Virtual University NSCT mock test',

    // 10-Subject Mock Test Keywords
    'Problem Solving and Algorithms NSCT mock test',
    'Programming Fundamentals NSCT mock test',
    'Data Structures NSCT mock test',
    'Database Systems SQL NSCT mock test',
    'Software Engineering NSCT mock test',
    'Operating Systems NSCT mock test',
    'Computer Networks NSCT mock test',
    'OOP NSCT mock test',
    'Information Security and Web NSCT mock test',
    'Discrete Mathematics NSCT mock test',
  ],
});

const MOCK_TEST_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/mock-test#webpage`,
      url: `${SITE_URL}/mock-test`,
      name: 'HEC NSCT 2027 Part A CBT Timed Mock Test | nsctpreparation',
      description:
        'NSCT 2027 Part A CBT mock test (50–70 MCQs, 120 minutes) weighted 75% Computing Core and 25% Domain Core across all 10 BS programmes, with instant results and Top 10 rankings.',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      inLanguage: 'en-PK',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'NSCT 2027 Mock Test',
          item: `${SITE_URL}/mock-test`,
        },
      ],
    },
    {
      '@type': 'Quiz',
      name: 'HEC NSCT 2027 Part A Official Pattern CBT Mock Test',
      educationalLevel: 'Undergraduate Computing (10 HEC BS Programmes)',
      provider: {
        '@type': 'EducationalOrganization',
        name: SITE_NAME,
        url: SITE_URL,
      },
      timeRequired: 'PT120M',
      numberOfQuestions: 60,
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How does the HEC NSCT 2027 Part A CBT Mock Test work on nsctpreparation?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Select your BS programme and test size (including the recommended 60 MCQs / 120-minute Part A range). Questions are weighted 75% Computing Core and 25% Domain Core with no negative marking, instant grading, explanations, and Top 10 ranking submission for signed-in students.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is the HEC NSCT 2027 mock test free and does it count toward rankings?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, the NSCT 2027 Part A CBT mock test is 100% free. Signed-in students automatically have their mock score, accuracy, and speed saved to their Dashboard and Pakistan Top 10 Rankings.',
          },
        },
      ],
    },
  ],
};

export default function MockTestLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(MOCK_TEST_SCHEMA) }}
      />
      {children}
    </>
  );
}
