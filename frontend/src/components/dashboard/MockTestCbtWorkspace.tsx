'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Eraser,
  GraduationCap,
  Layers,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import {
  ApiError,
  fetchActiveMockExamSession,
  fetchMockAttemptDetail,
  fetchMockExamAvailability,
  saveMockAttemptProgress,
  startGuestMockSession,
  startMockExamSession,
  submitMockExamAttempt,
} from '@/lib/api-client';
import { BS_PROGRAMMES_2027, COMPUTING_CORE_2027 } from '@/lib/nsct-2027-data';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  Difficulty,
  MockAttemptResult,
  MockExamActiveAttempt,
  MockExamAvailability,
} from '@/types/nsct';
import { cn } from '@/lib/cn';

type AnswerLabel = 'A' | 'B' | 'C' | 'D';
type Stage = 'setup' | 'test' | 'result';
type ReviewFilter = 'all' | 'wrong' | 'correct' | 'unanswered';

const PRACTICE_CONFIGS = [
  { count: 60, minutes: 120, label: '60 MCQs · 120 min', tag: 'Recommended (50–70 Range)' },
  { count: 50, minutes: 90, label: '50 MCQs · 90 min', tag: 'Practice Configuration' },
  { count: 40, minutes: 60, label: '40 MCQs · 60 min', tag: 'Practice Configuration' },
  { count: 20, minutes: 30, label: '20 MCQs · 30 min', tag: 'Quick Practice' },
];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getBackupKey(attemptId: string): string {
  return `nsctprep_cbt_backup_${attemptId}`;
}

