import React from 'react';
import type { Metadata } from 'next';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { HOME_FAQS, HomeFaqSection } from '@/components/sections/HomeFaqSection';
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
  mainEntity: HOME_FAQS.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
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
