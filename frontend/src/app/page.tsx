import React from 'react';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';
import { Nsct2027NoticePoster } from '@/components/sections/Nsct2027NoticePoster';

export default function HomePage() {
  return (
    <div className="page">
      <Nsct2027NoticePoster />
      <HeroBannerValueProposition />
      <BentoFeatureSection />
      <FinalCtaSection />
    </div>
  );
}
