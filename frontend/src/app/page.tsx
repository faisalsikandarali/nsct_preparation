import React from 'react';
import type { Metadata } from 'next';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';
import { Nsct2027NoticePoster } from '@/components/sections/Nsct2027NoticePoster';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  alternates: {
    canonical: SITE_URL,
  },
};

const HOME_FAQ_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What is the HEC National Skill Competency Test (NSCT 2027)?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The HEC National Skill Competency Test (NSCT 2027) is a mandatory standardized national assessment for 7th and 8th semester undergraduate computing students across 10 HEC-recognized BS programmes in Pakistan, including BS CS, SE, AI, Data Science, Cyber Security, Bioinformatics, Information Systems, Multimedia & Gaming, IT, and Computer Engineering.',
      },
    },
    {
      '@type': 'Question',
      name: 'NSCT 2027 test kya hai aur Pakistan ke students ke liye kyun zaroori hai?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'HEC NSCT 2027 Higher Education Commission Pakistan ka standardized computing test hai jo 10 BS computing programmes ke 7th aur 8th semester students ki core programming, problem-solving aur AI prompt engineering skills ko measure karta hai.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the official HEC NSCT 2027 exam pattern and duration?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'The HEC NSCT 2027 exam lasts 2 hours 30 minutes and has two parts: Part A (2 hours, ~50–70 MCQs with no negative marking, weighted 75% Computing Core and 25% Domain Core) and Part B (30 minutes, scenario-based Prompt Writing graded out of 100 marks across C1–C5 criteria).',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the official HEC NSCT 2027 syllabus and weightage?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Part A covers Section I Computing Core (75% of Part A across 10 courses, 10% each: Programming Fundamentals, OOP, Database Systems, Data Structures, Information Security, Artificial Intelligence, Computer Networks, Software Engineering, Operating Systems, and Analysis of Algorithms) and Section II Domain Core (25% of Part A across 3 programme-specific courses).',
      },
    },
    {
      '@type': 'Question',
      name: 'How can I prepare for HEC NSCT 2027 online for free?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'You can prepare for HEC NSCT 2027 free on nsctpreparation.com with structured lessons for all 10 Computing Core and 30 Domain Core courses, subject-wise MCQs, Part A CBT timed mocks, Part B Prompt Writing Studio (C1–C5 rubric), and Pakistan Top 10 rankings.',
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
      <FinalCtaSection />
    </div>
  );
}
