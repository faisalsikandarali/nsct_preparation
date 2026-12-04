'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { BS_PROGRAMMES_2027 } from '@/lib/nsct-2027-data';
import { Difficulty } from '@/types/nsct';
import { cn } from '@/lib/cn';

type PracticeModeOption = 'course' | 'mix' | 'mock';

const COMPUTING_CORE_COURSES = [
  { code: 'PF', id: 'programming-fundamentals', name: 'Programming Fundamentals' },
  { code: 'OOP', id: 'object-oriented-programming', name: 'Object Oriented Programming' },
  { code: 'DB', id: 'database-systems', name: 'Database Systems' },
  { code: 'DS', id: 'data-structures', name: 'Data Structures' },
  { code: 'IS', id: 'information-security', name: 'Information Security' },
  { code: 'AI', id: 'artificial-intelligence', name: 'Artificial Intelligence' },
  { code: 'CN', id: 'computer-networks', name: 'Computer Networks' },
  { code: 'SE', id: 'software-engineering', name: 'Software Engineering' },
  { code: 'OS', id: 'operating-systems', name: 'Operating Systems' },
  { code: 'AA', id: 'analysis-of-algorithms', name: 'Analysis of Algorithms' },
];

export function PracticeGuestConfigurator({
  initialArea,
}: {
  initialArea?: string;
}) {
  const [mode, setMode] = useState<PracticeModeOption>('course');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(() => {
    const matched = COMPUTING_CORE_COURSES.find((c) => c.id === initialArea);
    return matched ? matched.id : COMPUTING_CORE_COURSES[0].id;
  });
  const [questionCount, setQuestionCount] = useState<20 | 40>(20);
  const [programmeCode, setProgrammeCode] = useState<string>('CS');
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All');

  const selectedCourse = useMemo(
    () =>
      COMPUTING_CORE_COURSES.find((c) => c.id === selectedCourseId) ??
      COMPUTING_CORE_COURSES[0],
    [selectedCourseId]
  );

  const selectedProgramme = useMemo(
    () =>
      BS_PROGRAMMES_2027.find((p) => p.code === programmeCode) ??
      BS_PROGRAMMES_2027[0],
    [programmeCode]
  );

  const totalQuestions =
    mode === 'course' ? questionCount : mode === 'mix' ? 50 : 100;
  const modeLabel =
    mode === 'course'
      ? 'Course practice'
      : mode === 'mix'
      ? 'Quick Mix'
      : 'Full mock';
  const timeLabel = mode === 'mock' ? '2 Hours' : 'Untimed';
  const answersLabel =
    mode === 'mock' ? 'At the end' : 'After each question';

  const targetNextUrl =
    mode === 'mock'
      ? `/mock-test`
      : `/practice?area=${encodeURIComponent(
          mode === 'mix' ? 'all' : selectedCourse.id
        )}`;

  const loginHref = `/login?next=${encodeURIComponent(targetNextUrl)}`;
  const signupHref = `/signup?next=${encodeURIComponent(targetNextUrl)}`;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Step 1 & Step 2 */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: How do you want to practise? */}
          <section className="rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1917] font-mono text-xs font-bold text-white">
                1
              </span>
              <h1 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
                How do you want to practise?
              </h1>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {[
                {
                  id: 'course' as PracticeModeOption,
                  badge: 'UNTIMED',
                  title: 'Course practice',
                  desc: '20 or 40 questions from one course. See the answer after each question.',
                },
                {
                  id: 'mix' as PracticeModeOption,
                  badge: 'UNTIMED',
                  title: 'Quick Mix',
                  desc: '50 questions mixed across all Section I Computing Core & Section II Domain courses.',
                },
                {
                  id: 'mock' as PracticeModeOption,
                  badge: '2 HOURS',
                  title: 'Full mock',
                  desc: '100 questions built like HEC NSCT Part A: 75% Computing Core + 25% Domain Core. Answers at the end.',
                },
              ].map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={cn(
                      'relative rounded-2xl border p-4 text-left transition-all space-y-2',
                      active
                        ? 'border-[#EA580C] bg-[#FFEDD5]/65 shadow-sm'
                        : 'border-[#E7E0D6] bg-[#FAF6F0]/60 hover:border-[#EA580C]/50 hover:bg-white'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
                          active
                            ? 'bg-[#EA580C] text-white'
                            : 'bg-white border border-[#E7E0D6] text-stone-600'
                        )}
                      >
                        {opt.badge}
                      </span>
                      {active && (
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1C1917] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <p className="font-heading text-base font-bold text-[#1C1917]">
                      {opt.title}
                    </p>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            {mode === 'course' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-bold text-stone-500">
                  Set Size:
                </span>
                {([20, 40] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={cn(
                      'rounded-full px-3.5 py-1 text-xs font-bold border transition-colors',
                      questionCount === cnt
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-[#FAF6F0] text-[#1C1917] border-[#E7E0D6] hover:border-[#EA580C]'
                    )}
                  >
                    {cnt} Questions
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Step 2: Course & Programme */}
          <section className="rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1C1917] font-mono text-xs font-bold text-white">
                2
              </span>
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
                Course
              </h2>
            </div>

            {/* Section I: Computing Core */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#1C1917]">
                  Section I · Computing Core
                </span>
                <span className="text-stone-500">
                  75% of Part A, every programme
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COMPUTING_CORE_COURSES.map((course) => {
                  const active = selectedCourseId === course.id;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => setSelectedCourseId(course.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-all',
                        active
                          ? 'border-[#EA580C] bg-[#FFEDD5]/65 shadow-xs'
                          : 'border-[#E7E0D6] bg-[#FAF6F0]/50 hover:border-[#EA580C]/50 hover:bg-white'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold',
                            active
                              ? 'bg-[#1C1917] text-white'
                              : 'bg-white border border-[#E7E0D6] text-stone-600'
                          )}
                        >
                          {course.code}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-[#1C1917] truncate">
                          {course.name}
                        </span>
                      </div>
                      {active && (
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EA580C] text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section II: Your programme */}
            <div className="space-y-3 pt-2 border-t border-[#E7E0D6]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#1C1917]">
                  Section II · Your programme
                </span>
                <span className="text-stone-500">25% of Part A</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {BS_PROGRAMMES_2027.map((prog) => {
                  const active = prog.code === programmeCode;
                  return (
                    <button
                      key={prog.code}
                      type="button"
                      onClick={() => setProgrammeCode(prog.code)}
                      className={cn(
                        'rounded-full px-3.5 py-1.5 font-mono text-xs font-bold border transition-colors',
                        active
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FAF6F0] text-[#1C1917] border-[#E7E0D6] hover:border-[#EA580C]'
                      )}
                    >
                      {prog.code}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {selectedProgramme.courses.map((dc, idx) => (
                  <div
                    key={dc.name}
                    className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] p-3 space-y-1"
                  >
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                      Domain #{idx + 1}
                    </span>
                    <p className="text-xs font-bold text-[#1C1917] leading-snug">
                      {dc.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Sticky Summary & Login CTA */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6 rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-7 text-[#FAF6F0] shadow-elevated space-y-5">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-stone-400">
              YOUR SET
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-mono text-4xl sm:text-5xl font-bold text-[#EA580C]">
                {totalQuestions}
              </span>
              <span className="text-base font-medium text-stone-300">
                questions
              </span>
            </div>
          </div>

          <div className="space-y-2.5 border-y border-white/10 py-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-stone-400">Mode</span>
              <span className="font-bold text-white">{modeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-stone-400">
                {mode === 'course' ? 'Course' : 'Programme'}
              </span>
              <span className="font-bold text-white text-right">
                {mode === 'course'
                  ? selectedCourse.name
                  : `BS ${selectedProgramme.name} (${selectedProgramme.code})`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-stone-400">Time</span>
              <span className="font-bold text-white">{timeLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-stone-400">Answers</span>
              <span className="font-bold text-white">{answersLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-stone-400">Difficulty</span>
              <div className="flex flex-wrap justify-end gap-1">
                {(['All', 'Easy', 'Moderate', 'Difficult'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors',
                      difficulty === d
                        ? 'bg-[#0D9488] text-white'
                        : 'bg-white/10 text-stone-300 hover:bg-white/20'
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <Link
              href={loginHref}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
            >
              <span>Log in to start</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="text-center text-xs text-stone-300">
              New here?{' '}
              <Link
                href={signupHref}
                className="font-bold text-orange-300 underline hover:text-white"
              >
                Create an account
              </Link>
              . Your selection is kept.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
