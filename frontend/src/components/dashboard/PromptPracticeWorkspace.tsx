'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ChevronLeft,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  Lock,
  PenTool,
  Play,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  fetchMyPartBHistory,
  fetchPartBAttemptDetail,
  fetchPartBScenarios,
  savePartBWritingDraft,
  startPartBWritingAttempt,
  submitPartBWritingAttempt,
} from '@/lib/api-client';
import { PART_B_BANDS_2027, PART_B_CRITERIA_2027 } from '@/lib/nsct-2027-data';
import { useAuth } from '@/components/providers/AuthProvider';
import { PartBAttempt, PartBScenario, PartBStreak } from '@/types/nsct';
import { cn } from '@/lib/cn';

type Stage = 'hub' | 'editor' | 'result';

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getBackupKey(attemptId: string): string {
  return `nsctprep_partb_backup_${attemptId}`;
}

export function PromptPracticeWorkspace({
  embedded = false,
  onExit,
}: {
  embedded?: boolean;
  onExit?: () => void;
}) {
  const searchParams = useSearchParams();
  const attemptIdParam = searchParams.get('attemptId');
  const { user, loading: authLoading } = useAuth();

  const [stage, setStage] = useState<Stage>('hub');
  const [scenarios, setScenarios] = useState<PartBScenario[]>([]);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [aiStatus, setAiStatus] = useState<{
    configured: boolean;
    provider: 'openai' | 'gemini' | null;
  }>({ configured: false, provider: null });
  const [history, setHistory] = useState<PartBAttempt[]>([]);
  const [loadingHub, setLoadingHub] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  // Active editor state
  const [activeAttempt, setActiveAttempt] = useState<PartBAttempt | null>(null);
  const [activeScenario, setActiveScenario] = useState<PartBScenario | null>(null);
  const [responseText, setResponseText] = useState('');
  const [secondsRemaining, setSecondsRemaining] = useState(30 * 60);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Result state
  const [resultAttempt, setResultAttempt] = useState<PartBAttempt | null>(null);
  const [streak, setStreak] = useState<PartBStreak | null>(null);

  // Load scenarios & AI status
  useEffect(() => {
    let active = true;
    setLoadingHub(true);
    fetchPartBScenarios(difficultyFilter)
      .then((res) => {
        if (!active) return;
        setScenarios(res.scenarios);
        setAiStatus(res.aiStatus);
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to load Part B scenarios.');
      })
      .finally(() => {
        if (active) setLoadingHub(false);
      });
    return () => {
      active = false;
    };
  }, [difficultyFilter]);

  // Load user history or open ?attemptId=...
  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;

    if (attemptIdParam) {
      fetchPartBAttemptDetail(attemptIdParam)
        .then((res) => {
          if (!active) return;
          if (res.attempt.status === 'draft') {
            openDraftInEditor(res.attempt, res.scenario);
          } else {
            setResultAttempt(res.attempt);
            setActiveScenario(res.scenario);
            setStage('result');
          }
        })
        .catch((err) => {
          if (active) {
            setErrorMsg(err instanceof Error ? err.message : 'Unable to load writing attempt.');
          }
        });
    }

    fetchMyPartBHistory()
      .then((res) => {
        if (!active) return;
        setHistory(res.attempts);
        if (res.summary?.streak) setStreak(res.summary.streak);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [authLoading, user, attemptIdParam]);

  const openDraftInEditor = (att: PartBAttempt, scenario: PartBScenario | null) => {
    let text = att.responseText || '';
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(getBackupKey(att.id));
        if (cached && cached.length > text.length) {
          text = cached;
        }
      } catch {
        // ignore
      }
    }
    const left = Math.max(0, Math.floor((Date.parse(att.expiresAt) - Date.now()) / 1000));
    setActiveAttempt(att);
    setActiveScenario(scenario);
    setResponseText(text);
    setSecondsRemaining(left);
    setErrorMsg(null);
    setStage('editor');
  };

  // Prevent private drafts/results from being indexed
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (stage === 'editor' || stage === 'result') {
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

  // 30-minute countdown timer
  useEffect(() => {
    if (stage !== 'editor' || !activeAttempt) return;
    const tick = () => {
      const left = Math.max(
        0,
        Math.floor((Date.parse(activeAttempt.expiresAt) - Date.now()) / 1000)
      );
      setSecondsRemaining(left);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [stage, activeAttempt]);

  // Debounced autosave to backend + localStorage
  useEffect(() => {
    if (stage !== 'editor' || !activeAttempt) return;

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(getBackupKey(activeAttempt.id), responseText);
      } catch {
        // ignore
      }
    }

    setSaveState('saving');
    const timer = window.setTimeout(() => {
      savePartBWritingDraft(activeAttempt.id, responseText)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('offline'));
    }, 600);

    return () => window.clearTimeout(timer);
  }, [stage, activeAttempt, responseText]);

  const wordCount = useMemo(() => countWords(responseText), [responseText]);

  const handleStart = async (scenario: PartBScenario) => {
    if (!user) return;
    setStartingId(scenario.id);
    setErrorMsg(null);
    try {
      const res = await startPartBWritingAttempt(scenario.id);
      openDraftInEditor(res.attempt, res.scenario);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start writing session.');
    } finally {
      setStartingId(null);
    }
  };

  const handleManualSave = async () => {
    if (!activeAttempt) return;
    setSaveState('saving');
    try {
      await savePartBWritingDraft(activeAttempt.id, responseText);
      setSaveState('saved');
    } catch {
      setSaveState('offline');
    }
  };

  const handleSubmit = async () => {
    if (!activeAttempt || submitting) return;
    if (wordCount === 0) {
      setConfirmSubmitOpen(false);
      setErrorMsg('Please write a prompt response before submitting.');
      return;
    }
    setSubmitting(true);
    setConfirmSubmitOpen(false);
    setErrorMsg(null);
    try {
      const res = await submitPartBWritingAttempt(activeAttempt.id, responseText);
      if (typeof window !== 'undefined') {
        try {
          localStorage.removeItem(getBackupKey(activeAttempt.id));
        } catch {
          // ignore
        }
      }
      setResultAttempt(res.attempt);
      setActiveAttempt(null);
      setStage('result');
      fetchMyPartBHistory()
        .then((h) => {
          setHistory(h.attempts);
          if (h.summary?.streak) setStreak(h.summary.streak);
        })
        .catch(() => {});
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit response.');
    } finally {
      setSubmitting(false);
    }
  };

  // ========================
  // STAGE 1: HUB & SCENARIO LIBRARY
  // ========================
  if (stage === 'hub') {
    return (
      <div className={embedded ? 'space-y-6' : 'mx-auto max-w-6xl px-4 sm:px-8 py-8 sm:py-12 space-y-10'}>
        {embedded ? (
          <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-0.5 text-[11px] font-bold text-[#9A3412]">
                  <PenTool className="h-3.5 w-3.5 text-[#EA580C]" />
                  NSCT 2027 Part B · Prompt Writing Studio
                </span>
                <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#115E59]">
                  30 Minutes · 100 Marks · C1–C5 Rubric
                </span>
                {streak && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF6F0] border border-orange-200 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#9A3412]">
                    <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                    {streak.currentDays}d Streak {streak.todayCompleted ? '· Today Done ✓' : '· Write Today'}
                  </span>
                )}
              </div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#1C1917]">
                Part B Prompt Writing Practice Studio
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Pick any scenario below to start a 30-minute session with instant C1–C5 scoring, mistake detection, and 100% Reference Solution.
              </p>
            </div>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back to Prompt Overview</span>
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-10 text-[#FAF6F0] shadow-elevated space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3.5 py-1 text-xs font-bold text-white">
                <PenTool className="h-3.5 w-3.5" />
                NSCT 2027 Part B · Prompt Writing Studio
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-semibold text-teal-300">
                30 Minutes · 100 Marks · C1–C5 Rubric
              </span>
              {streak && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-orange-400/40 px-3 py-1 font-mono text-xs font-bold text-orange-300">
                  <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
                  {streak.currentDays}d Streak {streak.todayCompleted ? '· Today Done ✓' : '· Write Today'}
                </span>
              )}
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1]">
              Part B Prompt Writing Practice Studio
            </h1>
            <p className="text-sm sm:text-base text-stone-300 max-w-3xl leading-relaxed">
              In the HEC NSCT 2027 blueprint, Part B assesses scenario-based technical prompt writing across five criteria (C1–C5) totaling 100 marks in 30 minutes. Practice framing real-world engineering prompts with structured constraints and autosaved drafts.
            </p>
          </section>
        )}

        {/* AI Status Notice */}
        <div
          className={cn(
            'rounded-2xl border px-4 py-3 text-xs sm:text-sm flex items-start gap-2.5',
            aiStatus.configured
              ? 'border-teal-200 bg-[#CCFBF1]/50 text-[#115E59]'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          )}
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            {aiStatus.configured ? (
              <span>
                <strong>Instant C1–C5 Scoring &amp; 100% Solution Active ({aiStatus.provider}):</strong>{' '}
                Submit your prompt to receive an instant C1–C5 score (0–100), exact mistake breakdown, actionable improvements, and the 100% Ideal Reference Solution.
              </span>
            ) : (
              <span>
                <strong>In Development — AI Evaluation Integrating Soon:</strong> Automated AI prompt scoring (C1–C5) is currently in the development phase and will be integrated soon. Meanwhile, you can practice with the 30-minute timed editor, save drafts, submit responses, and self-review against the official C1–C5 rubric.
              </span>
            )}
          </div>
        </div>

        {/* Official C1-C5 Rubric (from Phase 1 nsct-2027-data.ts) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                Official C1–C5 Assessment Rubric (100 Marks)
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Aligned with the verified Phase 1 NSCT 2027 criteria and competency bands.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PART_B_BANDS_2027.map((b) => (
                <span
                  key={b.band}
                  className={cn('rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold', b.tone)}
                >
                  {b.band}: {b.range}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {PART_B_CRITERIA_2027.map((c) => (
              <div
                key={c.code}
                className="rounded-[18px] border border-[#E7E0D6] bg-white p-4 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#1C1917] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {c.code}
                  </span>
                  <span className="font-mono text-sm font-bold text-[#EA580C]">
                    {c.marks} marks
                  </span>
                </div>
                <h3 className="font-heading text-sm font-bold text-[#1C1917]">{c.name}</h3>
                <p className="text-[11px] font-mono text-[#0D9488]">{c.ga}</p>
                <p className="text-xs text-stone-600 leading-relaxed">{c.focus}</p>
              </div>
            ))}
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        {/* Scenario Library */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                Practice Scenario Library
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Original NSCTPreparation practice scenarios (not official HEC exam questions).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficultyFilter(diff)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-xs font-bold border transition-colors',
                    difficultyFilter === diff
                      ? 'bg-[#1C1917] text-white border-[#1C1917]'
                      : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
                  )}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {loadingHub ? (
            <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-10 text-center text-sm text-stone-500">
              Loading practice scenarios...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scenarios.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#FFEDD5] px-3 py-0.5 text-[11px] font-bold text-[#9A3412]">
                        {sc.theme}
                      </span>
                      <span className="rounded-full bg-[#FAF6F0] border border-[#E7E0D6] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-stone-700">
                        {sc.difficulty}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg font-bold text-[#1C1917]">{sc.title}</h3>
                    <p className="text-[11px] font-mono text-stone-500">{sc.sourceLabel}</p>
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                      {sc.scenarioDescription}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E7E0D6] flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-stone-500">30 min · C1–C5</span>
                    {!user ? (
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Sign In to Practice</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={startingId === sc.id}
                        onClick={() => handleStart(sc)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-60"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{startingId === sc.id ? 'Starting...' : 'Start Practice'}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Previous Attempts */}
        {user && (
          <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-4 shadow-sm">
            <h2 className="font-heading text-xl font-bold text-[#1C1917]">
              Your Part B Writing Attempts
            </h2>
            {history.length === 0 ? (
              <p className="text-sm text-stone-500">
                No writing attempts yet. Pick any scenario above to start a 30-minute session.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 8).map((att) => (
                  <div
                    key={att.id}
                    className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#1C1917]">{att.scenarioTitle}</p>
                      <p className="text-xs text-stone-500 font-mono">
                        {att.status === 'draft' ? 'Draft' : 'Submitted'} · {att.wordCount} words ·{' '}
                        {att.estimatedScore !== null
                          ? `Practice Est: ${att.estimatedScore}/100`
                          : att.aiStatus === 'ai_unavailable'
                            ? 'Saved (AI inactive)'
                            : 'In Progress'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const sc = scenarios.find((s) => s.id === att.scenarioId) ?? null;
                        if (att.status === 'draft') {
                          openDraftInEditor(att, sc);
                        } else {
                          setResultAttempt(att);
                          setActiveScenario(sc);
                          setStage('result');
                        }
                      }}
                      className="rounded-full border border-[#E7E0D6] bg-white px-4 py-1.5 text-xs font-bold text-[#EA580C] hover:border-[#EA580C]"
                    >
                      {att.status === 'draft' ? 'Resume Draft' : 'View Submission'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  // ========================
  // STAGE 2: 30-MINUTE DISTRACTION-FREE EDITOR
  // ========================
  if (stage === 'editor' && activeAttempt) {
    const isLowTime = secondsRemaining <= 300;
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <header className="sticky top-2 z-20 rounded-[18px] border border-[#E7E0D6] bg-white/95 backdrop-blur px-4 sm:px-6 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#EA580C]">
              Part B Prompt Writing · 30-Min Simulator
            </p>
            <p className="text-xs text-stone-600">
              <span className="font-semibold text-[#1C1917]">{wordCount} words</span> ·{' '}
              <span className="text-stone-500">Suggested: 300–600 words</span> ·{' '}
              <span className="font-mono text-[11px]">
                {saveState === 'saving'
                  ? 'Saving...'
                  : saveState === 'offline'
                    ? 'Cached locally'
                    : 'Draft saved'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-sm font-bold border',
                isLowTime
                  ? 'bg-red-50 text-[#DC2626] border-red-300 animate-pulse'
                  : 'bg-[#FAF6F0] text-[#1C1917] border-[#E7E0D6]'
              )}
            >
              <Clock className="h-4 w-4" />
              <span>{formatClock(secondsRemaining)}</span>
            </div>

            <button
              type="button"
              onClick={handleManualSave}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Draft</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Submit Response</span>
            </button>
          </div>
        </header>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Scenario Prompt Brief */}
          <aside className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4 h-fit">
            <div className="space-y-1">
              <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3412]">
                {activeAttempt.theme}
              </span>
              <h2 className="font-heading text-lg font-bold text-[#1C1917]">
                {activeAttempt.scenarioTitle}
              </h2>
              <p className="text-[11px] font-mono text-stone-500">
                Original NSCTPreparation Practice Material
              </p>
            </div>

            {activeScenario && (
              <>
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Scenario
                  </p>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    {activeScenario.scenarioDescription}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Writing Task
                  </p>
                  <p className="text-xs sm:text-sm text-[#1C1917] font-medium leading-relaxed">
                    {activeScenario.writingTask}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Expected Deliverable
                  </p>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    {activeScenario.expectedDeliverable}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Constraints
                  </p>
                  <ul className="space-y-1">
                    {activeScenario.constraints.map((c) => (
                      <li key={c} className="text-xs text-stone-700 flex items-start gap-1.5">
                        <span className="text-[#EA580C] font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </aside>

          {/* Distraction-Free Writing Editor */}
          <div className="lg:col-span-2 rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="part-b-editor"
                className="font-heading text-base font-bold text-[#1C1917]"
              >
                Your Prompt Response
              </label>
              <span className="text-[11px] font-mono text-stone-500">
                Suggested guidance: 300–600 words (not an official mandatory limit)
              </span>
            </div>

            <textarea
              id="part-b-editor"
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              rows={18}
              placeholder="Structure your prompt clearly: Role, Context, System Decomposition (C1), Problem & Stakeholders (C2), Full-Chain Design & Fallbacks (C3), Tools & Limitations (C4), Output Format & Clarifying Questions (C5)..."
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/40 p-4 text-sm sm:text-base text-[#1C1917] leading-relaxed focus:border-[#EA580C] focus:bg-white focus:outline-none resize-y"
            />
          </div>
        </div>

        {confirmSubmitOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-[22px] bg-white p-6 space-y-4 shadow-elevated">
              <h3 className="font-heading text-xl font-bold text-[#1C1917]">
                Submit Part B Response?
              </h3>
              <p className="text-sm text-stone-600">
                Word count: <strong className="text-[#1C1917]">{wordCount} words</strong>. Once submitted, this attempt is finalized.
              </p>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="rounded-full border border-[#E7E0D6] px-5 py-2 text-xs font-bold text-[#1C1917]"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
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
  // STAGE 3: SUBMISSION & FEEDBACK
  // ========================
  if (stage === 'result' && resultAttempt) {
    const fb = resultAttempt.feedback;
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/60 px-4 py-3 text-xs sm:text-sm font-medium text-[#9A3412] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            {fb?.disclaimer ||
              'NSCTPreparation Practice Submission — Saved safely. Does not represent an official HEC examination score.'}
          </span>
        </div>

        <section className="rounded-[24px] bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] p-6 sm:p-9 text-[#FAF6F0] shadow-elevated space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-orange-300">
                {resultAttempt.theme}
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold mt-1">
                {resultAttempt.scenarioTitle}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                setResultAttempt(null);
                setStage('hub');
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Back to Studio</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="font-mono text-xl font-bold text-white">
                {resultAttempt.estimatedScore !== null
                  ? `${resultAttempt.estimatedScore}/100`
                  : 'N/A'}
              </p>
              <p className="text-[11px] text-stone-300">Practice Estimate</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="font-mono text-xl font-bold text-white">{resultAttempt.wordCount}</p>
              <p className="text-[11px] text-stone-300">Words Written</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="font-mono text-xl font-bold text-white">
                {formatClock(resultAttempt.timeTakenSeconds)}
              </p>
              <p className="text-[11px] text-stone-300">Time Taken</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="font-mono text-sm font-bold text-teal-300">
                {resultAttempt.aiStatus === 'evaluated' ? 'AI Evaluated' : 'Saved Safely'}
              </p>
              <p className="text-[11px] text-stone-300">Status</p>
            </div>
          </div>
        </section>

        {fb ? (
          <div className="space-y-6">
            <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#EA580C]" />
                <span>C1–C5 Criterion-Wise Practice Estimate ({fb.provider})</span>
              </h2>
              <div className="space-y-3">
                {fb.criteria.map((c) => (
                  <div
                    key={c.code}
                    className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-sm font-bold text-[#1C1917]">
                        {c.code}: {c.name}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#EA580C]">
                        {c.estimatedMarks} / {c.maxMarks}
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 leading-relaxed">{c.feedback}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-2.5 shadow-sm">
                <h3 className="font-heading text-base font-bold text-[#0D9488] flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Strengths</span>
                </h3>
                <ul className="space-y-1.5 text-xs text-stone-700">
                  {fb.strengths.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-2.5 shadow-sm">
                <h3 className="font-heading text-base font-bold text-[#DC2626]">
                  Mistakes &amp; Missing Elements Found
                </h3>
                <ul className="space-y-1.5 text-xs text-stone-700">
                  {[...fb.weaknesses, ...fb.missingElements].map((w) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
              </div>
            </section>

            {fb.clarityAndStructure && (
              <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-2 shadow-sm">
                <h3 className="font-heading text-base font-bold text-[#1C1917]">
                  Clarity &amp; Structure Feedback
                </h3>
                <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                  {fb.clarityAndStructure}
                </p>
              </section>
            )}

            {fb.actionableImprovements.length > 0 && (
              <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 space-y-2 shadow-sm">
                <h3 className="font-heading text-base font-bold text-[#1C1917]">
                  Actionable Improvements
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700">
                  {fb.actionableImprovements.map((imp) => (
                    <li key={imp}>• {imp}</li>
                  ))}
                </ul>
              </section>
            )}

            {fb.sampleImprovedResponse && (
              <section className="rounded-[20px] border border-teal-200 bg-[#CCFBF1]/25 p-5 sm:p-6 space-y-2.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-base sm:text-lg font-bold text-[#115E59]">
                    100% Ideal Reference Solution (Compare With Your Prompt)
                  </h3>
                  <span className="rounded-full bg-[#0D9488] px-3 py-0.5 font-mono text-[11px] font-bold text-white">
                    100% MODEL PROMPT
                  </span>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-white p-4 font-sans text-xs sm:text-sm text-[#1C1917] border border-teal-200 leading-relaxed">
                  {fb.sampleImprovedResponse}
                </pre>
              </section>
            )}
          </div>
        ) : (
          <section className="rounded-[20px] border border-amber-200 bg-amber-50 p-6 space-y-3">
            <h2 className="font-heading text-lg font-bold text-amber-900">
              AI Feedback Not Active
            </h2>
            <p className="text-sm text-amber-900 leading-relaxed">
              {resultAttempt.aiMessage ||
                'No server-side AI provider key is configured, so no AI marks were generated. Use the official C1–C5 rubric below to self-review your saved response.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {PART_B_CRITERIA_2027.map((c) => (
                <div key={c.code} className="rounded-xl bg-white border border-amber-200 p-3">
                  <p className="font-mono text-xs font-bold text-[#1C1917]">
                    {c.code} ({c.marks} marks) — {c.name}
                  </p>
                  <p className="text-[11px] text-stone-600 mt-1">{c.focus}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-3 shadow-sm">
          <h2 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#EA580C]" />
            <span>Your Submitted Response</span>
          </h2>
          <pre className="whitespace-pre-wrap rounded-xl bg-[#FAF6F0] p-4 font-sans text-xs sm:text-sm text-[#1C1917] border border-[#E7E0D6] leading-relaxed">
            {resultAttempt.responseText}
          </pre>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
      Loading Prompt Writing Studio...
    </div>
  );
}

export default function PromptPracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
          Loading Prompt Writing Studio...
        </div>
      }
    >
      <PromptPracticeWorkspace />
    </Suspense>
  );
}
