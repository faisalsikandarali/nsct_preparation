'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, ArrowRight, Sparkles } from 'lucide-react';
import { HERO_SAMPLE_MCQS } from '@/lib/nsct-data';
import { useAuth } from '@/components/providers/AuthProvider';
import { cn } from '@/lib/cn';
import { hoverScale } from '@/lib/motion';
import { NsctCountdownTimer } from '@/components/sections/NsctCountdownTimer';

const CORE_2027_TICKER = [
  { id: 'feat-prompt', name: 'NEW: Instant Prompt Writing C1–C5 Scoring + 100% Solution', tag: 'LIVE', highlight: true },
  { id: 'feat-cbt', name: 'NSCT 2027 Part A CBT Simulator (75% Core + 25% Domain)', tag: 'NEW', highlight: true },
  { id: 'feat-streak', name: 'Daily Prompt Streak & Top Writers Leaderboard', tag: 'HOT', highlight: true },
  { id: 'pf', name: 'Programming Fundamentals', tag: '10% Core', highlight: false },
  { id: 'oop', name: 'Object Oriented Programming', tag: '10% Core', highlight: false },
  { id: 'db', name: 'Database Systems', tag: '10% Core', highlight: false },
  { id: 'ds', name: 'Data Structures', tag: '10% Core', highlight: false },
  { id: 'infosec', name: 'Information Security', tag: '10% Core', highlight: false },
  { id: 'ai', name: 'Artificial Intelligence', tag: '10% Core', highlight: false },
  { id: 'cn', name: 'Computer Networks', tag: '10% Core', highlight: false },
  { id: 'se', name: 'Software Engineering', tag: '10% Core', highlight: false },
  { id: 'os', name: 'Operating Systems', tag: '10% Core', highlight: false },
  { id: 'algo', name: 'Analysis of Algorithms', tag: '10% Core', highlight: false },
];

const HERO_WORDS = ['Master', 'the', 'Upcoming', 'NSCT', '2027'];

