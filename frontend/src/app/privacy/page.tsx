'use client';

import React, { useEffect, useState } from 'react';
import { fetchSitePage } from '@/lib/api-client';
import { SitePageDoc } from '@/types/nsct';

const DEFAULT_PRIVACY: SitePageDoc = {
  slug: 'privacy',
  title: 'Privacy Policy',
  subtitle: 'Last updated: December 2026',
  sections: [
    {
      heading: '1. Independent Study Platform',
      body: 'nsctpreparation is an independent study site built to help candidates prepare for the HEC National Skill Competency Test (NSCT). It is not affiliated with, endorsed by, or operated by the Higher Education Commission (HEC).',
    },
    {
      heading: '2. Information We Store',
      body: 'When you create an account or complete practice sessions, we store your name, email address, university, semester, and MCQ attempt history solely to compute topic coverage across the 10 NSCT areas and render your progress dashboard and competition rankings.',
    },
    {
      heading: '3. Cookies & Session Security',
      body: 'Signed HttpOnly session cookies and lightweight tokens are used strictly for authentication and keeping your study progress protected.',
    },
    {
      heading: '4. Questions or Data Requests',
      body: 'You can request removal of your study account or report content issues anytime via our Contact page.',
    },
  ],
  updatedAt: '',
};

export default function PrivacyPage() {
  const [page, setPage] = useState<SitePageDoc>(DEFAULT_PRIVACY);

  useEffect(() => {
    fetchSitePage('privacy')
      .then((doc) => {
        if (doc && doc.sections?.length) setPage(doc);
      })
      .catch(() => {
        // Keep default fallback when backend is unreachable
      });
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917]">
          {page.title}
        </h1>
        <p className="text-sm text-[#57534E]">{page.subtitle}</p>
      </div>

      <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 text-sm text-[#57534E] leading-relaxed">
        {page.sections.map((section, idx) => (
          <section key={idx} className="space-y-2">
            <h2 className="text-base font-bold text-[#1C1917]">{section.heading}</h2>
            <p className="whitespace-pre-line">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
