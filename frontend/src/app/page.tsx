import React from 'react';
import type { Metadata } from 'next';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { HOME_FAQS, HomeFaqSection } from '@/components/sections/HomeFaqSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';
import { Nsct2027NoticePoster } from '@/components/sections/Nsct2027NoticePoster';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  description:
    'NSCT Test Kya Hai & Tayari Kahan Se Karein? Free HEC NSCT 2027 preparation platform for Pakistani computing students: 10 Computing Core & 30 Domain Core courses, Part A CBT MCQs (50–70 Qs), Part B Prompt Writing (300–600 words, C1–C5), and Top 10 rankings.',
  alternates: {
    canonical: SITE_URL,
    languages: {
      'en-PK': SITE_URL,
      en: SITE_URL,
      'x-default': SITE_URL,
    },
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