export function MockTestCbtWorkspace({
  embedded = false,
  onExit,
}: {
  embedded?: boolean;
  onExit?: () => void;
}) {
  const searchParams = useSearchParams();
  const attemptIdParam = searchParams.get('attemptId');
  const { user, loading: authLoading } = useAuth();

  const [stage, setStage] = useState<Stage>('setup');
  const [selectedCode, setSelectedCode] = useState<string>('CS');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [selectedConfigIdx, setSelectedConfigIdx] = useState<number>(0);
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All');

  const [availability, setAvailability] = useState<MockExamAvailability | null>(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [activeResume, setActiveResume] = useState<MockExamActiveAttempt | null>(null);
  const [starting, setStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active CBT test state
  const [activeAttempt, setActiveAttempt] = useState<MockExamActiveAttempt | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerLabel>>({});
  const [markedForReview, setMarkedForReview] = useState<string[]>([]);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const [saveIndicator, setSaveIndicator] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [resultAttempt, setResultAttempt] = useState<MockAttemptResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const autoSubmittedRef = useRef(false);
  const selectedConfig = PRACTICE_CONFIGS[selectedConfigIdx] ?? PRACTICE_CONFIGS[0];
  const selectedProgramme = useMemo(
    () => BS_PROGRAMMES_2027.find((p) => p.code === selectedCode) ?? BS_PROGRAMMES_2027[0],
    [selectedCode]
  );

  // Load availability when setup options change
  useEffect(() => {
    if (stage !== 'setup') return;
    let active = true;
    setLoadingAvailability(true);
    fetchMockExamAvailability({
      programme: selectedCode,
      count: selectedConfig.count,
      difficulty,
      courseId: selectedCourseId,
    })
      .then((res) => {
        if (active) setAvailability(res);
      })
      .catch(() => {
        if (active) setAvailability(null);
      })
      .finally(() => {
        if (active) setLoadingAvailability(false);
      });
    return () => {
      active = false;
    };
  }, [stage, selectedCode, selectedConfig.count, difficulty, selectedCourseId]);

  // Check for active resumable attempt or ?attemptId=... detail
  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    if (attemptIdParam) {
      fetchMockAttemptDetail(attemptIdParam)
        .then((res) => {
          if (!active) return;
          const att = res.attempt;
          if (att.status === 'in_progress' && 'questions' in att) {
            enterActiveAttempt(att);
          } else {
            setResultAttempt(att as MockAttemptResult);
            setStage('result');
          }
        })
        .catch((err) => {
          if (active) {
            setErrorMsg(err instanceof Error ? err.message : 'Unable to load mock attempt.');
          }
        });
      return () => {
        active = false;
      };
    }

    fetchActiveMockExamSession()
      .then((res) => {
        if (!active) return;
        if (res.activeAttempt) {
          setActiveResume(res.activeAttempt);
        } else {
          setActiveResume(null);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [authLoading, user, attemptIdParam]);

  const enterActiveAttempt = (att: MockExamActiveAttempt) => {
    let restoredAnswers = att.answers ?? {};
    let restoredReview = att.markedForReview ?? [];
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(getBackupKey(att.id));
        if (raw) {
          const parsed = JSON.parse(raw) as {
            answers?: Record<string, AnswerLabel>;
            markedForReview?: string[];
          };
          if (parsed.answers && Object.keys(parsed.answers).length >= Object.keys(restoredAnswers).length) {
            restoredAnswers = parsed.answers;
          }
          if (Array.isArray(parsed.markedForReview) && parsed.markedForReview.length > restoredReview.length) {
            restoredReview = parsed.markedForReview;
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    const expiresMs = Date.parse(att.expiresAt);
    const left = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
    autoSubmittedRef.current = false;
    setActiveAttempt(att);
    setAnswers(restoredAnswers);
    setMarkedForReview(restoredReview);
    setCurrentIdx(0);
    setSecondsRemaining(left);
    setStage('test');
    setErrorMsg(null);
  };

  // Prevent private exam pages from being indexed
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (stage === 'test' || stage === 'result') {
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'robots';
        document.head.appendChild(meta);
      }
      meta.content = 'noindex, nofollow';
    } else if (meta) {
      meta.content = 'index, follow';
    }
  }, [stage]);

  // Countdown timer synced to expiresAt
  useEffect(() => {
    if (stage !== 'test' || !activeAttempt) return;
    const tick = () => {
      const left = Math.max(0, Math.floor((Date.parse(activeAttempt.expiresAt) - Date.now()) / 1000));
      setSecondsRemaining(left);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [stage, activeAttempt]);

  const handleSubmitExam = useCallback(
    async (timedOut = false) => {
      if (!activeAttempt || submitting) return;
      setSubmitting(true);
      setConfirmSubmitOpen(false);
      try {
        if (activeAttempt.id.startsWith('guest-')) {
          const questions = activeAttempt.questions;
          const totalQuestions = questions.length;
          let correctCount = 0;
          let attemptedCount = 0;
          const questionResults = questions.map((q) => {
            const selectedLabel = answers[q.id] ?? null;
            if (selectedLabel) attemptedCount += 1;
            const guestQ = q as unknown as {
              correctLabel: AnswerLabel;
              explanation: string;
              section?: 'section1' | 'section2';
            };
            const isCorrect = selectedLabel === guestQ.correctLabel;
            if (isCorrect) correctCount += 1;
            return {
              id: q.id,
              question: q.question,
              options: q.options,
              selectedLabel,
              correctLabel: guestQ.correctLabel,
              isCorrect,
              explanation: guestQ.explanation,
              section: guestQ.section ?? ('section1' as const),
              courseId: q.courseId || q.areaId,
              courseName: q.courseName,
              topic: q.topic,
              topicName: q.topic,
              difficulty: q.difficulty,
            };
          });
          const incorrectCount = attemptedCount - correctCount;
          const unansweredCount = totalQuestions - attemptedCount;
          const percentage =
            totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
          const timeTakenSeconds = Math.max(
            1,
            Math.round((Date.now() - Date.parse(activeAttempt.startedAt)) / 1000)
          );
          const guestResult = {
            id: activeAttempt.id,
            programmeCode: activeAttempt.programmeCode,
            programmeName: activeAttempt.programmeName,
            questionCountRequested: totalQuestions,
            totalQuestions,
            durationSeconds: activeAttempt.durationSeconds,
            startedAt: activeAttempt.startedAt,
            expiresAt: activeAttempt.expiresAt,
            submittedAt: new Date().toISOString(),
            timeTakenSeconds,
            status: timedOut ? 'expired' : 'submitted',
            difficultyFilter: difficulty,
            answers,
            markedForReview,
            score: correctCount,
            percentage,
            analysis: {
              disclaimer:
                'Guest Practice CBT Result — Sign in anytime to save your scores and track readiness in your Dashboard.',
              totalQuestions,
              attemptedCount,
              correctCount,
              incorrectCount,
              unansweredCount,
              timeTakenSeconds,
              sectionBreakdown: {
                computingCore: {
                  total: totalQuestions,
                  correct: correctCount,
                  incorrect: incorrectCount,
                  percentage,
                },
                domainCore: {
                  total: 0,
                  correct: 0,
                  incorrect: 0,
                  percentage: 0,
                },
              },
              courseBreakdown: [],
              topicBreakdown: [],
              weakCourses: [],
              questionResults,
            },
          } as unknown as MockAttemptResult;
          setResultAttempt(guestResult);
          setActiveAttempt(null);
          setActiveResume(null);
          setReviewFilter('all');
          setStage('result');
          return;
        }

        const res = await submitMockExamAttempt(activeAttempt.id, {
          answers,
          markedForReview,
          timedOut,
        });
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem(getBackupKey(activeAttempt.id));
          } catch {
            // ignore
          }
        }
        setResultAttempt(res.attempt);
        setActiveAttempt(null);
        setActiveResume(null);
        setReviewFilter('all');
        setStage('result');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to submit mock test.');
      } finally {
        setSubmitting(false);
      }
    },
    [activeAttempt, answers, difficulty, markedForReview, submitting]
  );

  // Auto-submit on timer expiry
  useEffect(() => {
    if (stage !== 'test' || !activeAttempt) return;
    if (secondsRemaining <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      handleSubmitExam(true);
    }
  }, [stage, activeAttempt, secondsRemaining, handleSubmitExam]);

  // Debounced auto-save to backend + localStorage backup
  useEffect(() => {
    if (stage !== 'test' || !activeAttempt) return;

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          getBackupKey(activeAttempt.id),
          JSON.stringify({ answers, markedForReview })
        );
      } catch {
        // ignore
      }
    }

    if (activeAttempt.id.startsWith('guest-')) {
      setSaveIndicator('saved');
      return;
    }

    setSaveIndicator('saving');
    const timer = window.setTimeout(() => {
      saveMockAttemptProgress(activeAttempt.id, { answers, markedForReview })
        .then(() => setSaveIndicator('saved'))
        .catch(() => setSaveIndicator('offline'));
    }, 450);

    return () => window.clearTimeout(timer);
  }, [stage, activeAttempt, answers, markedForReview]);

  const handleStartGuestPractice = async () => {
    setStarting(true);
    setErrorMsg(null);
    try {
      const res = await startGuestMockSession({
        programmeCode: selectedCode,
        questionCount: selectedConfig.count,
        durationMinutes: selectedConfig.minutes,
        difficulty,
        courseId: selectedCourseId,
      });
      enterActiveAttempt(res.attempt);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start practice CBT.');
    } finally {
      setStarting(false);
    }
  };

  const handleStartExam = async (allowPartial = false) => {
    if (!user) return;
    setStarting(true);
    setErrorMsg(null);
    try {
      const res = await startMockExamSession({
        programmeCode: selectedCode,
        questionCount: selectedConfig.count,
        durationMinutes: selectedConfig.minutes,
        difficulty,
        courseId: selectedCourseId,
        allowPartial,
      });
      enterActiveAttempt(res.attempt);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorMsg(
          'Mapped question bank is smaller than the requested size. Use "Start with Available MCQs" below to proceed honestly with available questions.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to start mock exam.');
      }
    } finally {
      setStarting(false);
    }
  };

  // ========================
  // STAGE 1: SETUP & PROGRAMME SELECTION
  // ========================
  if (stage === 'setup') {
    return (
      <div
        className={
          embedded
            ? 'space-y-6'
            : 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-7 sm:py-10 min-h-[calc(100vh-5rem)] flex flex-col justify-center space-y-6'
        }
      >
        {embedded ? (
          <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-0.5 text-[11px] font-bold text-[#9A3412]">
                  <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
                  NSCT 2027 Part A CBT Simulator
                </span>
                <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
                  75% Computing Core · 25% Domain Core · 2 Hours · No Negative Marking
                </span>
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1C1917]">
                Computer-Based Mock Exam (Part A)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Pick your BS programme on the left and configure your practice session on the right — 75% Computing Core + 25% Domain Core.
              </p>
            </div>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back to Mock Overview</span>
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-[22px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] px-6 py-5 sm:px-8 sm:py-6 text-[#FAF6F0] shadow-elevated flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                  NSCT 2027 Part A CBT Simulator
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-teal-300">
                  75% Computing Core · 25% Domain Core · 2 Hours · No Negative Marking
                </span>
              </div>
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
                Computer-Based Mock Exam (Part A)
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-stone-300 max-w-md leading-relaxed">
              Pick your BS programme on the left and configure your practice session on the right — 75% Computing Core + 25% Domain Core.
            </p>
          </section>
        )}

        {activeResume && (
          <section className="rounded-[18px] border-2 border-[#EA580C] bg-[#FFEDD5]/60 px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#9A3412]">
                Active Exam In Progress
              </p>
              <h2 className="font-heading text-base font-bold text-[#1C1917]">
                BS {activeResume.programmeName} ({activeResume.programmeCode}) — {activeResume.totalQuestions} MCQs
              </h2>
              <p className="text-xs text-stone-700">
                {Object.keys(activeResume.answers).length} answered · Started{' '}
                {new Date(activeResume.startedAt).toLocaleTimeString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterActiveAttempt(activeResume)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
            >
              <Play className="h-4 w-4" />
              <span>Resume Exam</span>
            </button>
          </section>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        {/* Left + Right Single-Screen Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Step 1 — Big BS Programme Dropdown + Selected Programme Card */}
          <section className="lg:col-span-7 rounded-[22px] border border-[#E7E0D6] bg-white p-6 sm:p-7 space-y-6 shadow-sm flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1C1917]">
                  1. Select Your BS Programme (Section II — 25%)
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 mt-1">
                  Section II questions are strictly isolated to your selected programme&apos;s 3 HEC Domain Core courses.
                </p>
              </div>
              <span className="rounded-full bg-[#FFEDD5] px-3.5 py-1 font-mono text-xs font-bold text-[#9A3412]">
                10 Programmes
              </span>
            </div>

            {/* Large Programme Selector Dropdown */}
            <div className="space-y-2.5">
              <label
                htmlFor="mock-programme-select"
                className="block text-xs font-bold uppercase tracking-wider text-stone-500"
              >
                Choose Your Degree Programme
              </label>
              <div className="relative">
                <GraduationCap className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#EA580C]" />
                <select
                  id="mock-programme-select"
                  value={selectedCode}
                  onChange={(e) => {
                    setSelectedCode(e.target.value);
                    setSelectedCourseId('all');
                  }}
                  className="w-full appearance-none rounded-2xl border-2 border-[#E7E0D6] bg-[#FAF6F0] pl-12 pr-10 py-4 font-heading text-base sm:text-lg font-bold text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none transition-colors cursor-pointer"
                >
                  {BS_PROGRAMMES_2027.map((prog) => (
                    <option key={prog.code} value={prog.code}>
                      BS {prog.name} ({prog.code}) — 3 Domain Core Courses
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-500">
                  ▼
                </span>
              </div>
            </div>

            {/* Quick-Select Programme Pills */}
            <div className="flex flex-wrap gap-2">
              {BS_PROGRAMMES_2027.map((prog) => {
                const active = prog.code === selectedCode;
                return (
                  <button
                    key={prog.code}
                    type="button"
                    onClick={() => {
                      setSelectedCode(prog.code);
                      setSelectedCourseId('all');
                    }}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 font-mono text-xs font-bold border transition-colors',
                      active
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]/60'
                    )}
                  >
                    {prog.code}
                  </button>
                );
              })}
            </div>

            {/* Spacious Selected Programme Preview Card */}
            <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0]/75 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-[#E7E0D6] pb-3.5">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EA580C] text-white font-mono text-sm font-bold">
                    {selectedProgramme.code}
                  </span>
                  <div>
                    <p className="font-heading text-lg sm:text-xl font-bold text-[#1C1917]">
                      BS {selectedProgramme.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      Section II · 25% of Part A · 3 Official HEC Domain Core Courses
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {selectedProgramme.courses.map((c, idx) => (
                  <div
                    key={c.name}
                    className="rounded-xl border border-[#E7E0D6] bg-white p-3.5 space-y-1.5"
                  >
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0D9488]">
                      Domain #{idx + 1}
                    </span>
                    <p className="text-sm font-bold text-[#1C1917] leading-snug">
                      {c.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right: Step 2 — Configuration, Bank Check & Start CTA */}
          <aside className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-5 shadow-sm">
              <h2 className="font-heading text-xl font-bold text-[#1C1917]">
                2. Exam Practice Configuration
              </h2>

              <div className="grid grid-cols-2 gap-3">
                {PRACTICE_CONFIGS.map((cfg, idx) => {
                  const active = idx === selectedConfigIdx;
                  return (
                    <button
                      key={cfg.label}
                      type="button"
                      onClick={() => setSelectedConfigIdx(idx)}
                      className={cn(
                        'text-left rounded-xl border p-3.5 transition-colors',
                        active
                          ? 'border-[#EA580C] bg-[#FFEDD5]/40'
                          : 'border-[#E7E0D6] bg-[#FAF6F0]/60 hover:border-stone-400'
                      )}
                    >
                      <p className="font-mono text-sm font-bold text-[#1C1917]">{cfg.label}</p>
                      <p className="text-[11px] font-medium text-stone-600 mt-1 leading-tight">{cfg.tag}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="mock-category-select"
                  className="block text-xs font-bold uppercase tracking-wider text-stone-500"
                >
                  Category / Course Focus
                </label>
                <select
                  id="mock-category-select"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                >
                  <option value="all">
                    Full NSCT Blueprint (75% Computing Core + 25% BS {selectedProgramme.code} Domain)
                  </option>
                  {availability?.programme?.courses?.some((c) => Boolean(c.id)) && (
                    <optgroup label={`BS ${selectedProgramme.code} Domain Core (60 MCQs each)`}>
                      {availability.programme.courses
                        .filter((c) => Boolean(c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            Domain: {c.name}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup label="Computing Core Categories (100 MCQs each)">
                    {COMPUTING_CORE_2027.map((c) => (
                      <option key={c.id} value={c.id}>
                        Core: {c.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Difficulty Filter
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['All', 'Easy', 'Moderate', 'Difficult'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={cn(
                        'rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors',
                        difficulty === diff
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
                      )}
                    >
                      {diff === 'All' ? 'All Difficulties' : diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Availability & Start Card */}
            <div className="rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-4 shadow-sm flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-base font-bold text-[#1C1917]">
                  Question Bank Check
                </h3>
                <span className="font-mono text-xs font-bold text-[#EA580C]">
                  BS {selectedProgramme.code}
                </span>
              </div>

              {loadingAvailability ? (
                <p className="text-xs text-stone-500">Checking mapped MCQs...</p>
              ) : availability ? (
                <div className="space-y-2.5 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-2.5 space-y-0.5">
                      <div className="flex justify-between font-semibold text-[#1C1917]">
                        <span>Sec I (75%)</span>
                        <span className="font-mono">
                          {availability.selectedSection1}/{availability.targetSection1}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-500">
                        Bank: {availability.availableSection1} MCQs
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-2.5 space-y-0.5">
                      <div className="flex justify-between font-semibold text-[#1C1917]">
                        <span>Sec II ({selectedProgramme.code})</span>
                        <span className="font-mono">
                          {availability.selectedSection2}/{availability.targetSection2}
                        </span>
                      </div>
                      <p className="text-[10px] text-stone-500">
                        Bank: {availability.availableSection2} MCQs
                      </p>
                    </div>
                  </div>

                  {availability.insufficientWarning && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900 space-y-0.5">
                      <p className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Insufficient Mapped MCQs</span>
                      </p>
                      <p className="leading-snug">{availability.insufficientWarning}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-stone-500">
                  Unable to verify live question bank availability.
                </p>
              )}

              {!user ? (
                <div className="space-y-3 rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1C1917]">
                    <Lock className="h-4 w-4 text-[#EA580C] shrink-0" />
                    <span>Sign In Required to Start CBT Mock Test</span>
                  </div>
                  <p className="text-[11px] text-stone-600 leading-relaxed">
                    Mock CBT exams are available exclusively to signed-in students from your Dashboard so scores, weak-area analytics, and Top 10 rankings are saved accurately.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href="/login?redirect=/dashboard"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sign In</span>
                    </Link>
                    <Link
                      href="/signup?redirect=/dashboard"
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#1C1917] bg-white px-4 py-2.5 text-xs font-bold text-[#1C1917] hover:bg-[#1C1917] hover:text-white transition-colors"
                    >
                      <span>Sign Up Free</span>
                    </Link>
                  </div>
                </div>
              ) : availability && availability.totalSelectable === 0 ? (
                <button
                  type="button"
                  disabled
                  className="w-full rounded-full bg-stone-200 px-6 py-3 text-sm font-bold text-stone-500 cursor-not-allowed"
                >
                  No Mapped MCQs Available
                </button>
              ) : availability?.insufficientWarning ? (
                <button
                  type="button"
                  disabled={starting}
                  onClick={() => handleStartExam(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
                >
                  <Play className="h-4 w-4" />
                  <span>
                    {starting
                      ? 'Starting CBT...'
                      : `Start with ${availability.totalSelectable} Available MCQs`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={starting || !availability}
                  onClick={() => handleStartExam(false)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
                >
                  <Play className="h-4 w-4" />
                  <span>{starting ? 'Starting CBT...' : 'Start NSCT 2027 CBT'}</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ========================
  // STAGE 2: CBT EXAM INTERFACE
  // ========================
  if (stage === 'test' && activeAttempt) {
    const questions = activeAttempt.questions;
    const currentQ = questions[currentIdx];
    const answeredCount = Object.keys(answers).length;
    const unansweredCount = questions.length - answeredCount;
    const isMarked = currentQ ? markedForReview.includes(currentQ.id) : false;
    const isLowTime = secondsRemaining <= 300;

    const toggleMarkReview = () => {
      if (!currentQ) return;
      setMarkedForReview((prev) =>
        prev.includes(currentQ.id)
          ? prev.filter((id) => id !== currentQ.id)
          : [...prev, currentQ.id]
      );
    };

    const clearCurrentAnswer = () => {
      if (!currentQ) return;
      setAnswers((prev) => {
        const next = { ...prev };
        delete next[currentQ.id];
        return next;
      });
    };

    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        {/* Sticky CBT Top Bar */}
        <header className="sticky top-2 z-20 rounded-[18px] border border-[#E7E0D6] bg-white/95 backdrop-blur px-4 sm:px-6 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
              BS {activeAttempt.programmeName} ({activeAttempt.programmeCode}) · Part A CBT
            </p>
            <p className="text-xs text-stone-600">
              Question {currentIdx + 1} of {questions.length} ·{' '}
              <span className="font-semibold text-[#1C1917]">{answeredCount} Answered</span> ·{' '}
              <span>{markedForReview.length} Marked</span> ·{' '}
              <span className="font-mono text-[11px] text-stone-500">
                {saveIndicator === 'saving'
                  ? 'Saving...'
                  : saveIndicator === 'offline'
                    ? 'Cached locally'
                    : 'Saved'}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-sm font-bold border',
                isLowTime
                  ? 'bg-red-50 text-[#DC2626] border-red-300 animate-pulse'
                  : 'bg-[#FAF6F0] text-[#1C1917] border-[#E7E0D6]'
              )}
              aria-live="polite"
            >
              <Clock className="h-4 w-4" />
              <span>{formatClock(secondsRemaining)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              disabled={submitting}
              className="rounded-full bg-[#EA580C] px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
            >
              Submit Test
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Question Card */}
          {currentQ && (
            <div className="lg:col-span-2 rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-8 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'rounded-full px-3 py-1 font-mono text-[11px] font-bold',
                      currentQ.section === 'section1'
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-[#0D9488] text-white'
                    )}
                  >
                    {currentQ.section === 'section1'
                      ? 'Section I · Computing Core (75%)'
                      : 'Section II · Domain Core (25%)'}
                  </span>
                  <span className="rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-semibold text-[#9A3412]">
                    {currentQ.courseName}
                  </span>
                </div>
                <span className="rounded-full bg-[#FAF6F0] border border-[#E7E0D6] px-2.5 py-1 font-mono text-[11px] font-semibold text-stone-600">
                  {currentQ.difficulty}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-stone-500">Topic: {currentQ.topic}</p>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-[#1C1917] leading-snug">
                  Q{currentIdx + 1}. {currentQ.question}
                </h2>
              </div>

              <div className="space-y-3" role="radiogroup" aria-label={`Question ${currentIdx + 1} options`}>
                {currentQ.options.map((opt) => {
                  const selected = answers[currentQ.id] === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQ.id]: opt.label }))
                      }
                      className={cn(
                        'w-full text-left rounded-xl border p-4 transition-all flex items-start gap-3.5',
                        selected
                          ? 'border-[#EA580C] bg-[#FFEDD5]/50 ring-1 ring-[#EA580C]'
                          : 'border-[#E7E0D6] bg-[#FAF6F0]/40 hover:border-[#EA580C]/60'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
                          selected
                            ? 'bg-[#EA580C] text-white'
                            : 'bg-white border border-[#E7E0D6] text-[#1C1917]'
                        )}
                      >
                        {opt.label}
                      </span>
                      <span className="text-sm sm:text-base text-[#1C1917] leading-relaxed">
                        {opt.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action Controls */}
              <div className="pt-4 border-t border-[#E7E0D6] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMarkReview}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition-colors',
                      isMarked
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-amber-500'
                    )}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    <span>{isMarked ? 'Marked for Review' : 'Mark for Review'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={clearCurrentAnswer}
                    disabled={!answers[currentQ.id]}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2 text-xs font-bold text-stone-700 hover:border-red-400 disabled:opacity-40"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    <span>Clear Answer</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2 text-xs font-bold text-[#1C1917] disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIdx >= questions.length - 1}
                    onClick={() =>
                      setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-5 py-2 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-40 transition-colors"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Question Palette */}
          <aside className="rounded-[22px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-4 h-fit">
            <h3 className="font-heading text-base font-bold text-[#1C1917]">
              Question Palette
            </h3>
            <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAns = Boolean(answers[q.id]);
                const isRev = markedForReview.includes(q.id);
                const isCur = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-9 rounded-lg font-mono text-xs font-bold border transition-all',
                      isCur && 'ring-2 ring-[#1C1917] ring-offset-1',
                      isRev
                        ? 'bg-amber-400 text-[#1C1917] border-amber-500'
                        : isAns
                          ? 'bg-[#0D9488] text-white border-[#0D9488]'
                          : 'bg-[#FAF6F0] text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-[#E7E0D6] grid grid-cols-2 gap-2 text-[11px] text-stone-600">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-[#0D9488]" /> Answered ({answeredCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-amber-400" /> Review ({markedForReview.length})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-[#FAF6F0] border border-[#E7E0D6]" /> Unanswered ({unansweredCount})
              </div>
            </div>
          </aside>
        </div>

        {/* Submit Confirmation Modal */}
        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-[22px] bg-white p-6 space-y-4 shadow-elevated">
              <h3 className="font-heading text-xl font-bold text-[#1C1917]">
                Submit Mock Test?
              </h3>
              <p className="text-sm text-stone-600">
                Once submitted, your answers will be graded on the server and you cannot change them.
              </p>
              <div className="grid grid-cols-3 gap-2 text-center rounded-xl bg-[#FAF6F0] p-3 border border-[#E7E0D6]">
                <div>
                  <p className="font-mono text-lg font-bold text-[#0D9488]">{answeredCount}</p>
                  <p className="text-[11px] text-stone-600">Answered</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-stone-700">{unansweredCount}</p>
                  <p className="text-[11px] text-stone-600">Unanswered</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-bold text-amber-600">{markedForReview.length}</p>
                  <p className="text-[11px] text-stone-600">Review</p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="rounded-full border border-[#E7E0D6] px-5 py-2 text-xs font-bold text-[#1C1917]"
                >
                  Continue Test
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmitExam(false)}
                  className="rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
                >
                  {submitting ? 'Submitting...' : 'Confirm Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ========================
  // STAGE 3: RESULT ANALYSIS
  // ========================
  if (stage === 'result' && resultAttempt?.analysis) {
    const a = resultAttempt.analysis;
    const filteredQuestions = a.questionResults.filter((q) => {
      if (reviewFilter === 'correct') return q.isCorrect;
      if (reviewFilter === 'wrong') return q.selectedLabel !== null && !q.isCorrect;
      if (reviewFilter === 'unanswered') return q.selectedLabel === null;
      return true;
    });

    return (
      <div className={embedded ? 'space-y-6' : 'mx-auto max-w-5xl px-4 sm:px-8 py-8 sm:py-12 space-y-8'}>
        <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/60 px-4 py-3 text-xs sm:text-sm font-medium text-[#9A3412] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{a.disclaimer}</span>
        </div>

        <section className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-9 text-[#FAF6F0] shadow-elevated space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-orange-300">
                BS {resultAttempt.programmeName} ({resultAttempt.programmeCode})
              </p>
              <h1 className="font-heading text-3xl sm:text-4xl font-bold mt-1">
                Practice Score: {a.percentageScore}%
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                setResultAttempt(null);
                setStage('setup');
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>New Mock Test</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total MCQs', val: a.totalQuestions },
              { label: 'Attempted', val: a.attemptedCount },
              { label: 'Correct', val: a.correctCount },
              { label: 'Incorrect', val: a.incorrectCount },
              { label: 'Unanswered', val: a.unansweredCount },
              { label: 'Time Taken', val: formatClock(a.timeTakenSeconds) },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl bg-white/10 p-3.5">
                <p className="font-mono text-xl font-bold text-white">{stat.val}</p>
                <p className="text-[11px] text-stone-300">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section I & Section II Performance */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[a.section1, a.section2].map((sec) => (
            <div key={sec.section} className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#1C1917]">{sec.label}</h2>
                <span className="font-mono text-lg font-bold text-[#EA580C]">
                  {sec.percentage}%
                </span>
              </div>
              <p className="text-xs text-stone-600">
                {sec.correct} correct · {sec.incorrect} incorrect · {sec.total} total questions
              </p>
              <div className="h-2 w-full rounded-full bg-[#F3ECE1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488]"
                  style={{ width: `${sec.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </section>

        {/* Weak Areas & Course Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#EA580C]" />
              <span>Course-wise Performance</span>
            </h2>
            <div className="space-y-3">
              {a.courseBreakdown.map((c) => (
                <div key={c.courseId} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-[#1C1917]">
                    <span>{c.courseName}</span>
                    <span className="font-mono">
                      {c.correct}/{c.total} ({c.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#F3ECE1] overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        c.percentage < 60 ? 'bg-[#DC2626]' : 'bg-[#0D9488]'
                      )}
                      style={{ width: `${c.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-4 shadow-sm">
            <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
              <Target className="h-4 w-4 text-[#DC2626]" />
              <span>Weak Areas (&lt; 60%)</span>
            </h2>
            {a.weakAreas.length === 0 ? (
              <p className="text-sm text-[#0D9488] font-medium">
                No weak courses below 60% in this attempt. Keep practicing!
              </p>
            ) : (
              <div className="space-y-2.5">
                {a.weakAreas.map((w) => (
                  <div
                    key={w.courseId}
                    className="rounded-xl border border-red-200 bg-red-50/60 p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1C1917]">{w.courseName}</p>
                      <p className="text-xs text-stone-600">
                        {w.correct}/{w.total} correct ({w.percentage}%)
                      </p>
                    </div>
                    {w.section === 'section1' && (
                      <Link
                        href={`/learn/${w.courseId}`}
                        className="rounded-full bg-white border border-[#E7E0D6] px-3 py-1 text-xs font-bold text-[#EA580C] hover:border-[#EA580C]"
                      >
                        Study Course →
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Topic Breakdown */}
        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 space-y-3 shadow-sm">
          <h2 className="font-heading text-lg font-bold text-[#1C1917]">Topic-wise Performance</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {a.topicBreakdown.map((t) => (
              <div
                key={`${t.courseId}-${t.topic}`}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#1C1917] truncate">{t.topic}</p>
                  <p className="text-[11px] text-stone-500">{t.courseName}</p>
                </div>
                <span className="font-mono font-bold text-[#1C1917] shrink-0">
                  {t.correct}/{t.total} ({t.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Question Review & Explanations */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-bold text-[#1C1917]">
              Answer Review &amp; Explanations
            </h2>
            <div className="flex flex-wrap gap-2">
              {(['all', 'wrong', 'correct', 'unanswered'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setReviewFilter(f)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-xs font-bold border capitalize',
                    reviewFilter === f
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-white text-stone-700 border-[#E7E0D6]'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-3 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-stone-500">
                    #{idx + 1} · {q.courseName} · {q.topic}
                  </span>
                  {q.isCorrect ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-xs font-bold text-[#115E59]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                      <XCircle className="h-3.5 w-3.5" />{' '}
                      {q.selectedLabel ? 'Incorrect' : 'Unanswered'}
                    </span>
                  )}
                </div>

                <p className="font-semibold text-[#1C1917] text-sm sm:text-base">{q.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt) => {
                    const isCorrectOpt = opt.label === q.correctLabel;
                    const isUserOpt = opt.label === q.selectedLabel;
                    return (
                      <div
                        key={opt.label}
                        className={cn(
                          'rounded-lg border px-3 py-2',
                          isCorrectOpt
                            ? 'border-[#0D9488] bg-[#CCFBF1]/50 font-semibold text-[#115E59]'
                            : isUserOpt
                              ? 'border-red-300 bg-red-50 text-[#DC2626]'
                              : 'border-[#E7E0D6] bg-[#FAF6F0]/40 text-stone-700'
                        )}
                      >
                        <span className="font-mono font-bold mr-1.5">{opt.label}.</span>
                        {opt.text}
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-stone-700 bg-[#FAF6F0] rounded-lg p-3 border border-[#E7E0D6]">
                  <span className="font-bold text-[#1C1917]">Explanation: </span>
                  {q.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
      Loading NSCT 2027 CBT Simulator...
    </div>
  );
}

export default function MockTestPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
          Loading NSCT 2027 CBT Simulator...
        </div>
      }
    >
      <MockTestCbtWorkspace />
    </Suspense>
  );
}
