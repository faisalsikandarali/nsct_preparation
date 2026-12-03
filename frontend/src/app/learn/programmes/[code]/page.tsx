import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronRight, GraduationCap } from 'lucide-react';
import { BS_PROGRAMMES_2027, COMPUTING_CORE_2027 } from '@/lib/nsct-2027-data';
import { getProgrammeBySlug } from '@/lib/learn-curriculum';
import { SITE_URL, buildPageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return BS_PROGRAMMES_2027.map((p) => ({ code: p.code.toLowerCase() }));
}

export function generateMetadata({
  params,
}: {
  params: { code: string };
}): Metadata {
  const prog = getProgrammeBySlug(params.code);
  if (!prog) {
    return buildPageMetadata({
      title: 'BS Programme Domain Core — NSCT 2027',
      description: 'HEC NSCT 2027 Domain Core courses by BS programme.',
      path: `/learn/programmes/${params.code}`,
    });
  }

  return buildPageMetadata({
    title: `BS ${prog.name} (${prog.code}) — NSCT 2027 Domain Core`,
    description: `Study the exact 3 HEC NSCT 2027 Domain Core courses for BS ${prog.name} (${prog.courses.map((c) => c.name).join(', ')}) representing 25% of Part A.`,
    path: `/learn/programmes/${prog.code.toLowerCase()}`,
    keywords: [
      `BS ${prog.name} NSCT 2027`,
      `NSCT ${prog.code} domain courses`,
      ...prog.courses.map((c) => c.name),
    ],
  });
}

export default function ProgrammeLearningPage({
  params,
}: {
  params: { code: string };
}) {
  const prog = getProgrammeBySlug(params.code);
  if (!prog) {
    notFound();
  }

  const pageUrl = `${SITE_URL}/learn/programmes/${prog.code.toLowerCase()}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Learning Center', item: `${SITE_URL}/learn` },
      { '@type': 'ListItem', position: 3, name: `BS ${prog.name}`, item: pageUrl },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8 sm:py-12 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/learn" className="hover:text-blue-600">Learning Center</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-bold text-[#0F172A]">BS {prog.name} ({prog.code})</span>
      </nav>

      {/* Programme Header */}
      <section className="rounded-[22px] bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E3A8A] p-6 sm:p-9 text-white shadow-elevated space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/25 border border-blue-400/30 px-3 py-1 font-mono text-xs font-bold text-blue-200">
            <GraduationCap className="h-3.5 w-3.5" />
            {prog.appendix} · Paper Code: {prog.code}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-slate-200">
            Section II: 25% of Part A (~8.33% per course)
          </span>
        </div>

        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
          BS {prog.name} — Domain Core Study Guide
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
          In the official HEC NSCT 2027 blueprint, 25% of Part A assesses these 3 Domain Core courses specific to BS {prog.name}, while the remaining 75% assesses the 10 common Computing Core courses.
        </p>
      </section>

      {/* 3 Domain Core Courses */}
      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-[#0F172A]">
          3 Official Domain Core Courses
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          {prog.courses.map((course, idx) => (
            <article
              key={course.name}
              className="rounded-[20px] border border-slate-200 bg-white p-6 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-blue-600">
                  Domain #{idx + 1}
                </span>
                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                  {course.partAWeightPct} Part A
                </span>
              </div>
              <h3 className="font-heading text-xl font-bold text-[#0F172A]">
                {course.name}
              </h3>
              <p className="font-mono text-[11px] text-slate-500">
                Cr Hr: {course.creditHours} · Pre-req: {course.prerequisites}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                {course.outline}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Link to 10 Computing Core Courses */}
      <section className="rounded-[20px] border border-slate-200 bg-slate-50 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-xl font-bold text-[#0F172A]">
              Also Required: 10 Computing Core Courses (75% of Part A)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Every BS {prog.name} candidate also takes Section I across all 10 Computing Core courses.
            </p>
          </div>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
          >
            <span>Open Learning Center</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {COMPUTING_CORE_2027.map((core) => (
            <Link
              key={core.id}
              href={`/learn/${core.id}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-bold text-[#0F172A] hover:border-blue-500 hover:text-blue-600 transition-colors flex items-center justify-between"
            >
              <span>{core.number}. {core.name}</span>
              <span className="font-mono text-xs text-blue-600">7.5% Part A →</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
