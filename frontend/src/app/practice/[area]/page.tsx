import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen, CheckCircle2, Layers, PlayCircle } from 'lucide-react';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { SITE_NAME, SITE_URL, buildPageMetadata } from '@/lib/seo';

export function generateStaticParams() {
  return SUBJECT_AREAS.map((area) => ({ area: area.id }));
}

export function generateMetadata({
  params,
}: {
  params: { area: string };
}): Metadata {
  const area = SUBJECT_AREAS.find((a) => a.id === params.area || a.slug === params.area);
  if (!area) {
    return buildPageMetadata({
      title: 'Subject Area MCQs | HEC NSCT 2027 Practice',
      description: 'Practice subject-wise HEC NSCT 2027 MCQs online in Pakistan.',
      path: `/practice/${params.area}`,
    });
  }

  return buildPageMetadata({
    title: `${area.name} MCQs | HEC NSCT 2027 Online Test`,
    description: `Practice free ${area.name} MCQs online for HEC NSCT 2027 in Pakistan. Covers ${area.topicCount} official topics (${area.topics.slice(0, 4).join(', ')}...) with instant answers and explanations.`,
    path: `/practice/${area.id}`,
    keywords: [
      `${area.name} MCQs`,
      `${area.shortName} MCQs online test`,
      `${area.name} HEC NSCT`,
      `${area.name} quiz Pakistan`,
      ...area.topics.slice(0, 6),
    ],
  });
}

export default function CategoryPracticeSeoPage({
  params,
}: {
  params: { area: string };
}) {
  const area = SUBJECT_AREAS.find((a) => a.id === params.area || a.slug === params.area);
  if (!area) {
    notFound();
  }

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        name: `${area.name} MCQs Breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Practice', item: `${SITE_URL}/practice` },
          {
            '@type': 'ListItem',
            position: 3,
            name: `${area.name} MCQs`,
            item: `${SITE_URL}/practice/${area.id}`,
          },
        ],
      },
      {
        '@type': 'Quiz',
        name: `${area.name} MCQs | HEC NSCT 2027 Online Practice`,
        isAccessibleForFree: true,
        provider: {
          '@type': 'EducationalOrganization',
          name: SITE_NAME,
          url: SITE_URL,
        },
        about: {
          '@type': 'Thing',
          name: area.name,
        },
        educationalAlignment: {
          '@type': 'AlignmentObject',
          alignmentType: 'assesses',
          targetName: `HEC NSCT 2027 ${area.name}`,
        },
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs font-semibold text-stone-500 flex items-center gap-2">
        <Link href="/" className="hover:text-[#EA580C]">
          Home
        </Link>
        <span>/</span>
        <Link href="/syllabus" className="hover:text-[#EA580C]">
          Syllabus
        </Link>
        <span>/</span>
        <span className="text-[#1C1917]">{area.name} MCQs</span>
      </nav>

      <header className="rounded-[24px] border border-[#E7E0D6] bg-white p-7 sm:p-10 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
            Official HEC NSCT Weight: {area.weight}%
          </span>
          <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3.5 py-1 text-xs font-bold text-[#115E59]">
            {area.topicCount} Official Topics
          </span>
        </div>

        <h1 className="h2-spec text-[#1C1917]">
          {area.name} MCQs &amp; Online Preparation
        </h1>
        <p className="text-base text-stone-600 leading-relaxed max-w-3xl">
          {area.description} Practice 20-question shuffled MCQ sets with instant answer verification,
          per-question timing, and detailed explanations tailored for Pakistani CS, SE &amp; IT students.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href={`/practice?area=${encodeURIComponent(area.id)}&limit=20&segment=1`}
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
          >
            <PlayCircle className="h-4 w-4" />
            <span>Start {area.shortName} MCQ Test</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/syllabus"
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-5 py-3.5 text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
          >
            <BookOpen className="h-4 w-4 text-[#0D9488]" />
            <span>View Full NSCT Syllabus</span>
          </Link>
        </div>
      </header>

      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-[#EA580C]" />
          <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
            {area.name} Syllabus Topics ({area.topicCount})
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {area.topics.map((topic) => (
            <div
              key={topic}
              className="flex items-start gap-2.5 rounded-xl border border-[#F3ECE1] bg-[#FAF6F0] px-4 py-3 text-sm font-medium text-[#1C1917]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
              <span>{topic}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
