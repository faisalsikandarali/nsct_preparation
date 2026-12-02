'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  Megaphone,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  fetchActiveAds,
  fetchQuestionSegment,
  fetchSyllabus,
  submitAttempt,
} from '@/lib/api-client';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { useAuth } from '@/components/providers/AuthProvider';
import { AdsterraIframeBanner } from '@/components/ads/AdsterraUnit';
import { AdItem, MCQItem, SubjectArea } from '@/types/nsct';
import { cn } from '@/lib/cn';

type AnswerLabel = 'A' | 'B' | 'C' | 'D';
type Stage = 'info' | 'ad' | 'test' | 'result-ad' | 'result';
type ReviewFilter = 'all' | 'wrong' | 'correct' | 'unanswered';

const MOCK_DURATION_SECONDS = 120 * 60; // 120 minutes official HEC NSCT timer
const AD_SKIP_SECONDS = 5;
const RESULT_AD_SECONDS = 2;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function MockTestPage() {
  const { user } = useAuth();

  const [stage, setStage] = useState<Stage>('info');
  const [categories, setCategories] = useState<SubjectArea[]>(SUBJECT_AREAS);

  // Ad interstitial state
  const [ad, setAd] = useState<AdItem | null>(null);
  const [adSecondsLeft, setAdSecondsLeft] = useState<number>(AD_SKIP_SECONDS);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Active test state
  const [questions, setQuestions] = useState<MCQItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerLabel>>({});
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);

  // Result state
  const [resultAdSecondsLeft, setResultAdSecondsLeft] = useState<number>(RESULT_AD_SECONDS);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [rankInfo, setRankInfo] = useState<{ rank: number | null; totalCompetitors: number } | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    fetchSyllabus()
      .then((res) => {
        if (res.areas.length > 0) setCategories(res.areas);
      })
      .catch(() => {});
  }, []);

  // 5-second ad countdown
  useEffect(() => {
    if (stage !== 'ad' || adSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setAdSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, adSecondsLeft]);

  // 2-second post-test result ad countdown
  useEffect(() => {
    if (stage !== 'result-ad') return;
    if (resultAdSecondsLeft <= 0) {
      setStage('result');
      return;
    }
    const timer = window.setTimeout(() => {
      setResultAdSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [stage, resultAdSecondsLeft]);

  // Official 120-minute test timer + per-question timer
  useEffect(() => {
    if (stage !== 'test' || questions.length === 0) return;
    const timer = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
      setQuestionSeconds((q) => q + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, questions.length]);

  useEffect(() => {
    setQuestionSeconds(0);
  }, [currentIdx]);

  const remainingSeconds = Math.max(0, MOCK_DURATION_SECONDS - secondsElapsed);

  useEffect(() => {
    if (
      stage === 'test' &&
      remainingSeconds === 0 &&
      questions.length > 0 &&
      !autoSubmittedRef.current
    ) {
      autoSubmittedRef.current = true;
      void finishTest();
    }
  }, [stage, remainingSeconds, questions.length]);

  const startAdAndFetchQuestions = async () => {
    setLoadError(null);
    setAdSecondsLeft(AD_SKIP_SECONDS);
    setLoadingQuestions(true);
    setQuestions([]);
    setAnswers({});
    setCurrentIdx(0);
    setSecondsElapsed(0);
    setQuestionSeconds(0);
    setSavedBanner(null);
    setRankInfo(null);
    setReviewFilter('all');
    autoSubmittedRef.current = false;
    setStage('ad');

    // Fetch ad in parallel
    fetchActiveAds('popup-interstitial')
      .then(async (popupAds) => {
        if (popupAds.length > 0) {
          setAd(popupAds[Math.floor(Math.random() * popupAds.length)]);
          return;
        }
        const allAds = await fetchActiveAds();
        if (allAds.length > 0) {
          setAd(allAds[Math.floor(Math.random() * allAds.length)]);
        } else {
          setAd(null);
        }
      })
      .catch(() => setAd(null));

    // Fetch 100 weighted random MCQs across all 10 categories
    try {
      const res = await fetchQuestionSegment({
        mode: 'mock',
        area: 'all',
        difficulty: 'All',
        limit: 100,
        includeSeen: true,
      });
      if (!res.questions || res.questions.length === 0) {
        setLoadError('No MCQs are currently available. Please try again shortly.');
      } else {
        setQuestions(res.questions);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load mock test questions.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const enterTestFromAd = () => {
    if (adSecondsLeft > 0 || loadingQuestions || questions.length === 0) return;
    setSecondsElapsed(0);
    setQuestionSeconds(0);
    setStage('test');
  };

  const handleChoose = (label: AnswerLabel) => {
    const q = questions[currentIdx];
    if (!q || stage !== 'test') return;
    setAnswers((prev) => ({ ...prev, [q.id]: label }));
  };

  const finishTest = async () => {
    setConfirmFinishOpen(false);
    setResultAdSecondsLeft(RESULT_AD_SECONDS);
    setStage('result-ad');

    if (user) {
      try {
        const res = await submitAttempt({
          mode: 'mock',
          areaId: 'all',
          answers,
          durationSeconds: Math.max(1, secondsElapsed),
        });
        setRankInfo({ rank: res.rank, totalCompetitors: res.totalCompetitors });
        setSavedBanner(
          res.rank
            ? `Saved to Dashboard · Ranked #${res.rank} of ${res.totalCompetitors}`
            : 'Mock result saved to your Dashboard'
        );
      } catch {
        setSavedBanner('Mock graded · Log in again to sync to Dashboard & Rankings');
      }
    } else {
      setSavedBanner('Mock graded · Sign in to save results & appear on Top 10 Rankings');
    }
  };

  const requestFinish = () => {
    const unanswered = questions.filter((q) => !answers[q.id]).length;
    if (unanswered > 0) {
      setConfirmFinishOpen(true);
      return;
    }
    void finishTest();
  };

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);

  const scoreSummary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const byArea: Record<
      string,
      { areaName: string; total: number; correct: number; wrong: number; unanswered: number }
    > = {};

    for (const q of questions) {
      if (!byArea[q.areaId]) {
        byArea[q.areaId] = {
          areaName: q.areaName,
          total: 0,
          correct: 0,
          wrong: 0,
          unanswered: 0,
        };
      }
      byArea[q.areaId].total += 1;

      const userAns = answers[q.id];
      if (!userAns) {
        unanswered += 1;
        byArea[q.areaId].unanswered += 1;
      } else if (userAns === q.correctLabel) {
        correct += 1;
        byArea[q.areaId].correct += 1;
      } else {
        wrong += 1;
        byArea[q.areaId].wrong += 1;
      }
    }

    const total = questions.length;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
    const avgSpeed = total > 0 ? (secondsElapsed / total).toFixed(1) : '0.0';

    return { correct, wrong, unanswered, total, accuracy, avgSpeed, byArea: Object.values(byArea) };
  }, [questions, answers, secondsElapsed]);

  const filteredReview = useMemo(() => {
    return questions.filter((q) => {
      const userAns = answers[q.id];
      if (reviewFilter === 'correct') return userAns === q.correctLabel;
      if (reviewFilter === 'wrong') return Boolean(userAns) && userAns !== q.correctLabel;
      if (reviewFilter === 'unanswered') return !userAns;
      return true;
    });
  }, [questions, answers, reviewFilter]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-12 space-y-6 sm:space-y-8">
      {/* STAGE 1: INFO / BRIEFING SCREEN */}
      {stage === 'info' && (
        <div className="space-y-6 sm:space-y-8">
          <div className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-10 text-[#FAF6F0] shadow-elevated space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                Official HEC NSCT Format
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-teal-300">
                100 Randomized MCQs · 120 Minutes
              </span>
            </div>

            <div className="space-y-3 max-w-3xl">
              <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] text-[#FAF6F0]">
                HEC NSCT 100-MCQ Timed Mock Test
              </h1>
              <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                Attempt a full-length, real-exam simulation with{' '}
                <strong className="text-white">100 randomly shuffled MCQs</strong> drawn across all
                10 official HEC NSCT categories according to their exact paper weightage.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-2">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="font-mono text-2xl sm:text-3xl font-bold text-orange-300">100</p>
                <p className="text-xs text-stone-300 mt-1">Weighted Random MCQs</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="font-mono text-2xl sm:text-3xl font-bold text-teal-300">120m</p>
                <p className="text-xs text-stone-300 mt-1">Official Exam Timer</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="font-mono text-2xl sm:text-3xl font-bold text-white">10</p>
                <p className="text-xs text-stone-300 mt-1">Core CS/IT Categories</p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-300">0</p>
                <p className="text-xs text-stone-300 mt-1">Negative Marking</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={startAdAndFetchQuestions}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Start 100-MCQ Mock Test</span>
              </button>
              {!user && (
                <p className="text-xs text-stone-300">
                  Tip:{' '}
                  <Link href="/login" className="underline text-orange-300 font-semibold">
                    Sign in
                  </Link>{' '}
                  to save your mock score to your Dashboard &amp; Top 10 Rankings.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Subject Weightage Distribution */}
            <div className="lg:col-span-7 rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-7 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-xl font-bold text-[#1C1917]">
                  10-Category Random Question Distribution
                </h2>
                <span className="rounded-full bg-[#FFEDD5] px-3 py-1 font-mono text-xs font-bold text-[#9A3412]">
                  100% Weightage
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600">
                Every time you start this mock test, questions are freshly shuffled inside each
                category and sampled proportionally:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#F3ECE1] bg-[#FAF6F0]/70 px-3.5 py-2.5"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#1C1917] truncate">
                      {cat.shortName}
                    </span>
                    <span className="shrink-0 rounded-full bg-white border border-[#E7E0D6] px-2.5 py-0.5 font-mono text-xs font-bold text-[#EA580C]">
                      {cat.weight}% (~{cat.weight} MCQs)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Exam Rules */}
            <div className="lg:col-span-5 rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-7 shadow-sm space-y-4">
              <h2 className="font-heading text-xl font-bold text-[#1C1917]">
                Mock Exam Instructions
              </h2>
              <ul className="space-y-3 text-xs sm:text-sm text-stone-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
                  <span>
                    <strong className="text-[#1C1917]">One Question at a Time:</strong> Read each
                    MCQ, pick A/B/C/D, and use <strong>Previous / Next</strong> or the Question Map
                    to jump to any question.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5" />
                  <span>
                    <strong className="text-[#1C1917]">120-Minute Countdown:</strong> The timer runs
                    continuously and auto-submits when it reaches 00:00.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#0D9488] mt-0.5" />
                  <span>
                    <strong className="text-[#1C1917]">Real Exam Mode:</strong> Correct answers and
                    explanations are revealed after you submit all 100 MCQs.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Award className="h-4 w-4 shrink-0 text-[#EA580C] mt-0.5" />
                  <span>
                    <strong className="text-[#1C1917]">Complete Result Report:</strong> View total
                    score, accuracy, speed per question, and subject-wise breakdown at the end.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: 5-SECOND AD INTERSTITIAL */}
      {stage === 'ad' && (
        <div className="mx-auto max-w-2xl py-6 sm:py-12">
          <div className="rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-10 shadow-elevated space-y-6">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                <Megaphone className="h-3.5 w-3.5" />
                {ad?.badge || 'Sponsored'}
              </span>
              <span className="rounded-full bg-[#1C1917] px-3.5 py-1 font-mono text-xs font-bold text-[#FAF6F0] tabular-nums">
                {adSecondsLeft > 0 ? `Skip in ${adSecondsLeft}s` : 'Ready to Start'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex flex-col items-center justify-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Advertisement
              </p>
              <AdsterraIframeBanner
                adKey="6db96b6855a89c3fa36181d4fed9c681"
                width={300}
                height={250}
                scriptSrc="https://bauval.org/22/6db96b6855a89c3fa36181d4fed9c681"
                title="Mock Test Interstitial Ad"
              />
            </div>

            {ad ? (
              <div className="rounded-2xl bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 sm:p-8 text-[#FAF6F0] space-y-4">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold leading-tight">
                  {ad.title}
                </h2>
                <p className="text-sm sm:text-base text-stone-300 leading-relaxed">
                  {ad.description}
                </p>
                {ad.targetUrl && (
                  <a
                    href={ad.targetUrl}
                    target={ad.targetUrl.startsWith('http') ? '_blank' : undefined}
                    rel={ad.targetUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
                  >
                    <span>{ad.ctaText || 'Learn More'}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            ) : (
              <div className="rounded-2xl bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-8 text-[#FAF6F0] space-y-3">
                <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
                  nsctpreparation.com
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold leading-tight">
                  Preparing your 100-MCQ Weighted Mock Test
                </h2>
                <p className="text-sm text-stone-300 leading-relaxed">
                  Shuffling MCQs across all 10 official HEC NSCT subjects. Stay focused and aim for
                  85%+ accuracy!
                </p>
              </div>
            )}

            {loadError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs sm:text-sm font-semibold text-[#DC2626] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{loadError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#F3ECE1]">
              <button
                type="button"
                onClick={() => setStage('info')}
                className="rounded-full border border-[#E7E0D6] px-5 py-2.5 text-xs sm:text-sm font-semibold text-stone-600 hover:border-[#1C1917] hover:text-[#1C1917]"
              >
                ← Back to Info
              </button>

              <button
                type="button"
                disabled={adSecondsLeft > 0 || loadingQuestions || questions.length === 0}
                onClick={enterTestFromAd}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>
                  {adSecondsLeft > 0
                    ? `Skip Ad (${adSecondsLeft}s)`
                    : loadingQuestions
                    ? 'Loading 100 MCQs...'
                    : `Skip Ad & Start Test (${questions.length} MCQs)`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 3: ACTIVE 100-MCQ TIMED MOCK TEST */}
      {stage === 'test' && currentQ && (
        <div className="space-y-4 lg:space-y-0 lg:grid lg:gap-6 lg:grid-cols-12">
          {/* Sticky Mobile Test HUD */}
          <div className="lg:hidden sticky top-2 z-30 rounded-2xl border border-[#E7E0D6] bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-md space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
                  remainingSeconds < 600
                    ? 'bg-red-50 border-[#DC2626] text-[#DC2626]'
                    : 'bg-[#FFEDD5] border-[#EA580C] text-[#9A3412]'
                )}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {formatClock(remainingSeconds)}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-1 font-mono text-xs font-bold text-[#115E59] tabular-nums">
                <Zap className="h-3 w-3 shrink-0 text-[#0D9488]" />
                Q: {formatClock(questionSeconds)}
              </span>

              <span className="font-mono text-xs font-bold text-[#1C1917] tabular-nums">
                Q {currentIdx + 1}/{questions.length}
                <span className="text-stone-400 ml-1">({answeredCount})</span>
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F3ECE1] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all duration-300"
                style={{
                  width: `${Math.round(((currentIdx + 1) / Math.max(1, questions.length)) * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="lg:col-span-8 rounded-[20px] border border-[#E7E0D6] bg-white p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-[#F3ECE1]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
                  {currentQ.areaName}
                </span>
                <span className="rounded-full border border-[#E7E0D6] px-3 py-1 text-xs font-semibold text-stone-600">
                  {currentQ.difficulty}
                </span>
              </div>

              <div className="hidden lg:flex items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold tabular-nums',
                    remainingSeconds < 600
                      ? 'bg-red-50 border-[#DC2626] text-[#DC2626]'
                      : 'bg-[#FFEDD5] border-[#EA580C] text-[#9A3412]'
                  )}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {formatClock(remainingSeconds)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-1 font-mono text-xs font-bold text-[#115E59] tabular-nums">
                  <Zap className="h-3.5 w-3.5 text-[#0D9488]" />
                  Q: {formatClock(questionSeconds)}
                </span>
                <span className="font-mono text-xs font-bold text-stone-500 tabular-nums">
                  {currentIdx + 1} / {questions.length}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-stone-400">{currentQ.topic}</p>
              <h2 className="font-heading text-lg sm:text-2xl font-bold leading-snug text-[#1C1917] break-words">
                {currentQ.question}
              </h2>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              {currentQ.options.map((opt) => {
                const chosen = answers[currentQ.id] === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleChoose(opt.label)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 sm:gap-3 rounded-[12px] border px-3.5 py-3 sm:px-4 sm:py-3.5 text-left text-sm sm:text-base transition-all',
                      chosen
                        ? 'bg-[#EA580C] border-[#EA580C] text-white font-semibold'
                        : 'bg-[#FAF6F0]/75 border-[#E7E0D6] text-[#1C1917] hover:border-[#EA580C] hover:bg-[#FFEDD5]/55'
                    )}
                  >
                    <span className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold',
                          chosen
                            ? 'border-white/30 bg-white/20 text-white'
                            : 'border-[#E7E0D6] bg-white text-[#1C1917]'
                        )}
                      >
                        {opt.label}
                      </span>
                      <span className="min-w-0 break-words leading-snug">{opt.text}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#F3ECE1] flex items-center justify-between gap-2.5 sm:gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="flex-1 sm:flex-none rounded-full border border-[#E7E0D6] px-4 sm:px-5 py-2.5 sm:py-2 text-sm font-semibold text-[#1C1917] disabled:opacity-40 text-center"
              >
                ← Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 sm:px-5 py-2.5 sm:py-2 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
                >
                  <span>Next</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={requestFinish}
                  className="flex-1 sm:flex-none rounded-full bg-[#0D9488] px-5 sm:px-6 py-2.5 sm:py-2 text-sm font-bold text-white hover:bg-teal-700 transition-colors text-center"
                >
                  Submit &amp; Finish
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Map */}
          <aside className="lg:col-span-4 rounded-[20px] border border-[#E7E0D6] bg-white p-4 sm:p-6 shadow-sm space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[#1C1917]">
                Mock Map ({questions.length} MCQs)
              </h3>
              <span className="font-mono text-xs font-semibold text-stone-500">
                {answeredCount}/{questions.length}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-5 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
              {questions.map((q, idx) => {
                const answered = Boolean(answers[q.id]);
                const isActive = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-9 rounded-lg border font-mono text-xs font-bold transition-colors',
                      isActive
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : answered
                        ? 'bg-[#CCFBF1] text-[#115E59] border-teal-300'
                        : 'bg-[#FAF6F0] text-stone-600 border-[#E7E0D6] hover:border-[#EA580C]'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={requestFinish}
              className="w-full rounded-full bg-[#1C1917] py-3 text-sm font-bold text-white hover:bg-[#EA580C] transition-colors"
            >
              Finish &amp; Grade Mock
            </button>
          </aside>
        </div>
      )}

      {/* STAGE 3.5: 2-SECOND RESULT AD INTERSTITIAL */}
      {stage === 'result-ad' && (
        <div className="mx-auto max-w-xl py-8 sm:py-14">
          <div className="rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-elevated space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                <Megaphone className="h-3.5 w-3.5" />
                Grading Your Mock Test
              </span>
              <span className="rounded-full bg-[#1C1917] px-3.5 py-1 font-mono text-xs font-bold text-[#FAF6F0] tabular-nums">
                {resultAdSecondsLeft > 0 ? `Result in ${resultAdSecondsLeft}s` : 'Opening Result...'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 flex flex-col items-center justify-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Sponsored
              </p>
              <AdsterraIframeBanner
                adKey="6db96b6855a89c3fa36181d4fed9c681"
                width={300}
                height={250}
                scriptSrc="https://bauval.org/22/6db96b6855a89c3fa36181d4fed9c681"
                title="Mock Test Result Interstitial Ad"
              />
            </div>

            <button
              type="button"
              disabled={resultAdSecondsLeft > 0}
              onClick={() => setStage('result')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0D9488] py-3 text-sm font-bold text-white hover:bg-teal-700 transition-colors disabled:opacity-50"
            >
              <span>
                {resultAdSecondsLeft > 0
                  ? `Calculating Score (${resultAdSecondsLeft}s)...`
                  : 'View Result Now'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: COMPLETE RESULT & SUBJECT BREAKDOWN */}
      {stage === 'result' && (
        <div className="space-y-6">
          <div className="rounded-[24px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 sm:p-10 text-[#FAF6F0] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full bg-[#0D9488] px-3 py-1 text-xs font-bold text-white">
                  {savedBanner || 'Mock Test Complete'}
                </span>
                {rankInfo?.rank && (
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-orange-200">
                    Rank #{rankInfo.rank} / {rankInfo.totalCompetitors}
                  </span>
                )}
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-[#FAF6F0]">
                {scoreSummary.correct} / {scoreSummary.total} Correct ({scoreSummary.accuracy}%)
              </h2>
              <p className="text-xs sm:text-sm text-stone-300">
                Wrong: {scoreSummary.wrong} · Unanswered: {scoreSummary.unanswered} · Speed:{' '}
                {scoreSummary.avgSpeed}s/Q · Total Time: {formatClock(secondsElapsed)}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startAdAndFetchQuestions}
                className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>New Random Mock</span>
              </button>
              <Link
                href="/rankings"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <span>View Top 10 Rankings</span>
              </Link>
            </div>
          </div>

          {/* Subject-Wise Breakdown */}
          <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-7 shadow-sm space-y-4">
            <h3 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
              <Layers className="h-5 w-5 text-[#EA580C]" />
              <span>Category-Wise Score Breakdown</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {scoreSummary.byArea.map((row) => {
                const pct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                return (
                  <div
                    key={row.areaName}
                    className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#1C1917] truncate">{row.areaName}</p>
                      <span className="font-mono text-xs font-bold text-[#0D9488]">
                        {row.correct}/{row.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E7E0D6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Filter + Explanations */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-heading text-xl font-bold text-[#1C1917]">
                Answer Review ({filteredReview.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {(['all', 'wrong', 'correct', 'unanswered'] as ReviewFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReviewFilter(f)}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-xs font-bold capitalize transition-colors',
                      reviewFilter === f
                        ? 'bg-[#1C1917] text-white border-[#1C1917]'
                        : 'bg-white text-stone-600 border-[#E7E0D6] hover:border-[#EA580C]'
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredReview.map((q, idx) => {
              const userAns = answers[q.id];
              const isOk = userAns === q.correctLabel;
              return (
                <div
                  key={q.id}
                  className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-stone-400">
                      Q{idx + 1} · {q.areaName} · {q.topic}
                    </span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold',
                        isOk
                          ? 'bg-[#CCFBF1] text-[#115E59]'
                          : 'bg-red-50 text-[#DC2626]'
                      )}
                    >
                      {isOk ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      {isOk ? 'Correct' : userAns ? `Your choice: ${userAns}` : 'Unanswered'}
                    </span>
                  </div>
                  <p className="font-heading text-base sm:text-lg font-bold text-[#1C1917] break-words">
                    {q.question}
                  </p>
                  <p className="text-xs sm:text-sm text-stone-700 bg-[#FAF6F0] rounded-xl p-3.5 border border-[#E7E0D6] break-words">
                    <strong className="text-[#1C1917]">Answer {q.correctLabel}:</strong>{' '}
                    {q.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Unanswered Confirmation Modal */}
      {confirmFinishOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[22px] border border-[#E7E0D6] bg-white p-6 space-y-4 shadow-elevated">
            <h3 className="font-heading text-xl font-bold text-[#1C1917]">
              Submit 100-MCQ Mock Test?
            </h3>
            <p className="text-sm text-stone-600">
              You still have <strong>{unansweredCount}</strong> unanswered MCQs out of{' '}
              {questions.length}. Are you sure you want to finish and view your result?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="rounded-full border border-[#E7E0D6] px-4 py-2 text-xs font-bold text-stone-700"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => void finishTest()}
                className="rounded-full bg-[#0D9488] px-5 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                Submit &amp; See Result
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
