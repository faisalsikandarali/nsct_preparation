import React from 'react';
import type { Metadata } from 'next';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { HOME_FAQS, HomeFaqSection } from '@/components/sections/HomeFaqSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';
import { Nsct2027NoticePoster } from '@/components/sections/Nsct2027NoticePoster';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'NSCT Preparation 2027 | Free HEC NSCT Test MCQs, Mock Exam & Learning Platform',
  description:
    'NSCT Test Kya Hai & Tayari Kahan Se Karein? Free HEC NSCT 2027 preparation platform for Pakistani computing students: 2,800+ MCQs (10 Computing Core & 30 Domain Core courses), Part A CBT Mock Test, Part B Prompt Writing (C1–C5), and Top 10 rankings.',
  alternates: {
    canonical: SITE_URL,
    languages: {
      'en-PK': SITE_URL,
      en: SITE_URL,
      'x-default': SITE_URL,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_PK',
    url: SITE_URL,
    siteName: 'NSCT Preparation',
    title: 'NSCT Preparation 2027 | Free HEC NSCT Test MCQs, Mock Exam & Learning Platform',
    description:
      'Prepare free for HEC National Skill Competency Test (NSCT 2027) in Pakistan: 2,800+ MCQs, 75/25 weighted Part A CBT Simulator, Part B Prompt Writing Studio, and Top 10 leaderboard.',
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'NSCT Preparation 2027 — HEC National Skill Competency Test Pakistan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NSCT Preparation 2027 | Free HEC NSCT Test MCQs & CBT Mock Platform',
    description:
      'Free HEC NSCT 2027 preparation for BS CS, SE, AI, DS, CY & IT students in Pakistan: 2,800+ MCQs, timed CBT mocks, and Part B Prompt Writing.',
    images: [`${SITE_URL}/opengraph-image`],
  },
};

const HOME_FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'FAQPage',
      mainEntity: HOME_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
    {
      '@type': 'ItemList',
      name: 'HEC NSCT 2027 Preparation Modules',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Learning Center', url: `${SITE_URL}/learn` },
        { '@type': 'ListItem', position: 2, name: 'Part A Mock Test', url: `${SITE_URL}/mock-test` },
        { '@type': 'ListItem', position: 3, name: 'Prompt Writing', url: `${SITE_URL}/prompt-practice` },
        { '@type': 'ListItem', position: 4, name: 'NSCT 2027 Syllabus', url: `${SITE_URL}/syllabus` },
        { '@type': 'ListItem', position: 5, name: 'Practice MCQs', url: `${SITE_URL}/practice` },
        { '@type': 'ListItem', position: 6, name: 'Exam Guide & Roadmap', url: `${SITE_URL}/exam-guide` },
      ],
    },
    {
      '@type': 'SiteNavigationElement',
      name: [
        'Learning Center',
        'Mock Test',
        'Prompt Writing',
        'Syllabus',
        'Practice MCQs',
        'Exam Guide',
      ],
      url: [
        `${SITE_URL}/learn`,
        `${SITE_URL}/mock-test`,
        `${SITE_URL}/prompt-practice`,
        `${SITE_URL}/syllabus`,
        `${SITE_URL}/practice`,
        `${SITE_URL}/exam-guide`,
      ],
    },
    {
      '@type': 'Course',
      name: 'HEC NSCT 2027 Complete Preparation Course (Part A + Part B)',
      description:
        'Comprehensive free preparation covering all 10 HEC Computing Core courses (75% weight) and 30 BS Domain Core courses (25% weight across CS, SE, AI, DS, CY, BI, ISY, MG, IT, CE) plus Part B Technical Prompt Writing.',
      provider: {
        '@type': 'EducationalOrganization',
        name: 'NSCT Preparation',
        sameAs: SITE_URL,
      },
      educationalLevel: 'Undergraduate (BS 7th & 8th Semester)',
      inLanguage: 'en-PK',
      isAccessibleForFree: true,
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'online',
        courseWorkload: 'PT6W',
      },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'NSCT 2027 CBT Mock Test & Prompt Writing Studio',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      url: `${SITE_URL}/mock-test`,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'PKR',
      },
    },
  ],
};

export default function HomePage() {
  return (
    <div className="page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_FAQ_SCHEMA) }}
      />
      <Nsct2027NoticePoster />
      <HeroBannerValueProposition />
      <BentoFeatureSection />
      <HomeFaqSection />
      <FinalCtaSection />
    </div>
  );
}
