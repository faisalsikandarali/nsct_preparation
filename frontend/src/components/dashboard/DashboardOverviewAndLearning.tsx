'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookOpen,
  ClipboardCheck,
  Flame,
  GraduationCap,
  PenTool,
  PlayCircle,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { fetchPartBLeaderboard } from '@/lib/api-client';
import { MockTestCbtWorkspace } from './MockTestCbtWorkspace';
import { PromptPracticeWorkspace } from './PromptPracticeWorkspace';
import { LEARNING_COURSES } from '@/lib/learn-curriculum';
import { BS_PROGRAMMES_2027 } from '@/lib/nsct-2027-data';
import { LearnProgressState, makeLessonKey } from '@/lib/learn-progress';
import {
  DashboardData,
  MockExamActiveAttempt,
  MockHistoryResponse,
  PartBHistoryResponse,
  PartBLeaderboardResponse,
  UserProfile,
} from '@/types/nsct';
import { DashboardTab } from './DashboardShell';
import {
  CoreCoursesVisualChart,
  PartBRubricVisual,
  ReadinessDonutGrid,
  SvgScoreTrendChart,
} from './DashboardCharts';
import { computeProfileCompletion } from '@/lib/profile-completion';
import { cn } from '@/lib/cn';

function computeLearningSummary(progress: LearnProgressState) {
  const totalLessons = LEARNING_COURSES.reduce((s, c) => s + c.lessons.length, 0);
  const completedCount = progress.completedLessons.length;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  let continueInfo: {
    courseId: string;
    courseName: string;
    lastLessonSlug: string;
    lastLessonTitle: string;
    coursePct: number;
    courseDone: number;
    courseTotal: number;
    nextLessonSlug: string;
    nextLessonTitle: string;
  } | null = null;

  if (progress.lastVisited) {
    const course = LEARNING_COURSES.find((c) => c.id === progress.lastVisited!.courseId);
    if (course) {
      const courseDone = course.lessons.filter((l) =>
        progress.completedLessons.includes(makeLessonKey(course.id, l.slug))
      ).length;
      const courseTotal = course.lessons.length;
      const coursePct = courseTotal > 0 ? Math.round((courseDone / courseTotal) * 100) : 0;
      const nextUnfinished =
        course.lessons.find(
          (l) => !progress.completedLessons.includes(makeLessonKey(course.id, l.slug))
        ) ?? course.lessons[0];

      continueInfo = {
        courseId: course.id,
        courseName: course.name,
        lastLessonSlug: progress.lastVisited.topicSlug,
        lastLessonTitle: progress.lastVisited.topicTitle,
        coursePct,
        courseDone,
        courseTotal,
        nextLessonSlug: nextUnfinished?.slug ?? progress.lastVisited.topicSlug,
        nextLessonTitle: nextUnfinished?.title ?? progress.lastVisited.topicTitle,
      };
    }
  }

  return { totalLessons, completedCount, pct, continueInfo };
}

