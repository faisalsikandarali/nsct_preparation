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
      title: 'NSCT 2027 Lesson',
      description: 'HEC NSCT 2027 topic lesson.',
      path: `/learn/${params.courseId}/${params.topicSlug}`,
    });
  }

  return buildPageMetadata({
    title: `${found.lesson.title} — ${found.course.name}`,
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
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
      >
        <Link href="/" className="hover:text-blue-600">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/learn" className="hover:text-blue-600">Learn</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/learn/${course.id}`} className="hover:text-blue-600">
          {course.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-bold text-[#0F172A] truncate">{lesson.title}</span>
      </nav>

      {/* 2. Course & Topic Title + Progress Controls */}
      <header className="rounded-[22px] bg-gradient-to-br from-[#0F172A] to-[#1E3A8A] p-6 sm:p-8 text-white shadow-elevated space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-blue-500/25 border border-blue-400/30 px-3 py-1 font-bold text-blue-200">
            {course.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 font-mono text-slate-200">
            <Clock className="h-3.5 w-3.5" />
            {lesson.estimatedMinutes} min read
          </span>
        </div>

        <h1 className="font-heading text-2xl sm:text-4xl font-bold tracking-tight">
          {lesson.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{lesson.summary}</p>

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
      <section className="rounded-[20px] border border-blue-200 bg-blue-50/70 p-5 sm:p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-[#0F172A] flex items-center gap-2">
          <Target className="h-5 w-5 text-blue-600" />
          <span>Learning Objectives</span>
        </h2>
        <ul className="space-y-2">
          {lesson.learningObjectives.map((obj) => (
            <li key={obj} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Key Definitions */}
      <section className="rounded-[20px] border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-[#0F172A] flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          <span>Important Definitions</span>
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {lesson.definitions.map((def) => (
            <div
              key={def.term}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1"
            >
              <p className="text-sm font-bold text-[#0F172A]">{def.term}</p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{def.meaning}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Detailed Explanation in Simple English */}
      <section className="rounded-[20px] border border-slate-200 bg-white p-5 sm:p-7 space-y-4 shadow-sm">
        <h2 className="font-heading text-xl font-bold text-[#0F172A]">
          Detailed Explanation
        </h2>
        <div className="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
          {lesson.explanation.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </div>
      </section>

      {/* 5. Real-Life Example */}
      <section className="rounded-[20px] border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6 space-y-2">
        <h2 className="font-heading text-lg font-bold text-emerald-950 flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-emerald-600" />
          <span>Real-World Example</span>
        </h2>
        <p className="text-sm sm:text-base text-emerald-900 leading-relaxed">
          {lesson.realLifeExample}
        </p>
      </section>

      {/* 6. Visual Conceptual Explanation */}
      {lesson.visualConcept && (
        <section className="rounded-[20px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <h2 className="font-heading text-lg font-bold text-[#0F172A]">
            {lesson.visualConcept.title}
          </h2>
          <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 font-mono text-xs sm:text-sm text-blue-200 leading-relaxed">
            {lesson.visualConcept.diagram}
          </pre>
          <p className="text-xs text-slate-500">{lesson.visualConcept.caption}</p>
        </section>
      )}

      {/* 7. Code Example */}
      {lesson.codeExample && (
        <section className="rounded-[20px] border border-slate-200 bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg font-bold text-[#0F172A] flex items-center gap-2">
              <Code2 className="h-5 w-5 text-blue-600" />
              <span>{lesson.codeExample.title}</span>
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-slate-600">
              {lesson.codeExample.language}
            </span>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-[#0F172A] p-4 font-mono text-xs sm:text-sm text-slate-100 leading-relaxed">
            {lesson.codeExample.code}
          </pre>
          <p className="text-xs font-medium text-blue-700 bg-blue-50 rounded-lg px-3 py-2 border border-blue-100">
            {lesson.codeExample.outputNote}
          </p>
        </section>
      )}

      {/* 8. Important Exam Points */}
      <section className="rounded-[20px] border border-amber-200 bg-amber-50/70 p-5 sm:p-6 space-y-3">
        <h2 className="font-heading text-lg font-bold text-amber-950">
          Important Points to Remember
        </h2>
        <ul className="space-y-2">
          {lesson.importantPoints.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5 text-sm text-amber-950">
              <span className="font-mono font-bold text-amber-700">•</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Related Topics */}
      {lesson.relatedTopics.length > 0 && (
        <section className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Related Topics
          </p>
          <div className="flex flex-wrap gap-2">
            {lesson.relatedTopics.map((rel) => (
              <Link
                key={`${rel.courseId}-${rel.slug}`}
                href={`/learn/${rel.courseId}/${rel.slug}`}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-blue-600 hover:text-blue-600 transition-colors"
              >
                {rel.label} →
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 9 & 10. Previous / Next Navigation + Practice MCQs */}
      <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {prevLesson ? (
            <Link
              href={`/learn/${course.id}/${prevLesson.slug}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0F172A] hover:border-blue-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </Link>
          ) : (
            <Link
              href={`/learn/${course.id}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0F172A] hover:border-blue-600 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Course Overview</span>
            </Link>
          )}

          {nextLesson && (
            <Link
              href={`/learn/${course.id}/${nextLesson.slug}`}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-600 transition-colors"
            >
              <span>Next Topic</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {course.practiceAreaId && (
          <Link
            href={`/practice?area=${course.practiceAreaId}`}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-xs sm:text-sm font-bold text-white hover:bg-blue-700 transition-colors"
          >
            <span>Practice MCQs</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
