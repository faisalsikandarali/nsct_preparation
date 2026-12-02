import React from 'react';
import { HeroBannerValueProposition } from '@/components/sections/HeroBannerValueProposition';
import { BentoFeatureSection } from '@/components/sections/BentoFeatureSection';
import { FinalCtaSection } from '@/components/sections/FinalCtaSection';

export default function HomePage() {
  return (
    <div className="page">
      <HeroBannerValueProposition />
      <BentoFeatureSection />
      <FinalCtaSection />
    </div>
  );
}