export function OverviewView({
  user,
  dashboard,
  learnProgress,
  mockHistory,
  activeMock,
  partBHistory,
  onNavigateTab,
}: {
  user: UserProfile;
  dashboard: DashboardData;
  learnProgress: LearnProgressState;
  mockHistory: MockHistoryResponse | null;
  activeMock: MockExamActiveAttempt | null;
  partBHistory: PartBHistoryResponse | null;
  onNavigateTab: (tab: DashboardTab) => void;
}) {
  const learn = computeLearningSummary(learnProgress);

  const summaryCards = [
    {
      label: 'Learning Progress',
      value: `${learn.pct}%`,
      sub: `${learn.completedCount}/${learn.totalLessons} lessons done`,
      icon: BookOpen,
      tone: 'text-[#EA580C]',
    },
    {
      label: 'Part A Mocks',
      value: String(mockHistory?.summary.totalAttempts ?? 0),
      sub:
        mockHistory?.summary.bestScore !== null && mockHistory?.summary.bestScore !== undefined
          ? `Best: ${mockHistory.summary.bestScore}%`
          : 'No mock yet',
      icon: ClipboardCheck,
      tone: 'text-[#0D9488]',
    },
    {
      label: 'Part B Prompts',
      value: String(partBHistory?.summary.totalAttempts ?? 0),
      sub:
        partBHistory?.summary.latestEstimatedScore !== null &&
        partBHistory?.summary.latestEstimatedScore !== undefined
          ? `Latest Est: ${partBHistory.summary.latestEstimatedScore}/100`
          : 'Practice ready',
      icon: PenTool,
      tone: 'text-[#1C1917]',
    },
    {
      label: 'Study Streak',
      value: `${dashboard.summary.streakDays}d`,
      sub: `${dashboard.summary.totalAnswered} MCQs answered`,
      icon: Flame,
      tone: 'text-[#EA580C]',
    },
  ];

  const profileCompletion = computeProfileCompletion(user);
  const promptNotif = partBHistory?.latestPromptNotification;

  return (
    <div className="space-y-6">
      {promptNotif && !promptNotif.alreadyAttempted && (
        <section className="rounded-[18px] border border-teal-200 bg-[#CCFBF1]/50 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white">
              <Bell className="h-4 w-4" />
            </span>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                  New Prompt Today
                </span>
                <span className="text-[11px] font-semibold text-[#115E59]">
                  {promptNotif.theme} · {promptNotif.difficulty}
                </span>
              </div>
              <p className="font-heading text-sm sm:text-base font-bold text-[#1C1917]">
                {promptNotif.title}
              </p>
              <p className="text-xs text-stone-600">
                Write today&apos;s prompt to build your daily streak, get your C1–C5 score, and unlock the 100% Reference Solution.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard?tab=part-b"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
          >
            <span>Write Today&apos;s Prompt →</span>
          </Link>
        </section>
      )}

      {!profileCompletion.isComplete && (
        <section className="rounded-[18px] border border-[#EA580C]/40 bg-[#FFEDD5]/60 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <p className="text-xs sm:text-sm font-bold text-[#1C1917]">
                Profile Completion: {profileCompletion.percent}%
              </p>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#9A3412] border border-orange-200">
                Missing: {profileCompletion.missingFields.join(', ')}
              </span>
            </div>
            <div className="h-2 w-full max-w-md rounded-full bg-white border border-orange-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all"
                style={{ width: `${profileCompletion.percent}%` }}
              />
            </div>
          </div>
          <Link
            href="/dashboard?tab=profile"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
          >
            <span>Complete Profile →</span>
          </Link>
        </section>
      )}

      {/* Welcome Hero */}
      <section className="rounded-[20px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-5 sm:p-6 text-[#FAF6F0] shadow-elevated space-y-5">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-orange-300">
            {user.university || 'University not set'} · {user.semester || 'Semester not set'}
          </p>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {user.name}
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 max-w-2xl leading-relaxed">
            Manage your NSCT 2027 Part A Computing Core &amp; Domain Core preparation, Part B Prompt Writing practice, and study targets from one workspace.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
          {learn.continueInfo ? (
            <Link
              href={`/learn/${learn.continueInfo.courseId}/${learn.continueInfo.nextLessonSlug}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <PlayCircle className="h-4 w-4" />
              <span>Continue Learning</span>
            </Link>
          ) : (
            <Link
              href="/learn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              <span>Start Learning Center</span>
            </Link>
          )}
          <Link
            href="/dashboard?tab=mock-tests"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#1C1917] px-5 py-3 text-xs sm:text-sm font-bold hover:bg-[#FFEDD5] transition-colors"
          >
            <ClipboardCheck className="h-4 w-4 text-[#EA580C]" />
            <span>{activeMock ? 'Resume Mock Test' : 'Start Mock Test'}</span>
          </Link>
          <Link
            href="/prompt-practice"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors"
          >
            <PenTool className="h-4 w-4" />
            <span>Prompt Writing</span>
          </Link>
        </div>
      </section>

      {/* 2-Column Mobile / 4-Column Desktop Summary Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="h-full flex flex-col justify-between rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  {card.label}
                </span>
                <Icon className={cn('h-4 w-4 shrink-0', card.tone)} />
              </div>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#1C1917]">
                {card.value}
              </p>
              <p className="text-xs text-stone-500 truncate">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Visual Readiness Overview (Donut Rings + 10-Course Progress Graph) */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917] flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[#EA580C]" />
              <span>Preparation Analytics &amp; Readiness</span>
            </h3>
            <p className="text-xs text-stone-500">
              Live visual breakdown across Learning Core, MCQ practice, Part A mocks, and Part B writing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            Full Analytics →
          </button>
        </div>

        <ReadinessDonutGrid
          learnPct={learn.pct}
          learnSub={`${learn.completedCount}/${learn.totalLessons} lessons`}
          mcqAccuracy={dashboard.summary.overallAccuracy}
          mcqSub={`${dashboard.summary.totalAnswered} MCQs`}
          mockAvg={mockHistory?.summary.averageScore ?? 0}
          mockSub={`${mockHistory?.summary.totalAttempts ?? 0} mocks`}
          partBAvg={partBHistory?.summary.latestEstimatedScore ?? 0}
          partBSub={`${partBHistory?.summary.totalAttempts ?? 0} prompts`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-[#E7E0D6]">
          <SvgScoreTrendChart
            title="Part A Mock Score Trend"
            points={[...(mockHistory?.attempts ?? [])]
              .reverse()
              .slice(-8)
              .map((att, idx) => ({
                label: `#${idx + 1}`,
                value: att.percentage ?? 0,
              }))}
            strokeColor="#EA580C"
            emptyHint="Take your first Part A CBT Mock Test to plot your score progression here."
          />

          <CoreCoursesVisualChart dashboard={dashboard} learnProgress={learnProgress} />
        </div>
      </section>

      {/* Continue Learning Full-Width Card */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#EA580C]" />
            <span>Continue Learning</span>
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('learning')}
            className="text-xs font-bold text-[#EA580C] hover:underline"
          >
            View All 10 Courses →
          </button>
        </div>

        {learn.continueInfo ? (
          <div className="rounded-2xl border border-orange-200 bg-[#FFEDD5]/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  {learn.continueInfo.courseName}
                </span>
                <span className="font-mono text-xs font-bold text-[#EA580C]">
                  {learn.continueInfo.coursePct}% ({learn.continueInfo.courseDone}/
                  {learn.continueInfo.courseTotal} lessons)
                </span>
              </div>
              <p className="text-xs text-stone-600">
                Last visited: <strong className="text-[#1C1917]">{learn.continueInfo.lastLessonTitle}</strong>
              </p>
              <p className="text-sm font-bold text-[#1C1917]">
                Next recommended: {learn.continueInfo.nextLessonTitle}
              </p>
              <div className="h-2 w-full max-w-md rounded-full bg-white overflow-hidden border border-orange-200">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488]"
                  style={{ width: `${learn.continueInfo.coursePct}%` }}
                />
              </div>
            </div>

            <Link
              href={`/learn/${learn.continueInfo.courseId}/${learn.continueInfo.nextLessonSlug}`}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
            >
              <span>Resume Lesson</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-heading text-base font-bold text-[#1C1917]">
                Start your NSCT 2027 Learning Path
              </p>
              <p className="text-xs sm:text-sm text-stone-600">
                You haven&apos;t opened a lesson yet. Begin with Programming Fundamentals or explore all 10 Computing Core courses.
              </p>
            </div>
            <Link
              href="/learn"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] shrink-0"
            >
              <span>Browse Learning Center</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Recent Part A & Part B Performance Snapshot */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="h-full flex flex-col justify-between rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-[#1C1917]">
              Part A CBT Mock Summary
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('mock-tests')}
              className="text-xs font-bold text-[#EA580C] hover:underline"
            >
              Details →
            </button>
          </div>
          {mockHistory && mockHistory.attempts.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-stone-600">Latest Attempt</span>
                <span className="font-mono text-lg font-bold text-[#1C1917]">
                  {mockHistory.attempts[0].percentage ?? 0}% ({mockHistory.attempts[0].score}/
                  {mockHistory.attempts[0].totalQuestions})
                </span>
              </div>
              <p className="text-xs text-stone-500">
                BS {mockHistory.attempts[0].programmeName} · Sec I: {mockHistory.attempts[0].section1Percentage}% · Sec II: {mockHistory.attempts[0].section2Percentage}%
              </p>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-stone-500">
              No Part A CBT mock tests completed yet.
            </p>
          )}
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-[#1C1917]">
              Prompt Writing Summary
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('part-b')}
              className="text-xs font-bold text-[#EA580C] hover:underline"
            >
              Details →
            </button>
          </div>
          {partBHistory && partBHistory.attempts.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-stone-600">{partBHistory.attempts[0].scenarioTitle}</span>
                <span className="font-mono text-sm font-bold text-[#EA580C]">
                  {partBHistory.attempts[0].estimatedScore !== null
                    ? `${partBHistory.attempts[0].estimatedScore}/100 Est.`
                    : partBHistory.attempts[0].status === 'draft'
                      ? 'Draft'
                      : 'Saved'}
                </span>
              </div>
              <p className="text-xs text-stone-500">
                {partBHistory.attempts[0].wordCount} words · {partBHistory.summary.totalAttempts} submitted
              </p>
            </div>
          ) : (
            <p className="text-xs sm:text-sm text-stone-500">
              No Part B writing attempts yet. Practice 30-minute scenario prompts.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

export function LearningView({
  learnProgress,
}: {
  learnProgress: LearnProgressState;
}) {
  const learn = computeLearningSummary(learnProgress);

  return (
    <div className="space-y-6">
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">
            10 Computing Core Courses (75% of Part A)
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Completed {learn.completedCount} of {learn.totalLessons} published lessons ({learn.pct}%).
          </p>
        </div>
        <Link
          href="/learn"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs font-bold text-white hover:bg-[#C2410C] shrink-0"
        >
          <span>Open Learning Center</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {LEARNING_COURSES.map((course) => {
          const done = course.lessons.filter((l) =>
            learnProgress.completedLessons.includes(makeLessonKey(course.id, l.slug))
          ).length;
          const total = course.lessons.length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          return (
            <div
              key={course.id}
              className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-[#EA580C]">
                    Core #{course.number} · {course.partAWeightPct}% Part A
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1C1917]">
                    {done}/{total} ({pct}%)
                  </span>
                </div>
                <h3 className="font-heading text-base font-bold text-[#1C1917]">
                  {course.name}
                </h3>
                <div className="h-1.5 rounded-full bg-[#F3ECE1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Link
                  href={`/learn/${course.id}`}
                  className="text-xs font-bold text-[#EA580C] hover:underline"
                >
                  Open Course Lessons →
                </Link>
                {course.practiceAreaId && (
                  <Link
                    href={`/practice?area=${encodeURIComponent(course.practiceAreaId)}`}
                    className="text-xs font-semibold text-stone-600 hover:text-[#1C1917]"
                  >
                    Practice MCQs
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 10 BS Programmes Domain Core Quick Links */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-3">
        <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-[#0D9488]" />
          <span>10 BS Programmes · Domain Core Guides (25% of Part A)</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {BS_PROGRAMMES_2027.map((p) => (
            <Link
              key={p.code}
              href={`/learn/programmes/${p.code.toLowerCase()}`}
              className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C]"
            >
              BS {p.name} ({p.code})
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function MockTestsView({
  mockHistory,
  activeMock,
}: {
  mockHistory: MockHistoryResponse | null;
  activeMock: MockExamActiveAttempt | null;
}) {
  const [showSimulator, setShowSimulator] = useState(false);

  if (showSimulator) {
    return <MockTestCbtWorkspace embedded onExit={() => setShowSimulator(false)} />;
  }

  return (
    <div className="space-y-6">
      {activeMock && (
        <div className="rounded-[20px] border-2 border-[#EA580C] bg-[#FFEDD5]/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-bold uppercase text-[#9A3412]">
              Active CBT Attempt In Progress
            </p>
            <p className="font-heading text-lg font-bold text-[#1C1917]">
              BS {activeMock.programmeName} ({activeMock.programmeCode}) · {activeMock.totalQuestions} MCQs
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSimulator(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] shrink-0"
          >
            <span>Resume CBT Exam</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-[#1C1917]">
            NSCT 2027 Part A CBT Mock Tests
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Practice scores only — not official HEC results.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSimulator(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs font-bold text-white hover:bg-[#C2410C] shrink-0"
        >
          <span>Start New Mock Test</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[
          { label: 'Total Attempts', val: String(mockHistory?.summary.totalAttempts ?? 0) },
          {
            label: 'Best Score',
            val:
              mockHistory?.summary.bestScore !== null && mockHistory?.summary.bestScore !== undefined
                ? `${mockHistory.summary.bestScore}%`
                : '—',
          },
          {
            label: 'Average Score',
            val:
              mockHistory?.summary.averageScore !== null &&
              mockHistory?.summary.averageScore !== undefined
                ? `${mockHistory.summary.averageScore}%`
                : '—',
          },
          {
            label: 'Latest Score',
            val:
              mockHistory?.summary.latestScore !== null &&
              mockHistory?.summary.latestScore !== undefined
                ? `${mockHistory.summary.latestScore}%`
                : '—',
          },
        ].map((s) => (
          <div key={s.label} className="h-full flex flex-col justify-between rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">{s.label}</p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#1C1917]">{s.val}</p>
          </div>
        ))}
      </div>

      {mockHistory && mockHistory.summary.weakCourses.length > 0 && (
        <div className="rounded-[18px] border border-orange-200 bg-[#FFEDD5]/50 p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
            Weak Courses (&lt;60% across mocks)
          </p>
          <div className="flex flex-wrap gap-2">
            {mockHistory.summary.weakCourses.map((wc) => (
              <Link
                key={wc.courseId}
                href={`/learn/${wc.courseId}`}
                className="rounded-full bg-white border border-orange-200 px-3 py-1 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]"
              >
                {wc.courseName} ({wc.percentage}%)
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Attempts: Compact Cards on Mobile, Table on Desktop */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-sm">
        {!mockHistory || mockHistory.attempts.length === 0 ? (
          <p className="text-sm text-stone-500">
            No Part A CBT mock tests completed yet.
          </p>
        ) : (
          <>
            <div className="md:hidden space-y-3">
              {mockHistory.attempts.map((att) => (
                <div
                  key={att.id}
                  className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#1C1917]">
                      BS {att.programmeName} ({att.programmeCode})
                    </span>
                    <span className="font-mono text-sm font-bold text-[#EA580C]">
                      {att.percentage ?? 0}%
                    </span>
                  </div>
                  <p className="font-mono text-xs text-stone-600">
                    {att.score}/{att.totalQuestions} · Sec I: {att.section1Percentage}% · Sec II: {att.section2Percentage}%
                  </p>
                  <Link
                    href={`/mock-test?attemptId=${encodeURIComponent(att.id)}`}
                    className="inline-block text-xs font-bold text-[#EA580C] hover:underline"
                  >
                    View Full Report →
                  </Link>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                    <th className="py-3 pr-4">Programme</th>
                    <th className="py-3 pr-4">Score</th>
                    <th className="py-3 pr-4">Sec I (75%) / Sec II (25%)</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Analysis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {mockHistory.attempts.map((att) => (
                    <tr key={att.id}>
                      <td className="py-3 pr-4 font-semibold text-[#1C1917]">
                        BS {att.programmeName} ({att.programmeCode})
                      </td>
                      <td className="py-3 pr-4 font-mono font-bold">
                        {att.score ?? 0}/{att.totalQuestions} ({att.percentage ?? 0}%)
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-stone-600">
                        {att.section1Percentage}% · {att.section2Percentage}%
                      </td>
                      <td className="py-3 pr-4 capitalize text-xs text-stone-600">{att.status}</td>
                      <td className="py-3">
                        <Link
                          href={`/mock-test?attemptId=${encodeURIComponent(att.id)}`}
                          className="text-xs font-bold text-[#EA580C] hover:underline"
                        >
                          View Report →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function PartBView({
  partBHistory,
}: {
  partBHistory: PartBHistoryResponse | null;
}) {
  const [leaderboard, setLeaderboard] = useState<PartBLeaderboardResponse | null>(null);
  const [showStudio, setShowStudio] = useState(false);

  useEffect(() => {
    fetchPartBLeaderboard()
      .then((res) => setLeaderboard(res))
      .catch(() => {});
  }, []);

  if (showStudio) {
    return <PromptPracticeWorkspace embedded onExit={() => setShowStudio(false)} />;
  }

  const streak = partBHistory?.summary.streak;
  const promptNotif = partBHistory?.latestPromptNotification;

  return (
    <div className="space-y-6">
      {promptNotif && !promptNotif.alreadyAttempted && (
        <section className="rounded-[18px] border border-teal-200 bg-[#CCFBF1]/50 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white">
              <Bell className="h-4 w-4" />
            </span>
            <div className="space-y-0.5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                New Daily Prompt Notification
              </p>
              <p className="font-heading text-sm sm:text-base font-bold text-[#1C1917]">
                {promptNotif.title}
              </p>
              <p className="text-xs text-stone-600">
                Complete this prompt today to extend your streak and compare with the 100% Reference Solution.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowStudio(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] shrink-0"
          >
            <span>Attempt Now →</span>
          </button>
        </section>
      )}

      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl font-bold text-[#1C1917]">
              Prompt Writing Practice (C1–C5)
            </h2>
            <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
              Instant Scoring + 100% Solution Live
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-600">
            Write prompts for daily engineering scenarios and get instant C1–C5 scoring, exact mistake detection, and the 100% Reference Solution right after submitting.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowStudio(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-3 text-xs font-bold text-white hover:bg-[#C2410C] shrink-0"
        >
          <span>Start Prompt Writing</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[
          {
            label: 'Daily Streak',
            val: `${streak?.currentDays ?? 0}d`,
            sub: `Best: ${streak?.longestDays ?? 0}d · ${streak?.todayCompleted ? 'Today Done ✓' : 'Write Today!'}`,
          },
          {
            label: 'Submitted Prompts',
            val: String(partBHistory?.summary.totalAttempts ?? 0),
            sub: `${partBHistory?.summary.draftCount ?? 0} saved drafts`,
          },
          {
            label: 'Best Score',
            val:
              partBHistory?.summary.bestEstimatedScore !== null &&
              partBHistory?.summary.bestEstimatedScore !== undefined
                ? `${partBHistory.summary.bestEstimatedScore}/100`
                : '—',
            sub: 'Highest C1–C5 mark',
          },
          {
            label: 'Prompt Rank',
            val: leaderboard?.myRank ? `#${leaderboard.myRank}` : '—',
            sub: leaderboard ? `of ${leaderboard.totalCompetitors} writers` : 'Submit to rank',
          },
        ].map((s) => (
          <div key={s.label} className="h-full flex flex-col justify-between rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">{s.label}</p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#1C1917]">{s.val}</p>
            <p className="text-[11px] font-semibold text-stone-500">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-sm">
        {!partBHistory || partBHistory.attempts.length === 0 ? (
          <p className="text-sm text-stone-500">
            No Part B writing attempts recorded yet.
          </p>
        ) : (
          <>
            <div className="md:hidden space-y-3">
              {partBHistory.attempts.map((att) => (
                <div
                  key={att.id}
                  className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-4 space-y-2"
                >
                  <p className="font-semibold text-sm text-[#1C1917]">{att.scenarioTitle}</p>
                  <p className="font-mono text-xs text-stone-600">
                    {att.wordCount} words · {att.status} ·{' '}
                    {att.estimatedScore !== null
                      ? `${att.estimatedScore}/100 Est.`
                      : att.aiStatus === 'ai_unavailable'
                        ? 'Saved (AI inactive)'
                        : 'Draft'}
                  </p>
                  <Link
                    href={`/prompt-practice?attemptId=${encodeURIComponent(att.id)}`}
                    className="inline-block text-xs font-bold text-[#EA580C] hover:underline"
                  >
                    {att.status === 'draft' ? 'Resume Draft →' : 'View Submission →'}
                  </Link>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                    <th className="py-3 pr-4">Scenario</th>
                    <th className="py-3 pr-4">Words</th>
                    <th className="py-3 pr-4">Practice Est.</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {partBHistory.attempts.map((att) => (
                    <tr key={att.id}>
                      <td className="py-3 pr-4 font-semibold text-[#1C1917]">{att.scenarioTitle}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-stone-600">{att.wordCount}</td>
                      <td className="py-3 pr-4 font-mono font-bold">
                        {att.estimatedScore !== null ? `${att.estimatedScore}/100` : '—'}
                      </td>
                      <td className="py-3 pr-4 capitalize text-xs text-stone-600">{att.status}</td>
                      <td className="py-3">
                        <Link
                          href={`/prompt-practice?attemptId=${encodeURIComponent(att.id)}`}
                          className="text-xs font-bold text-[#EA580C] hover:underline"
                        >
                          {att.status === 'draft' ? 'Resume Draft →' : 'View →'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Prompt Engineering Leaderboard */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#EA580C]" />
            <span>Prompt Engineering Rankings (Top Writers)</span>
          </h3>
          {leaderboard?.myRank && (
            <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-mono text-xs font-bold text-[#9A3412]">
              Your Rank: #{leaderboard.myRank}
            </span>
          )}
        </div>

        {!leaderboard || leaderboard.toppers.length === 0 ? (
          <p className="text-sm text-stone-500">
            No ranked prompt submissions yet. Be the first to submit today&apos;s prompt!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-500">
                  <th className="py-2.5 pr-4">Rank</th>
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">Best Score</th>
                  <th className="py-2.5 pr-4">Avg Score</th>
                  <th className="py-2.5 pr-4">Streak</th>
                  <th className="py-2.5">Prompts</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.toppers.map((row) => (
                  <tr key={row.userId} className="border-b border-[#E7E0D6]/50">
                    <td className="py-3 pr-4 font-mono font-bold text-[#EA580C]">#{row.rank}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-[#1C1917]">{row.name}</p>
                      <p className="text-[11px] text-stone-500">{row.university}</p>
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold text-[#0D9488]">
                      {row.bestScore}/100
                    </td>
                    <td className="py-3 pr-4 font-mono text-stone-700">{row.avgScore}/100</td>
                    <td className="py-3 pr-4 font-mono font-bold text-[#1C1917]">
                      {row.currentStreak}d
                    </td>
                    <td className="py-3 font-mono text-stone-600">{row.totalSubmissions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function AnalyticsView({
  dashboard,
  learnProgress,
  mockHistory,
  partBHistory,
}: {
  dashboard: DashboardData;
  learnProgress: LearnProgressState;
  mockHistory: MockHistoryResponse | null;
  partBHistory: PartBHistoryResponse | null;
}) {
  const partASeries = [...(mockHistory?.attempts ?? [])]
    .reverse()
    .slice(-8)
    .map((att, idx) => ({ label: `#${idx + 1}`, value: att.percentage ?? 0 }));
  const partBSeries = [...(partBHistory?.attempts ?? [])]
    .filter((a) => typeof a.estimatedScore === 'number')
    .reverse()
    .slice(-8)
    .map((att, idx) => ({ label: `#${idx + 1}`, value: att.estimatedScore ?? 0 }));

  const learn = computeLearningSummary(learnProgress);

  const weakMcqAreas = dashboard.areas
    .filter((a) => a.answered > 0 && a.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy);

  return (
    <div className="space-y-6">
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#EA580C]" />
            <span>Performance Analytics</span>
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Visual readiness rings, Part A CBT mock trend, Part B C1–C5 rubric breakdown, and weak-area insights.
          </p>
        </div>
      </section>

      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="font-heading text-lg font-bold text-[#1C1917]">
          Overall Readiness Snapshot
        </h3>
        <ReadinessDonutGrid
          learnPct={learn.pct}
          learnSub={`${learn.completedCount}/${learn.totalLessons} lessons`}
          mcqAccuracy={dashboard.summary.overallAccuracy}
          mcqSub={`${dashboard.summary.totalAnswered} MCQs`}
          mockAvg={mockHistory?.summary.averageScore ?? 0}
          mockSub={`${mockHistory?.summary.totalAttempts ?? 0} mocks`}
          partBAvg={partBHistory?.summary.latestEstimatedScore ?? 0}
          partBSub={`${partBHistory?.summary.totalAttempts ?? 0} prompts`}
        />
      </section>

      {/* Score History SVG Trend Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm">
          <SvgScoreTrendChart
            title="Part A Mock Score Trend"
            points={partASeries}
            strokeColor="#EA580C"
            emptyHint="Complete Part A CBT mock tests to visualize your score trend over time."
          />
        </section>

        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm">
          <SvgScoreTrendChart
            title="Prompt Writing Estimate Trend"
            points={partBSeries}
            strokeColor="#0D9488"
            unit="/100"
            emptyHint="Submit AI-evaluated Part B prompts to track your C1–C5 estimate trend."
          />
        </section>
      </div>

      {/* 10 Computing Core Courses + C1-C5 Rubric Visual Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h3 className="font-heading text-lg font-bold text-[#1C1917]">
            Computing Core: Lessons vs MCQ Accuracy
          </h3>
          <CoreCoursesVisualChart dashboard={dashboard} learnProgress={learnProgress} />
        </section>

        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <h3 className="font-heading text-lg font-bold text-[#1C1917]">
            Part B Prompt Writing (C1–C5 Criteria)
          </h3>
          <PartBRubricVisual partBHistory={partBHistory} />
        </section>
      </div>

      {/* Subject-Wise MCQ Mastery */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="font-heading text-lg font-bold text-[#1C1917]">
          Subject-Wise MCQ Mastery (Real Attempt Data)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {dashboard.areas.map((area) => (
            <div key={area.id} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[#1C1917]">
                <span className="truncate pr-2">{area.name}</span>
                <span className="font-mono shrink-0">
                  {area.answered > 0 ? `${area.accuracy}% (${area.correct}/${area.answered})` : '0%'}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#F3ECE1] overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full',
                    area.answered > 0 && area.accuracy < 60 ? 'bg-[#DC2626]' : 'bg-[#0D9488]'
                  )}
                  style={{ width: `${area.accuracy}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recommended Next Steps */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-3">
        <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
          <Target className="h-4 w-4 text-[#EA580C]" />
          <span>Recommended Next Steps</span>
        </h3>
        {weakMcqAreas.length === 0 && (mockHistory?.summary.weakCourses.length ?? 0) === 0 ? (
          <p className="text-xs sm:text-sm text-stone-600 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-[#0D9488] shrink-0" />
            <span>
              Complete more lessons, Part A mock tests, or topic quizzes to unlock personalized weak-area recommendations.
            </span>
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {weakMcqAreas.map((w) => (
              <Link
                key={w.id}
                href={`/practice?area=${encodeURIComponent(w.id)}`}
                className="rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-100"
              >
                Practice {w.shortName} ({w.accuracy}%) →
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
