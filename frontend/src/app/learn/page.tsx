'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Lock,
  PlayCircle,
  Search,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { fetchDashboard } from '@/lib/api-client';
import { BS_PROGRAMMES_2027 } from '@/lib/nsct-2027-data';
import { LEARNING_COURSES } from '@/lib/learn-curriculum';
import {
  LEARN_PROGRESS_EVENT,
  LearnProgressState,
  readLearnProgress,
  syncLearnProgressFromServer,
} from '@/lib/learn-progress';
import { CourseProgressBar } from '@/components/learn/CourseProgressBadge';
import { DashboardData } from '@/types/nsct';

export default function LearnHubPage() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [progress, setProgress] = useState<LearnProgressState>({
    completedLessons: [],
    inProgressLessons: [],
    bookmarkedLessons: [],
  });
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);

  useEffect(() => {
    setProgress(readLearnProgress(user?.id));
    if (user?.id) {
      syncLearnProgressFromServer(user.id).then((merged) => setProgress(merged));
    }
    const onUpdated = () => setProgress(readLearnProgress(user?.id));
    window.addEventListener(LEARN_PROGRESS_EVENT, onUpdated);
    return () => window.removeEventListener(LEARN_PROGRESS_EVENT, onUpdated);
  }, [user?.id]);

  useEffect(() => {
    if (!user) {
      setDashboard(null);
      return;
    }
    fetchDashboard()
      .then((res) => setDashboard(res))
      .catch(() => setDashboard(null));
  }, [user]);

  const filteredCore = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LEARNING_COURSES;
    return LEARNING_COURSES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.overview.toLowerCase().includes(q) ||
        c.lessons.some((l) => l.title.toLowerCase().includes(q))
    );
  }, [query]);

  const filteredProgrammes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BS_PROGRAMMES_2027;
    return BS_PROGRAMMES_2027.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.courses.some((dc) => dc.name.toLowerCase().includes(q))
    );
  }, [query]);

  const totalCompleteLessons = LEARNING_COURSES.reduce(
    (sum, c) => sum + c.lessons.length,
    0
  );

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      {/* Warm Terracotta Hero Header */}
      <section className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-10 text-[#FAF6F0] shadow-elevated space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-bold text-white">
              <Sparkles className="h-3.5 w-3.5" />
              NSCT 2027 Learning Center
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1]">
              Learn Every NSCT 2027 Course Step by Step
            </h1>
            <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
              Structured beginner-to-advanced lessons for all{' '}
              <strong className="text-white">10 Computing Core courses (75% of Part A)</strong> and
              verified curriculum guides for all{' '}
              <strong className="text-white">10 BS Programmes &amp; 30 Domain Core courses (25% of Part A)</strong>.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses, lessons, or BS..."
              aria-label="Search learning center"
              className="w-full rounded-xl border border-white/15 bg-white/10 pl-10 pr-4 py-3 text-sm text-white placeholder:text-stone-300 focus:border-[#EA580C] focus:bg-white/15 focus:outline-none"
            />
          </div>
        </div>

        {/* Real Progress Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <p className="font-mono text-xl sm:text-2xl font-bold text-orange-300">
              {LEARNING_COURSES.length}
            </p>
            <p className="text-xs text-stone-300">Computing Core Courses</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <p className="font-mono text-xl sm:text-2xl font-bold text-white">
              30
            </p>
            <p className="text-xs text-stone-300">Domain Core (10 BS)</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <p className="font-mono text-xl sm:text-2xl font-bold text-teal-300">
              {progress.completedLessons.length}/{totalCompleteLessons}
            </p>
            <p className="text-xs text-stone-300">Lessons Completed</p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5">
            <p className="font-mono text-xl sm:text-2xl font-bold text-orange-200">
              {dashboard ? `${dashboard.summary.overallAccuracy}%` : progress.bookmarkedLessons.length}
            </p>
            <p className="text-xs text-stone-300">
              {dashboard ? 'Quiz Accuracy (Synced)' : 'Bookmarked Lessons'}
            </p>
          </div>
        </div>
      </section>

      {/* Continue Learning Banner (Real User Activity) */}
      {progress.lastVisited && (
        <section className="rounded-[20px] border border-orange-200 bg-[#FFEDD5]/60 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412] inline-flex items-center gap-1.5">
              <PlayCircle className="h-4 w-4 text-[#EA580C]" />
              Continue Learning
            </p>
            <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
              {progress.lastVisited.courseName} — {progress.lastVisited.topicTitle}
            </h2>
          </div>
          <Link
            href={`/learn/${progress.lastVisited.courseId}/${progress.lastVisited.topicSlug}`}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
          >
            <span>Resume Lesson</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Bookmarked Lessons Strip */}
      {progress.bookmarkedLessons.length > 0 && (
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-3 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C] inline-flex items-center gap-1.5">
            <Bookmark className="h-3.5 w-3.5 fill-current" />
            Bookmarked Lessons ({progress.bookmarkedLessons.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {progress.bookmarkedLessons.map((key) => {
              const [cId, tSlug] = key.split('/');
              const course = LEARNING_COURSES.find((c) => c.id === cId);
              const lesson = course?.lessons.find((l) => l.slug === tSlug);
              if (!course || !lesson) return null;
              return (
                <Link
                  key={key}
                  href={`/learn/${cId}/${tSlug}`}
                  className="rounded-full border border-orange-200 bg-[#FFEDD5]/60 px-3.5 py-1.5 text-xs font-semibold text-[#9A3412] hover:bg-[#EA580C] hover:text-white transition-colors"
                >
                  {course.name}: {lesson.title}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 1: 10 COMPUTING CORE COURSES */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Section I · 75% of Part A
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
              10 Computing Core Courses
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            10% weight each in Section I (7.5% of Part A)
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {filteredCore.map((course) => (
            <article
              key={course.id}
              className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm hover:border-orange-300 hover:shadow-elevated transition-all flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-stone-400">
                      Core #{course.number} · Cr Hr {course.creditHours}
                    </p>
                    <h3 className="mt-1 font-heading text-xl font-bold text-[#1C1917]">
                      {course.name}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-mono text-xs font-bold text-[#9A3412]">
                    {course.sectionWeightPct}% Sec I
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                  {course.overview}
                </p>

                <CourseProgressBar
                  courseId={course.id}
                  lessonSlugs={course.lessons.map((l) => l.slug)}
                />
              </div>

              <div className="pt-3 border-t border-[#F3ECE1] flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={user ? `/learn/${course.id}` : '/login'}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors"
                >
                  {user ? <BookOpen className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  <span>
                    {user
                      ? `Open Course (${course.lessons.length} Lessons)`
                      : `Sign In to Open (${course.lessons.length} Lessons)`}
                  </span>
                </Link>
                {course.practiceAreaId && (
                  <Link
                    href={user ? `/practice?area=${course.practiceAreaId}` : '/login'}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:underline"
                  >
                    <span>Practice MCQs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* SECTION 2: 10 BS PROGRAMMES & 30 DOMAIN CORE COURSES */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#0D9488]">
              Section II · 25% of Part A
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#1C1917]">
              10 BS Programmes &amp; 30 Domain Core Courses
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            3 programme-specific courses (~8.33% Part A each)
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProgrammes.map((prog) => (
            <Link
              key={prog.code}
              href={user ? `/learn/programmes/${prog.code.toLowerCase()}` : '/login'}
              className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm hover:border-[#0D9488] hover:shadow-elevated transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-3 py-1 font-mono text-xs font-bold text-white">
                    <GraduationCap className="h-3.5 w-3.5 text-teal-300" />
                    BS {prog.code}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[#0D9488]">
                    {prog.appendix}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-bold text-[#1C1917]">
                  BS {prog.name}
                </h3>
                <ul className="space-y-1 text-xs text-stone-600">
                  {prog.courses.map((dc) => (
                    <li key={dc.name} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0D9488] mt-0.5" />
                      <span>{dc.name}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#F3ECE1] flex items-center justify-between text-xs font-bold text-[#0D9488]">
                <span>{user ? 'View Domain Curriculum' : 'Sign In for Domain Curriculum'}</span>
                {user ? <ArrowRight className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