export function HeroBannerValueProposition() {
  const { user } = useAuth();
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const practiceHref = user ? '/practice' : '/login';

  const currentMcq = HERO_SAMPLE_MCQS[questionIdx];
  const isAnswered = selectedLabel !== null;
  const isCorrect = selectedLabel === currentMcq.correctLabel;

  const handleSelectOption = (label: string) => {
    if (isAnswered) return;
    setSelectedLabel(label);
  };

  const handleSkipOrNext = () => {
    setSelectedLabel(null);
    setQuestionIdx((prev) => (prev + 1) % HERO_SAMPLE_MCQS.length);
  };

  return (
    <section className="relative overflow-hidden border-b border-[#E7E0D6] bg-gradient-to-b from-white via-[#FAF6F0] to-[#F3ECE1]/70">
      {/* Subtle drifting Warm Terracotta & Teal ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] h-[420px] w-[420px] rounded-full bg-[#EA580C]/14 blur-[110px] anim-hx-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-[-10%] h-[320px] w-[320px] rounded-full bg-[#0D9488]/10 blur-[100px]"
      />

      <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-6 pb-8 sm:pt-8 sm:pb-10 lg:py-10 relative">
        <div className="grid gap-7 lg:gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Hero Copy & Primary CTA */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-orange-200 bg-[#FFEDD5] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#9A3412]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#0D9488] anim-hx-ping" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
              </span>
              <span>Upcoming HEC NSCT 2027 Blueprint</span>
            </div>

            <h1 className="h1-spec text-[#1C1917]">
              {HERO_WORDS.map((word, idx) => (
                <React.Fragment key={word}>
                  <span
                    className={cn(
                      'anim-hx-word-in',
                      idx >= 3 ? 'text-[#EA580C]' : 'text-[#1C1917]'
                    )}
                    style={{ animationDelay: `${idx * 70}ms` }}
                  >
                    {word}
                  </span>
                  {idx < HERO_WORDS.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </h1>

            <p className="text-lg sm:text-xl leading-relaxed text-stone-600 max-w-xl anim-hx-rise">
              Aligned with the new 2h 30m HEC NSCT 2027 specification: Part A (50–70 MCQs across 10 Computing Core + 3 BS Domain Core courses) and Part B (30-min Prompt Writing).
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <motion.div {...hoverScale}>
                <Link
                  href={practiceHref}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-7 py-3.5 text-base font-bold text-white shadow-terracottaGlow anim-cta-pulse hover:bg-[#C2410C] transition-colors duration-200"
                >
                  <span>Start Practicing</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <motion.div {...hoverScale}>
                <Link
                  href="/mock-test"
                  className="inline-flex items-center gap-2 rounded-full border border-[#0D9488] bg-[#CCFBF1]/70 px-6 py-3.5 text-base font-bold text-[#115E59] hover:bg-[#0D9488] hover:text-white transition-colors duration-200"
                >
                  <span>Part A Mock Test</span>
                </Link>
              </motion.div>

              <motion.div {...hoverScale}>
                <Link
                  href="/syllabus"
                  className="inline-flex items-center gap-2 rounded-full border border-[#D6CFC4] bg-white px-6 py-3.5 text-base font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors duration-200"
                >
                  <span>Explore 10 Areas</span>
                </Link>
              </motion.div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 max-w-lg border-t border-[#E7E0D6]">
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                  2h 30m
                </p>
                <p className="text-xs sm:text-sm text-stone-500">Part A (2h) + Part B (30m)</p>
              </div>
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#EA580C]">
                  75% / 25%
                </p>
                <p className="text-xs sm:text-sm text-stone-500">10 Core + 3 BS Domain</p>
              </div>
              <div>
                <p className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0D9488]">
                  50–70
                </p>
                <p className="text-xs sm:text-sm text-stone-500">Part A MCQs (No Neg.)</p>
              </div>
            </div>
          </div>

          {/* Right Column: Live NSCT 2027 Countdown + Interactive Sample MCQ Widget */}
          <div className="lg:col-span-5 space-y-3">
            <NsctCountdownTimer />

            <div
              key={currentMcq.id}
              className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-elevated anim-sx-swap"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F3ECE1]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
                  <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
                  {currentMcq.areaName}
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  {currentMcq.difficulty} · {questionIdx + 1}/{HERO_SAMPLE_MCQS.length}
                </span>
              </div>

              <p className="mt-3.5 font-heading text-lg sm:text-xl font-bold leading-snug tracking-[-0.02em] text-[#1C1917]">
                {currentMcq.question}
              </p>

              <div className="mt-3.5 space-y-2">
                {currentMcq.options.map((opt) => {
                  const chosen = selectedLabel === opt.label;
                  const correctOption = opt.label === currentMcq.correctLabel;

                  let buttonStyle =
                    'bg-[#FAF6F0]/75 text-[#1C1917] border-[#E7E0D6] hover:border-[#EA580C] hover:bg-[#FFEDD5]/55';
                  if (isAnswered) {
                    if (correctOption) {
                      buttonStyle =
                        'bg-[#CCFBF1] text-[#115E59] border-[#0D9488] font-semibold';
                    } else if (chosen) {
                      buttonStyle = 'bg-red-50 text-[#DC2626] border-[#DC2626]';
                    } else {
                      buttonStyle = 'bg-[#FAF6F0]/40 text-stone-400 border-stone-100';
                    }
                  }

                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelectOption(opt.label)}
                      disabled={isAnswered}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 text-left text-sm transition-all duration-200',
                        buttonStyle
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={cn(
                            'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold',
                            isAnswered && correctOption
                              ? 'border-[#0D9488] bg-[#0D9488] text-white'
                              : 'border-[#E7E0D6] bg-white text-[#1C1917]'
                          )}
                        >
                          {opt.label}
                        </span>
                        <span>{opt.text}</span>
                      </span>

                      {isAnswered && correctOption && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                      )}
                      {isAnswered && chosen && !correctOption && (
                        <XCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={cn(
                    'mt-4 rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed anim-sx-swap',
                    isCorrect
                      ? 'border-teal-200 bg-[#CCFBF1]/60 text-[#1C1917]'
                      : 'border-red-200 bg-red-50 text-[#1C1917]'
                  )}
                >
                  <p className="font-bold mb-1">
                    {isCorrect ? 'Correct!' : `Answer: ${currentMcq.correctLabel}`}
                  </p>
                  <p className="text-stone-700">{currentMcq.explanation}</p>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#F3ECE1]">
                <button
                  type="button"
                  onClick={handleSkipOrNext}
                  className="rounded-full px-3 py-1.5 text-sm font-semibold text-stone-600 hover:text-[#EA580C] hover:bg-[#FFEDD5] transition-colors"
                >
                  {isAnswered ? 'Next sample →' : 'Skip'}
                </button>
                <Link
                  href={practiceHref}
                  className="text-xs font-bold text-[#EA580C] hover:text-[#C2410C] underline underline-offset-4"
                >
                  Open full practice mode
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Tilted News & Feature Ticker */}
      <div className="relative overflow-hidden py-2">
        <div className="-rotate-[0.6deg] scale-[1.01] border-y border-orange-500/35 bg-gradient-to-r from-[#1C1917] via-[#292524] to-[#431407] text-[#FAF6F0] py-3 shadow-md">
          <div className="flex w-max items-center gap-8 anim-tk-scroll">
            {[...CORE_2027_TICKER, ...CORE_2027_TICKER].map((area, idx) => (
              <div key={`${area.id}-${idx}`} className="flex items-center gap-3 whitespace-nowrap text-sm">
                <span
                  className={`inline-block h-2 w-2 rounded-full ${
                    area.highlight ? 'bg-[#EA580C] animate-pulse' : 'bg-[#0D9488]'
                  }`}
                />
                <span className={area.highlight ? 'font-bold text-white' : 'font-medium text-stone-200'}>
                  {area.name}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                    area.highlight
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-[#0D9488]/20 border border-teal-400/35 text-teal-200'
                  }`}
                >
                  {area.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
