'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';

export function FinalCtaSection() {
  const { user } = useAuth();
  const practiceHref = user ? '/practice' : '/login';

  return (
    <section className="mx-auto max-w-6xl px-5 sm:px-8 pb-20">
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] px-7 py-12 sm:px-12 sm:py-16 text-[#FAF6F0] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8 shadow-elevated">
        <div className="space-y-3 max-w-xl relative">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-300">
            Ready when you are
          </p>
          <h2 className="h2-spec text-[#FAF6F0]">Start with one subject or a full mock</h2>
          <p className="text-base text-stone-300 leading-relaxed">
            Review the upcoming 2027 Computing Core &amp; BS Domain Core syllabus, practise Part A MCQs under 2-hour pacing, and prepare for Part B Prompt Writing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3.5 relative">
          <Link
            href={practiceHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-7 py-3.5 text-base font-bold text-white shadow-terracottaGlow hover:bg-[#0D9488] transition-colors"
          >
            <span>Launch Practice</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/exam-guide"
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-base font-semibold text-[#FAF6F0] hover:border-orange-300 hover:text-orange-200 transition-colors"
          >
            <span>Read Exam Guide</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
