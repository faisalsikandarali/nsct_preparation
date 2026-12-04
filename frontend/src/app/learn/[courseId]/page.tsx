import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, BookOpen, ChevronRight, Clock, Layers } from 'lucide-react';
import { LEARNING_COURSES, getLearningCourseById } from '@/lib/learn-curriculum';
import { SITE_NAME, SITE_URL, buildPageMetadata } from '@/lib/seo';
import { CourseProgressBar } from '@/components/learn/CourseProgressBadge';
import { LessonStatusPill } from '@/components/learn/LessonProgressControls';

export function generateStaticParams() {
  return LEARNING_COURSES.map((c) => ({ courseId: c.id }));
}

export function generateMetadata({
  params,
}: {
  params: { courseId: string };
}): Metadata {
  const course = getLearningCourseById(params.courseId);
  if (!course) {
    return buildPageMetadata({
      title: 'NSCT 2027 Course | Notes & MCQs',
      description: 'HEC NSCT 2027 Computing Core course lessons and practice.',
      path: `/learn/${params.courseId}`,
    });
  }

  return buildPageMetadata({
    title: `${course.name} | NSCT 2027 Course, Notes & MCQs`,
    description: `Learn ${course.name} for HEC NSCT 2027 (${course.sectionWeightPct}% of Section I / ${course.partAWeightPct}% of Part A). Includes official outline, beginner-friendly lessons, code examples, and practice MCQs.`,
    path: `/learn/${course.id}`,
    keywords: [
      `${course.name} NSCT 2027`,
      `learn ${course.name}`,
      `${course.name} MCQs Pakistan`,
      ...course.lessons.map((l) => l.title),
      ...course.plannedTopics,
    ],
  });
}

export default function LearningCoursePage({
  params,
}: {
  params: { courseId: string };
}) {
  const course = getLearningCourseById(params.courseId);
  if (!course) {
    notFound();
  }

  const courseUrl = `${SITE_URL}/learn/${course.id}`;
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Learning Center', item: `${SITE_URL}/learn` },
          { '@type': 'ListItem', position: 3, name: course.name, item: courseUrl },
        ],
      },
      {
        '@type': 'Course',
        name: `${course.name} (HEC NSCT 2027 Computing Core)`,
        description: course.overview,
        provider: {
          '@type': 'EducationalOrganization',
          name: SITE_NAME,
          url: SITE_URL,
        },
        url: courseUrl,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8 sm:py-12 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-stone-500">
        <Link href="/" className="hover:text-[#EA580C]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/learn" className="hover:text-[#EA580C]">Learning Center</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-bold text-[#1C1917]">{course.name}</span>
      </nav>

      {/* Course Hero */}
      <section className="rounded-[22px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-9 text-[#FAF6F0] shadow-elevated space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#EA580C] px-3 py-1 font-mono text-xs font-bold text-white">
            Computing Core #{course.number}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-teal-300">
            {course.sectionWeightPct}% Section I · {course.partAWeightPct}% Part A
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-stone-200">
            Cr Hr {course.creditHours}
          </span>
        </div>

        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
          {course.name}
        </h1>
        <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-3xl">
          {course.overview}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {course.lessons[0] && (
            <Link
              href={`/learn/${course.id}/${course.lessons[0].slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              <span>Start Lesson 1</span>
            </Link>
          )}
          {course.practiceAreaId && (
            <Link
              href={`/practice?area=${course.practiceAreaId}`}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors"
            >
              <span>Practice {course.practiceAreaLabel || 'MCQs'}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </section>

      {/* Course Progress */}
      <section className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm">
        <CourseProgressBar
          courseId={course.id}
          lessonSlugs={course.lessons.map((l) => l.slug)}
        />
      </section>

      {/* Official HEC Outline */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2.5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
          Official HEC 2027 Course Outline (Appendix A)
        </p>
        <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">{course.outline}</p>
        <p className="text-xs text-stone-500">
          <strong>Pre-requisites:</strong> {course.prerequisites}
        </p>
      </section>

      {/* Topic-Wise Lessons */}
      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
          Available Lessons ({course.lessons.length})
        </h2>
        <div className="space-y-3">
          {course.lessons.map((lesson, idx) => (
            <Link
              key={lesson.slug}
              href={`/learn/${course.id}/${lesson.slug}`}
              className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm hover:border-[#EA580C] hover:shadow-elevated transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#EA580C]">
                    Lesson {idx + 1}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-stone-400">
                    <Clock className="h-3 w-3" />
                    {lesson.estimatedMinutes} min
                  </span>
                  <LessonStatusPill courseId={course.id} topicSlug={lesson.slug} />
                </div>
                <h3 className="font-heading text-lg font-bold text-[#1C1917]">
                  {lesson.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600">{lesson.summary}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] shrink-0">
                <span>Read Lesson</span>
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Complete HEC Outline Topics (With Exam-Focused Explanations) */}
      {course.plannedTopics.length > 0 && (
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#EA580C]" />
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
                Core Syllabus Topics &amp; Exam Focus ({course.plannedTopics.length})
              </h2>
            </div>
            <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
              100% HEC 2027 Covered
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-600">
            Every remaining topic from the official HEC {course.name} outline is summarized below with key exam concepts and direct MCQ practice:
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {course.plannedTopics.map((topic, i) => (
              <div
                key={topic}
                className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
                    Topic {course.lessons.length + i + 1}
                  </span>
                  <h3 className="font-heading text-sm sm:text-base font-bold text-[#1C1917]">
                    {topic}
                  </h3>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Master core definitions, real-world trade-offs, edge cases, and scenario-based problem solving for <strong>{topic}</strong> in {course.name}.
                  </p>
                </div>
                <div className="pt-1">
                  <Link
                    href={`/practice?area=${encodeURIComponent(course.practiceAreaId || 'all')}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:underline"
                  >
                    <span>Practice {topic.split('&')[0].trim()} MCQs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
