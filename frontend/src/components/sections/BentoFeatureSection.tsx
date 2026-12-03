'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Check, ArrowUpRight } from 'lucide-react';
import { fadeIn } from '@/lib/motion';
import { cn } from '@/lib/cn';

type DiffTab = 'Easy' | 'Moderate' | 'Difficult' | 'Mixed';

const DIFFICULTY_INFO: Record<
  DiffTab,
  { count: string; focus: string; badge: string }
> = {
  Easy: {
    count: '340 MCQs',
    focus: 'Core definitions, syntax rules, and direct recall warm-ups.',
    badge: 'Warm-up tier',
  },
  Moderate: {
    count: '440 MCQs',
    focus: 'Multi-step tracing, SQL joins, subnetting, and Big-O comparisons.',
    badge: 'Core exam tier',
  },
  Difficult: {
    count: '220 MCQs',
    focus: 'Edge cases, concurrency hazards, DP recurrences, and BCNF proofs.',
    badge: 'Rank-builder tier',
  },
  Mixed: {
    count: '1,000 MCQs',
    focus: 'Balanced across all three levels just like the official HEC NSCT.',
    badge: 'Mock default',
  },
};

const TOPIC_TILES = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  on: i < 24 || i === 26 || i === 28 || i === 31,
  label: `Topic ${i + 1}`,
}));

