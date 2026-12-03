import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Lightbulb,
  Target,
} from 'lucide-react';
import { getAllLessonParams, getLessonBySlugs } from '@/lib/learn-curriculum';
import { SITE_NAME, SITE_URL, buildPageMetadata } from '@/lib/seo';
import { LessonProgressControls } from '@/components/learn/LessonProgressControls';

export function generateStaticParams() {
  return getAllLessonParams();
}

export function generateMetadata({
  params,
}: {
  params: { courseId: string; topicSlug: string };
}): Metadata {
  const found = getLessonBySlugs(params.courseId, params.topicSlug);
  if (!found) {
    return buildPageMetadata({
      title: 'NSCT 2027 Lesson | Study Guide',
      description: 'HEC NSCT 2027 topic lesson.',
      path: `/learn/${params.courseId}/${params.topicSlug}`,
    });
  }

  return buildPageMetadata({
    title: `${found.lesson.title} | ${found.course.name} NSCT 2027`,
    description: found.lesson.summary,
    path: `/learn/${found.course.id}/${found.lesson.slug}`,
    keywords: [
      found.lesson.title,
      found.course.name,
      `${found.course.name} NSCT 2027`,
      ...found.lesson.definitions.map((d) => d.term),
    ],
  });
}

export default function LessonDetailPage({
  params,
}: {
  params: { courseId: string; topicSlug: string };
}) {
  const found = getLessonBySlugs(params.courseId, params.topicSlug);
  if (!found) {
    notFound();
  }

  const { course, lesson, prevLesson, nextLesson } = found;
  const lessonUrl = `${SITE_URL}/learn/${course.id}/${lesson.slug}`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Learning Center', item: `${SITE_URL}/learn` },
          { '@type': 'ListItem', position: 3, name: course.name, item: `${SITE_URL}/learn/${course.id}` },
          { '@type': 'ListItem', position: 4, name: lesson.title, item: lessonUrl },
        ],
      },
      {
        '@type': 'Article',
        headline: lesson.title,
        description: lesson.summary,
        url: lessonUrl,
        publisher: {
          '@type': 'EducationalOrganization',
          name: SITE_NAME,
          url: SITE_URL,
        },
        inLanguage: 'en-PK',
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-8 sm:py-12 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* 1. Breadcrumb Navigation */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-stone-500"
      >
        <Link href="/" className="hover:text-[#EA580C]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/learn" className="hover:text-[#EA580C]">Learn</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/learn/${course.id}`} className="hover:text-[#EA580C]">
          {course.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-bold text-[#1C1917] truncate">{lesson.title}</span>
      </nav>

      {/* 2. Course & Topic Title + Progress Controls */}
      <header className="rounded-[22px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-8 text-[#FAF6F0] shadow-elevated space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-[#EA580C] px-3 py-1 font-bold text-white">
            {course.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-mono text-teal-300">
            <Clock className="h-3.5 w-3.5" />
            {lesson.estimatedMinutes} min read
          </span>
        </div>

        <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight">
          {lesson.title}
        </h1>
        <p className="text-sm sm:text-base text-stone-300 leading-relaxed">{lesson.summary}</p>

        <div className="pt-2">
          <LessonProgressControls
            courseId={course.id}
            courseName={course.name}
            topicSlug={lesson.slug}
            topicTitle={lesson.title}
          />
        </div>
      </header>

      {/* 3. Learning Objectives */}
      <section className="rounded-[20px] border border-orange-200 bg-[#FFEDD5]/55 p-5 sm:p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
          <Target className="h-5 w-5 text-[#EA580C]" />
          <span>Learning Objectives</span>
        </h2>
        <ul className="space-y-2">
          {lesson.learningObjectives.map((obj) => (
            <li key={obj} className="flex items-start gap-2.5 text-sm text-stone-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Key Definitions */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[#EA580C]" />
          <span>Important Definitions</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {lesson.definitions.map((def) => (
            <div
              key={def.term}
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3.5 space-y-1"
            >
              <p className="text-sm font-bold text-[#1C1917]">{def.term}</p>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">{def.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Detailed Explanation in Simple English */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-7 space-y-4 shadow-sm">
        <h2 className="font-heading text-xl font-bold text-[#1C1917]">
          Detailed Explanation
        </h2>
        <div className="space-y-3.5 text-sm sm:text-base text-stone-700 leading-relaxed">
          {lesson.explanation.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
      </section>

      {/* 5. Real-Life Example */}
      <section className="rounded-[20px] border border-teal-200 bg-[#CCFBF1]/50 p-5 sm:p-6 space-y-2">
        <h2 className="font-heading text-lg font-bold text-[#115E59] flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-[#0D9488]" />
          <span>Real-World Example</span>
        </h2>
        <p className="text-sm sm:text-base text-[#1C1917] leading-relaxed">
          {lesson.realLifeExample}
        </p>
      </section>

      {/* 6. Visual Conceptual Explanation */}
      {lesson.visualConcept && (
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <h2 className="font-heading text-lg font-bold text-[#1C1917]">
            {lesson.visualConcept.title}
          </h2>
          <pre className="overflow-x-auto rounded-xl bg-[#1C1917] p-4 font-mono text-xs sm:text-sm text-teal-300 leading-relaxed">
            {lesson.visualConcept.diagram}
          </pre>
          <p className="text-xs text-stone-500">{lesson.visualConcept.caption}</p>
        </section>
      )}

      {/* 7. Code Example */}
      {lesson.codeExample && (
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Code2 className="h-5 w-5 text-[#EA580C]" />
              <span>{lesson.codeExample.title}</span>
            </h2>
            <span className="rounded-full bg-[#FAF6F0] border border-[#E7E0D6] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-stone-600">
              {lesson.codeExample.language}
            </span>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-[#1C1917] p-4 font-mono text-xs sm:text-sm text-[#FAF6F0] leading-relaxed">
            {lesson.codeExample.code}
          </pre>
          <p className="text-xs font-medium text-[#115E59] bg-[#CCFBF1]/60 rounded-lg px-3 py-2 border border-teal-200">
            {lesson.codeExample.outputNote}
          </p>
        </section>
      )}

      {/* 8. Important Exam Points */}
      <section className="rounded-[20px] border border-orange-200 bg-[#FFEDD5]/50 p-5 sm:p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#9A3412]">
          Important Points to Remember
        </h2>
        <ul className="space-y-2">
          {lesson.importantPoints.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5 text-sm text-[#1C1917]">
              <span className="font-mono font-bold text-[#EA580C]">•</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Related Topics */}
      {lesson.relatedTopics.length > 0 && (
        <section className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
            Related Topics
          </p>
          <div className="flex flex-wrap gap-2">
            {lesson.relatedTopics.map((rel) => (
              <Link
                key={`${rel.courseId}-${rel.slug}`}
                href={`/learn/${rel.courseId}/${rel.slug}`}
                className="rounded-full border border-[#E7E0D6] bg-white px-4 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
              >
                {rel.label} →
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 9 & 10. Previous / Next Navigation + Practice MCQs */}
      <div className="pt-6 border-t border-[#E7E0D6] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {prevLesson ? (
            <Link
              href={`/learn/${course.id}/${prevLesson.slug}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </Link>
          ) : (
            <Link
              href={`/learn/${course.id}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Course Overview</span>
            </Link>
          )}

          {nextLesson && (
            <Link
              href={`/learn/${course.id}/${nextLesson.slug}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#EA580C] transition-colors"
            >
              <span>Next Topic</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <Link
          href={`/practice?area=${encodeURIComponent(course.practiceAreaId || 'all')}&courseId=${encodeURIComponent(course.id)}&topicId=${encodeURIComponent(lesson.slug)}&topicTitle=${encodeURIComponent(lesson.title)}`}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
        >
          <span>Practice Topic MCQs</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
