import type { Metadata } from 'next';
import { buildPageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'NSCT Mock Test — Free 100-MCQ HEC NSCT Timed Mock Test Preparation',
  description:
    'Attempt a free 100-MCQ, 120-minute HEC NSCT timed mock test with randomized questions across all 10 computing subjects, instant score, subject-wise breakdown, explanations, and Pakistan Top 10 rankings.',
  path: '/mock-test',
  keywords: [
    // Primary Mock Test Keywords
    'NSCT mock test',
    'mock test NSCT',
    'NSCT mock test preparation',
    'HEC NSCT mock test',
    'HEC NSCT 100 MCQ mock test',
    'NSCT 100 MCQs mock test',
    'NSCT online mock test',
    'free NSCT mock test',
    'NSCT timed mock test 120 minutes',
    'NSCT full length mock exam',
    'NSCT practice mock test',
    'HEC NSCT sample paper',
    'HEC NSCT model paper 2026',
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
    'NSCT 100 questions 120 minutes test',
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
      name: 'HEC NSCT 100-MCQ Timed Mock Test | nsctpreparation',
      description:
        'Full-length 100-MCQ, 120-minute weighted HEC NSCT mock test with randomized questions across all 10 computing categories, instant results, and Top 10 rankings.',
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
          name: '100-MCQ Mock Test',
          item: `${SITE_URL}/mock-test`,
        },
      ],
    },
    {
      '@type': 'Quiz',
      name: 'HEC NSCT 100-MCQ Official Pattern Mock Test',
      educationalLevel: 'Undergraduate Computing (BS CS, BS SE, BS IT, BS AI, BS DS)',
      provider: {
        '@type': 'EducationalOrganization',
        name: SITE_NAME,
        url: SITE_URL,
      },
      timeRequired: 'PT120M',
      numberOfQuestions: 100,
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How does the HEC NSCT 100-MCQ Mock Test work on nsctpreparation?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Each mock test randomly shuffles and selects 100 weighted MCQs across all 10 official HEC NSCT subjects with a 120-minute countdown timer, instant grading, category-wise breakdown, explanations, and Top 10 ranking submission for signed-in students.',
          },
        },
        {
          '@type': 'Question',
          name: 'Is the HEC NSCT mock test free and does it count toward rankings?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, the 100-MCQ mock test is 100% free. Signed-in students automatically have their mock score, accuracy, and speed saved to their Dashboard and Pakistan Top 10 Rankings.',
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