export function BentoFeatureSection() {
  const [diffTab, setDiffTab] = useState<DiffTab>('Moderate');
  const [timedMode, setTimedMode] = useState(true);

  const activeDiff = DIFFICULTY_INFO[diffTab];

  return (
    <section className="mx-auto max-w-6xl px-5 sm:px-8 py-16 sm:py-24">
      <motion.div {...fadeIn} className="max-w-3xl mb-12 space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#EA580C]">
          Crafted For Exam Focus
        </p>
        <h2 className="h2-spec text-[#1C1917]">Built around how the paper is marked</h2>
      </motion.div>

      <div className="grid gap-6 md:grid-cols-6">
        {/* 1. Deep Espresso NSCT 2027 Two-Part Blueprint Card */}
        <motion.article
          {...fadeIn}
          className="bc bc-weights md:col-span-3 justify-between gap-6"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold text-white">
              NSCT 2027 Blueprint · 2h 30m
            </span>
            <h3 className="h3-spec text-[#FAF6F0]">Two-Part Official Structure</h3>
            <p className="text-sm sm:text-base leading-relaxed text-stone-300">
              Part A (2 Hours, ~50–70 MCQs, no negative marking) splits 75% across 10 Computing Core courses (10% each) and 25% across your BS programme&apos;s 3 Domain Core courses.
            </p>
          </div>

          <div className="space-y-3.5 pt-2">
            {[
              {
                label: 'Part A · Section I: 10 Computing Core (10% each)',
                badge: '75% of Part A',
                width: '75%',
              },
              {
                label: 'Part A · Section II: 3 BS Domain Core (8.33% each)',
                badge: '25% of Part A',
                width: '25%',
              },
              {
                label: 'Part B · Prompt Writing (300–600 words, C1–C5 rubric)',
                badge: '30 Min · 100 Marks',
                width: '100%',
              },
            ].map((item, idx) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-medium">
                  <span className="text-stone-100">{item.label}</span>
                  <span className="shrink-0 font-mono font-bold text-teal-300 tabular-nums">
                    {item.badge}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] anim-hx-fill"
                    style={{
                      width: item.width,
                      animationDelay: `${idx * 90}ms`,
                    }}
                  />
                </div>
              </div>
            ))}
            <p className="text-[11px] text-stone-400 pt-1">
              Part B has no internet or AI access — only your written prompt&apos;s coverage is evaluated.
            </p>
          </div>
        </motion.article>

        {/* 2. Difficulty Tiers Card */}
        <motion.article
          {...fadeIn}
          className="bc md:col-span-3 bg-white justify-between gap-6"
        >
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
              Adaptive Depth
            </span>
            <h3 className="h3-spec text-[#1C1917]">Three difficulty levels</h3>
            <p className="text-sm sm:text-base leading-relaxed text-stone-600">
              Warm up on easy, build momentum on moderate, and stress-test on difficult—or mix all three.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Difficulty selector">
              {(['Easy', 'Moderate', 'Difficult', 'Mixed'] as DiffTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={diffTab === tab}
                  onClick={() => setDiffTab(tab)}
                  className={cn(
                    'rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition-colors duration-200',
                    diffTab === tab
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div
              key={diffTab}
              className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 anim-sx-swap"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-heading text-lg font-bold text-[#1C1917]">
                  {activeDiff.count}
                </span>
                <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 text-xs font-bold text-[#115E59]">
                  {activeDiff.badge}
                </span>
              </div>
              <p className="text-sm text-stone-600">{activeDiff.focus}</p>
            </div>
          </div>
        </motion.article>

        {/* 3. Explanation Card */}
        <motion.article
          {...fadeIn}
          className="bc md:col-span-2 bg-white justify-between gap-6"
        >
          <div className="space-y-3">
            <h3 className="h3-spec text-[#1C1917]">An explanation for every answer</h3>
            <p className="text-sm leading-relaxed text-stone-600">
              Every MCQ includes concise reasoning so you understand why the answer works and why the distractors fail.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl bg-[#CCFBF1] px-3 py-2 text-xs font-bold text-[#115E59] border border-teal-300">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#0D9488]" /> C · Hash set
              </span>
              <span className="font-mono">O(1) avg</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-medium text-stone-500 border border-[#E7E0D6]">
              <span>A · Sorted array</span>
              <span className="font-mono">O(log n)</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs font-medium text-stone-500 border border-[#E7E0D6]">
              <span>B · Linked list</span>
              <span className="font-mono">O(n)</span>
            </div>
          </div>
        </motion.article>

        {/* 4. Timer Card */}
        <motion.article
          {...fadeIn}
          className="bc md:col-span-2 bg-white justify-between gap-6"
        >
          <div className="space-y-3">
            <h3 className="h3-spec text-[#1C1917]">Timed or untimed</h3>
            <p className="text-sm leading-relaxed text-stone-600">
              Practise one subject at your own pace, or train on the 2h 30m NSCT 2027 sitting (2h Part A MCQs + 30m Part B Prompt Writing).
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-600">
                <Clock className="h-4 w-4 text-[#EA580C]" />
                <span>{timedMode ? 'Part A + B Sitting' : 'Untimed Study'}</span>
              </div>
              <button
                type="button"
                onClick={() => setTimedMode((v) => !v)}
                className="rounded-full bg-[#EA580C] px-3 py-1 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
              >
                Switch
              </button>
            </div>

            <div key={String(timedMode)} className="anim-sx-swap">
              <p className="font-mono text-3xl font-bold tracking-tight tabular-nums text-[#1C1917]">
                {timedMode ? '2h 30m' : 'No Limit'}
              </p>
              <p className="text-xs text-stone-500 mt-1">
                {timedMode
                  ? '50–70 MCQs (2h) + 1 Prompt Writing Task (30m)'
                  : 'Reveal explanations question-by-question as you learn'}
              </p>
            </div>
          </div>
        </motion.article>

        {/* 5. Topic Coverage Heatmap Card */}
        <motion.article
          {...fadeIn}
          className="bc md:col-span-2 bg-white justify-between gap-6"
        >
          <div className="space-y-3">
            <h3 className="h3-spec text-[#1C1917]">See what is left to do</h3>
            <p className="text-sm leading-relaxed text-stone-600">
              Your dashboard tracks solved questions across all 149 official topics so blind spots stand out immediately.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-10 gap-1.5" aria-label="Topic coverage sample matrix">
              {TOPIC_TILES.map((tile) => (
                <div
                  key={tile.id}
                  title={`${tile.label}: ${tile.on ? 'Mastered' : 'Remaining'}`}
                  className={cn(
                    'h-4 rounded-[4px] border transition-transform duration-200 hover:scale-110',
                    tile.on
                      ? 'on bg-[#EA580C] border-[#EA580C]'
                      : 'bg-[#F3ECE1] border-[#E7E0D6]'
                  )}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-stone-500 pt-1">
              <span>27 / 40 sample topics cleared</span>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 font-bold text-[#EA580C] hover:underline"
              >
                Dashboard <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.article>
      </div>
    </section>
  );
}
