'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  Trophy,
  Zap,
  Megaphone,
} from 'lucide-react';
import {
  fetchPublicAdsterraAds,
  fetchQuestionSegment,
  fetchSyllabus,
  QuestionUserStats,
  submitAttempt,
} from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { ADS_UPDATED_EVENT, SiteAdSlot } from '@/components/ads/SiteAdSlot';
import { DynamicAdsterraSlot } from '@/components/ads/AdsterraUnit';
import { PracticeGuestConfigurator } from '@/components/practice/PracticeGuestConfigurator';
import { SUBJECT_AREAS } from '@/lib/nsct-data';
import { Difficulty, MCQItem, SubjectArea } from '@/types/nsct';
import { cn } from '@/lib/cn';

const PRACTICE_SEGMENT_SIZE = 20;

interface PracticeDraft {
  questions: MCQItem[];
  totalAvailable: number;
  unseenRemaining: number;
  allCompleted: boolean;
  hasMore: boolean;
  isRepeatSession?: boolean;
  userStats: QuestionUserStats | null;
  currentIdx: number;
  answers: Record<string, string>;
  secondsElapsed: number;
}

function getDraftKey(
  userId: string,
  mode: string,
  areaId: string,
  difficulty: string,
  courseId = '',
  topicId = ''
): string {
  return `nsctprep_practice_draft_${userId}_${mode}_${areaId}_${difficulty}_${courseId}_${topicId}`;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function PracticeWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlArea = searchParams.get('area') || 'all';
  const urlCourseId = searchParams.get('courseId') || '';
  const urlTopicId = searchParams.get('topicId') || '';
  const urlTopicTitle = searchParams.get('topicTitle') || '';
  const urlSegment = Math.max(1, Number(searchParams.get('segment')) || 1);
  const urlLimit = Math.min(100, Math.max(1, Number(searchParams.get('limit')) || PRACTICE_SEGMENT_SIZE));
  const { user, loading: authLoading } = useAuth();

  const [categories, setCategories] = useState<SubjectArea[]>(SUBJECT_AREAS);
  const [mode, setMode] = useState<'practice' | 'mock'>('practice');
  const [areaId, setAreaId] = useState<string>(urlArea);
  const [courseIdFilter, setCourseIdFilter] = useState<string>(urlCourseId);
  const [topicIdFilter, setTopicIdFilter] = useState<string>(urlTopicId);
  const [topicTitleFilter, setTopicTitleFilter] = useState<string>(urlTopicTitle);
  const [difficulty, setDifficulty] = useState<Difficulty | 'All'>('All');
  const [segmentNumber, setSegmentNumber] = useState<number>(urlSegment);
  const [segmentSize] = useState<number>(urlLimit);
  const [timed, setTimed] = useState<boolean>(false);

  const [questions, setQuestions] = useState<MCQItem[]>([]);
  const [totalAvailable, setTotalAvailable] = useState<number>(0);
  const [unseenRemaining, setUnseenRemaining] = useState<number>(0);
  const [allCompleted, setAllCompleted] = useState<boolean>(false);
  const [userStats, setUserStats] = useState<QuestionUserStats | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isRepeatSession, setIsRepeatSession] = useState<boolean>(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState<boolean>(false);
  const [interstitialAdOpen, setInterstitialAdOpen] = useState<boolean>(false);
  const [hasInterstitialAd, setHasInterstitialAd] = useState<boolean>(false);
  const [adCountdown, setAdCountdown] = useState<number>(2);
  const [pendingNextAction, setPendingNextAction] = useState<(() => void) | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [competitionMeta, setCompetitionMeta] = useState<{
    rank: number | null;
    totalCompetitors: number;
    competitionScore: number;
    avgSecondsPerQuestion: number;
    wrongCount: number;
  } | null>(null);

  useEffect(() => {
    fetchSyllabus()
      .then((res) => {
        if (res.areas?.length) setCategories(res.areas);
      })
      .catch(() => {
        // Fallback already initialized
      });
  }, []);

  useEffect(() => {
    setAreaId(urlArea);
    setCourseIdFilter(urlCourseId);
    setTopicIdFilter(urlTopicId);
    setTopicTitleFilter(urlTopicTitle);
    setSegmentNumber(urlSegment);
  }, [urlArea, urlCourseId, urlTopicId, urlTopicTitle, urlSegment]);

  // Guests stay on /practice and see the PracticeGuestConfigurator instead of redirecting to /login

  const loadSession = async (
    nextMode: 'practice' | 'mock',
    nextArea: string,
    nextDiff: Difficulty | 'All',
    nextSegment: number,
    includeSeen = false,
    forceFresh = false
  ) => {
    setSubmitted(false);
    setSavedBanner(null);
    setCompetitionMeta(null);

    if (user && forceFresh && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(
          getDraftKey(user.id, nextMode, nextArea, nextDiff, courseIdFilter, topicIdFilter)
        );
      } catch {
        // ignore storage errors
      }
    }

    if (user && !includeSeen && !forceFresh && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(
          getDraftKey(user.id, nextMode, nextArea, nextDiff, courseIdFilter, topicIdFilter)
        );
        if (raw) {
          const draft = JSON.parse(raw) as PracticeDraft;
          if (Array.isArray(draft.questions) && draft.questions.length > 0) {
            setQuestions(draft.questions);
            setTotalAvailable(draft.totalAvailable ?? draft.questions.length);
            setUnseenRemaining(draft.unseenRemaining ?? 0);
            setAllCompleted(draft.allCompleted ?? false);
            setHasMore(draft.hasMore ?? false);
            setIsRepeatSession(Boolean(draft.isRepeatSession));
            setUserStats(draft.userStats ?? null);
            setCurrentIdx(Math.min(draft.currentIdx ?? 0, draft.questions.length - 1));
            setAnswers(draft.answers ?? {});
            setSecondsElapsed(draft.secondsElapsed ?? 0);
            setQuestionSeconds(0);
            setLoading(false);
            return;
          }
        }
      } catch {
        // Ignore corrupt draft and fetch fresh session
      }
    }

    setLoading(true);
    setAnswers({});
    setCurrentIdx(0);
    setSecondsElapsed(0);
    setQuestionSeconds(0);

    const effectiveLimit = nextMode === 'mock' ? 25 : segmentSize;

    try {
      const res = await fetchQuestionSegment({
        mode: nextMode,
        area: nextMode === 'mock' ? 'all' : nextArea,
        ...(nextMode !== 'mock' && courseIdFilter ? { courseId: courseIdFilter } : {}),
        ...(nextMode !== 'mock' && topicIdFilter ? { topicId: topicIdFilter } : {}),
        difficulty: nextDiff,
        limit: effectiveLimit,
        offset: 0,
        includeSeen,
      });
      setQuestions(res.questions);
      setTotalAvailable(res.totalAvailable);
      setUnseenRemaining(res.unseenRemaining ?? 0);
      setAllCompleted(res.allCompleted ?? false);
      setUserStats(res.userStats ?? null);
      setHasMore(res.hasMore);
      setIsRepeatSession(includeSeen);
    } catch {
      setQuestions([]);
      setTotalAvailable(0);
      setUnseenRemaining(0);
      setAllCompleted(false);
      setHasMore(false);
      setIsRepeatSession(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      loadSession(mode, areaId, difficulty, segmentNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, mode, areaId, difficulty, segmentNumber, courseIdFilter, topicIdFilter]);

  useEffect(() => {
    if (!user || loading || submitted || questions.length === 0 || typeof window === 'undefined') {
      return;
    }
    try {
      const draft: PracticeDraft = {
        questions,
        totalAvailable,
        unseenRemaining,
        allCompleted,
        hasMore,
        isRepeatSession,
        userStats,
        currentIdx,
        answers,
        secondsElapsed,
      };
      localStorage.setItem(
        getDraftKey(user.id, mode, areaId, difficulty, courseIdFilter, topicIdFilter),
        JSON.stringify(draft)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    user,
    loading,
    submitted,
    questions,
    totalAvailable,
    unseenRemaining,
    allCompleted,
    hasMore,
    isRepeatSession,
    userStats,
    currentIdx,
    answers,
    secondsElapsed,
    mode,
    areaId,
    difficulty,
    courseIdFilter,
    topicIdFilter,
  ]);

  useEffect(() => {
    setQuestionSeconds(0);
  }, [currentIdx]);

  useEffect(() => {
    if (loading || submitted || questions.length === 0) return;
    const id = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [loading, submitted, questions.length]);

  const currentQ = questions[currentIdx];

  const mockLimitSeconds = Math.max(300, questions.length * 72);
  const remainingSeconds = Math.max(0, mockLimitSeconds - secondsElapsed);

  useEffect(() => {
    if (timed && remainingSeconds === 0 && !submitted && questions.length > 0) {
      handleFinishSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timed, remainingSeconds]);

  const score = useMemo(() => {
    return questions.reduce(
      (acc, q) => (answers[q.id] === q.correctLabel ? acc + 1 : acc),
      0
    );
  }, [questions, answers]);

  const handleChoose = (label: string) => {
    if (!currentQ || submitted) return;
    if (mode === 'practice' && answers[currentQ.id]) return;
    setAnswers((prev) => ({ ...prev, [currentQ.id]: label }));
  };

  const requestFinishSession = () => {
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < questions.length) {
      setConfirmFinishOpen(true);
      return;
    }
    handleFinishSession();
  };

  useEffect(() => {
    let active = true;
    const checkAd = () => {
      fetchPublicAdsterraAds('practice-interstitial').then((res) => {
        if (active) setHasInterstitialAd(res.adsEnabled && res.ads.length > 0);
      });
    };
    checkAd();
    window.addEventListener(ADS_UPDATED_EVENT, checkAd);
    return () => {
      active = false;
      window.removeEventListener(ADS_UPDATED_EVENT, checkAd);
    };
  }, []);

  const openInterstitialWithAction = (action: () => void) => {
    if (!hasInterstitialAd) {
      action();
      return;
    }
    setPendingNextAction(() => action);
    setAdCountdown(2);
    setInterstitialAdOpen(true);
  };

  useEffect(() => {
    if (!interstitialAdOpen) return;
    if (adCountdown <= 0) {
      handleCloseInterstitialAd();
      return;
    }
    const timer = window.setTimeout(() => {
      setAdCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interstitialAdOpen, adCountdown]);

  const handleAreaChange = (nextAreaId: string) => {
    if (nextAreaId === areaId) return;
    let completedCount = 0;
    let firstCatAdShown = false;
    if (user && typeof window !== 'undefined') {
      try {
        completedCount = Number(localStorage.getItem(`nsctprep_completed_segments_${user.id}`) || '0');
        firstCatAdShown = localStorage.getItem(`nsctprep_first_cat_ad_${user.id}`) === '1';
      } catch {
        completedCount = 0;
      }
    }
    if (completedCount >= 1 && !firstCatAdShown) {
      try {
        if (user && typeof window !== 'undefined') {
          localStorage.setItem(`nsctprep_first_cat_ad_${user.id}`, '1');
        }
      } catch {
        // ignore storage errors
      }
      openInterstitialWithAction(() => {
        setAreaId(nextAreaId);
        setSegmentNumber(1);
      });
      return;
    }
    setAreaId(nextAreaId);
    setSegmentNumber(1);
  };

  const handleNextWithAdCheck = (isRetake: boolean) => {
    const runNext = () => loadSession(mode, areaId, difficulty, 1, isRetake, true);
    if (isRetake) {
      openInterstitialWithAction(runNext);
      return;
    }
    let completedCount = 0;
    if (user && typeof window !== 'undefined') {
      try {
        completedCount = Number(localStorage.getItem(`nsctprep_completed_segments_${user.id}`) || '0');
      } catch {
        completedCount = 0;
      }
    }
    if (completedCount > 0 && completedCount % 4 === 0) {
      openInterstitialWithAction(runNext);
      return;
    }
    runNext();
  };

  const handleRetakeSameSet = () => {
    openInterstitialWithAction(() => {
      setQuestions((prev) => {
        const copy = [...prev];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      });
      setAnswers({});
      setCurrentIdx(0);
      setSecondsElapsed(0);
      setQuestionSeconds(0);
      setSubmitted(false);
      setIsRepeatSession(true);
      setSavedBanner(null);
      setCompetitionMeta(null);
    });
  };

  const handleCloseInterstitialAd = () => {
    setInterstitialAdOpen(false);
    if (pendingNextAction) {
      const fn = pendingNextAction;
      setPendingNextAction(null);
      fn();
    }
  };

  const handleFinishSession = async () => {
    setConfirmFinishOpen(false);
    setSubmitted(true);
    if (user && typeof window !== 'undefined') {
      try {
        localStorage.removeItem(getDraftKey(user.id, mode, areaId, difficulty));
      } catch {
        // ignore storage errors
      }
    }
    if (!user) {
      setSavedBanner('Guest preview Ã‚Â· Log in to save scores to your dashboard');
      return;
    }
    if (Object.keys(answers).length === 0) {
      setSavedBanner(`No answers selected Ã‚Â· 0/${questions.length}`);
      return;
    }
    try {
      const res = await submitAttempt({
        mode,
        areaId: mode === 'mock' ? 'all' : areaId,
        answers,
        durationSeconds: secondsElapsed,
        isRepeat: isRepeatSession,
      });
      setUserStats((prev) =>
        prev
          ? {
              ...prev,
              attempted: prev.attempted + res.attempt.total,
              correct: prev.correct + res.attempt.score,
              wrong: prev.wrong + (res.attempt.wrongCount ?? res.attempt.total - res.attempt.score),
            }
          : prev
      );
      setCompetitionMeta({
        rank: res.rank,
        totalCompetitors: res.totalCompetitors,
        competitionScore: res.attempt.competitionScore ?? 0,
        avgSecondsPerQuestion: res.attempt.avgSecondsPerQuestion ?? 0,
        wrongCount: res.attempt.wrongCount ?? 0,
      });
      if (res.countedForRanking === false) {
        setSavedBanner(
          `Practice Again Ã‚Â· ${res.attempt.score}/${res.attempt.total} (${res.attempt.accuracy}%) Ã‚Â· Not counted in Rankings`
        );
      } else {
        if (typeof window !== 'undefined') {
          try {
            const segKey = `nsctprep_completed_segments_${user.id}`;
            const prevCount = Number(localStorage.getItem(segKey) || '0');
            localStorage.setItem(segKey, String(prevCount + 1));
          } catch {
            // ignore storage errors
          }
        }
        setSavedBanner(
          res.rank
            ? `Ranked #${res.rank} of ${res.totalCompetitors} Ã‚Â· ${res.attempt.competitionScore ?? 0} pts`
            : `Saved to account Ã‚Â· ${res.attempt.score}/${res.attempt.total} (${res.attempt.accuracy}%)`
        );
      }
    } catch {
      setSavedBanner('Session graded Ã‚Â· Log in again to sync to your dashboard');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-16 text-sm text-stone-500">
        Loading practice workspace...
      </div>
    );
  }

  if (!user) {
    return <PracticeGuestConfigurator initialArea={urlArea} />;
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-5 sm:py-8 space-y-5 sm:space-y-6">
      <SiteAdSlot placement="practice-inline" />
      <DynamicAdsterraSlot placement="practice-inline" className="empty:hidden" />

      {/* Top Control Bar */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-4 sm:p-6 shadow-sm space-y-4 sm:space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#EA580C]">
              Interactive MCQ Practice
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917] mt-1">
              Subject-Wise Practice
            </h1>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-4 border-t border-[#F3ECE1]">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500 w-full sm:w-auto">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
          </span>

          {mode === 'practice' && (
            <select
              value={areaId}
              onChange={(e) => handleAreaChange(e.target.value)}
              aria-label="Filter by subject area"
              className="w-full sm:w-auto rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 sm:py-1.5 text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="all">All Areas</option>
              {categories.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.shortName} ({a.weight}%)
                </option>
              ))}
            </select>
          )}

          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value as Difficulty | 'All');
              setSegmentNumber(1);
            }}
            aria-label="Filter by difficulty"
            className="w-full sm:w-auto rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2 sm:py-1.5 text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Moderate</option>
            <option value="Difficult">Difficult</option>
          </select>

          <button
            type="button"
            onClick={() => setTimed((t) => !t)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-4 py-2 sm:py-1.5 font-mono text-xs sm:text-sm font-semibold transition-colors',
              timed
                ? 'bg-[#FFEDD5] border-[#EA580C] text-[#9A3412]'
                : 'bg-white border-[#E7E0D6] text-stone-600'
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {timed ? `Timed · ${formatClock(remainingSeconds)}` : `Untimed · ${formatClock(secondsElapsed)}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => loadSession(mode, areaId, difficulty, segmentNumber, false, true)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#E7E0D6] bg-white px-4 py-2 sm:py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
    </div>

        {/* 200-MCQ Target & User Progress Strip */}
        {userStats && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[#F3ECE1]">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="rounded-full bg-[#FAF6F0] border border-[#E7E0D6] px-3 py-1 font-bold text-[#1C1917]">
                Target: {userStats.targetMcqs} MCQs
              </span>
              <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-bold text-[#9A3412]">
                Done: {userStats.attempted}/{userStats.targetMcqs}
              </span>
              <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-1 font-bold text-[#115E59]">
                Correct: {userStats.correct}
              </span>
              <span className="rounded-full bg-red-50 border border-red-200 px-3 py-1 font-bold text-[#DC2626]">
                Wrong: {userStats.wrong}
              </span>
    </div>
            <div className="w-full sm:w-48 h-2 rounded-full bg-[#E7E0D6] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((userStats.attempted / Math.max(1, userStats.targetMcqs)) * 100))}%`,
                }}
              />
    </div>
    </div>
        )}
    </div>

      {mode === 'practice' && (topicIdFilter || courseIdFilter) && (
        <div className="rounded-[18px] border border-orange-200 bg-[#FFEDD5]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#9A3412]">
            <span className="font-bold">Lesson Topic Filter:</span>{' '}
            <span>{topicTitleFilter || topicIdFilter || courseIdFilter}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setCourseIdFilter('');
              setTopicIdFilter('');
              setTopicTitleFilter('');
              router.replace(areaId && areaId !== 'all' ? `/practice?area=${encodeURIComponent(areaId)}` : '/practice');
            }}
            className="rounded-full bg-white border border-orange-300 px-3.5 py-1.5 text-xs font-bold text-[#9A3412] hover:bg-[#EA580C] hover:text-white transition-colors"
          >
            Practice Full Subject Area
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-12 text-center text-sm text-stone-500">
          Loading questions...
    </div>
      ) : questions.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-12 text-center space-y-3">
          <p className="font-heading text-xl font-bold text-[#1C1917]">
            {allCompleted
              ? `All ${totalAvailable} available MCQs completed!`
              : 'No questions matched this filter'}
          </p>
          <p className="text-sm text-stone-600">
            {allCompleted
              ? 'You have already attempted every MCQ currently uploaded for this filter. New MCQs added by Admin will appear here automatically.'
              : topicIdFilter
                ? 'No MCQs in the question bank are mapped to this specific lesson topic yet. You can practice all MCQs in this subject area instead.'
                : 'Try switching difficulty to "All Difficulties" or picking another subject area.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {allCompleted ? (
              <>
                <button
                  type="button"
                  onClick={() => loadSession(mode, areaId, difficulty, 1, true)}
                  className="rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
                >
                  Practice Again (Review All)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAreaId('all');
                    setDifficulty('All');
                  }}
                  className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-5 py-2 text-xs font-bold text-[#1C1917]"
                >
                  Try All Areas
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAreaId('all');
                  setDifficulty('All');
                }}
                className="rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white"
              >
                Reset Filters
              </button>
            )}
    </div>
    </div>
      ) : submitted ? (
        <div className="space-y-6">
          <div className="rounded-[24px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-7 sm:p-10 text-[#FAF6F0] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full bg-[#0D9488] px-3 py-1 text-xs font-bold text-white">
                  {savedBanner || 'Session Complete'}
                </span>
                {mode === 'practice' && (
                  <span className="inline-block rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-semibold text-orange-200">
                    {questions.length} New MCQs Ã‚Â· {unseenRemaining} unseen left
                  </span>
                )}
    </div>
              <h2 className="h2-spec text-[#FAF6F0]">
                {score} / {questions.length} Correct
              </h2>
              <p className="text-sm text-stone-300">
                Accuracy: {questions.length > 0 ? Math.round((score / questions.length) * 100) : 0}% Ã‚Â· Wrong:{' '}
                {competitionMeta?.wrongCount ?? Object.keys(answers).length - score} Ã‚Â· Speed:{' '}
                {competitionMeta?.avgSecondsPerQuestion ?? 0}s/Q Ã‚Â· Total: {formatClock(secondsElapsed)}
              </p>
              {competitionMeta && (
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-300 pt-1">
                  <Trophy className="h-4 w-4 text-[#EA580C]" />
                  <span>
                    Competition Score: {competitionMeta.competitionScore} pts
                    {competitionMeta.rank ? ` (Global Rank #${competitionMeta.rank})` : ''}
                  </span>
                </p>
              )}
              {mode === 'practice' && !hasMore && totalAvailable > 0 && (
                <p className="text-xs font-semibold text-teal-300 pt-1">
                  You have completed all {totalAvailable} MCQs currently in the Admin bank for this filter.
                </p>
              )}
    </div>

            <div className="flex flex-wrap gap-3">
              {hasMore ? (
                <button
                  type="button"
                  onClick={() => handleNextWithAdCheck(false)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#0D9488] transition-colors cursor-pointer"
                >
                  <span>Next {Math.min(segmentSize, unseenRemaining)} New MCQs</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNextWithAdCheck(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#0D9488] transition-colors cursor-pointer"
                >
                  <span>Next {Math.min(segmentSize, totalAvailable || segmentSize)} MCQs (Random)</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleRetakeSameSet}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-5 py-3 text-sm font-bold text-[#FAF6F0] hover:bg-[#EA580C] hover:border-[#EA580C] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Retake Same {questions.length} MCQs</span>
              </button>
              <Link
                href="/rankings"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-[#FAF6F0] hover:border-orange-300 transition-colors"
              >
                <Trophy className="h-4 w-4" />
                <span>Top 10 Leaderboard</span>
              </Link>
              <Link
                href="/dashboard"
                className="rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-[#FAF6F0] hover:border-orange-300 transition-colors"
              >
                Dashboard
              </Link>
    </div>
    </div>

          <div className="space-y-4">
            {questions.map((q, i) => {
              const userAns = answers[q.id];
              const isOk = userAns === q.correctLabel;
              return (
                <div
                  key={q.id}
                  className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="text-stone-500">
                      Q{i + 1} Ã‚Â· {q.areaName} ({q.difficulty})
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-3 py-0.5',
                        isOk
                          ? 'bg-[#CCFBF1] text-[#115E59]'
                          : 'bg-red-50 text-[#DC2626]'
                      )}
                    >
                      {isOk ? 'Correct' : userAns ? `Your choice: ${userAns}` : 'Unanswered'}
                    </span>
    </div>
                  <p className="font-heading text-lg font-bold text-[#1C1917]">{q.question}</p>
                  <p className="text-sm text-stone-700 bg-[#FAF6F0] rounded-xl p-3.5 border border-[#E7E0D6]">
                    <strong className="text-[#1C1917]">Answer {q.correctLabel}:</strong> {q.explanation}
                  </p>
    </div>
              );
            })}
    </div>
    </div>
      ) : (
        <div className="space-y-4 lg:space-y-0 lg:grid lg:gap-6 lg:grid-cols-12">
          {/* Sticky Mobile Test HUD (Timer + Q-Progress always visible on phone) */}
          <div className="lg:hidden sticky top-2 z-30 rounded-2xl border border-[#E7E0D6] bg-white/95 backdrop-blur-md px-3.5 py-2.5 shadow-md space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
                  timed
                    ? 'bg-[#FFEDD5] border-[#EA580C] text-[#9A3412]'
                    : 'bg-[#FAF6F0] border-[#E7E0D6] text-[#1C1917]'
                )}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                {timed ? formatClock(remainingSeconds) : formatClock(secondsElapsed)}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-1 font-mono text-xs font-bold text-[#115E59] tabular-nums">
                <Zap className="h-3 w-3 shrink-0 text-[#0D9488]" />
                Q: {formatClock(questionSeconds)}
              </span>

              <span className="font-mono text-xs font-bold text-[#1C1917] tabular-nums">
                Q {currentIdx + 1}/{questions.length}
                <span className="text-stone-400 ml-1">({Object.keys(answers).length})</span>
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
                <span className="inline-flex items-center gap-1 rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-1 font-mono text-xs font-bold text-[#115E59] tabular-nums">
                  <Zap className="h-3.5 w-3.5 text-[#0D9488]" />
                  Q-Timer: {formatClock(questionSeconds)}
                </span>
                <span className="font-mono text-xs font-bold text-stone-500 tabular-nums">
                  Question {currentIdx + 1} / {questions.length}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-stone-400">{currentQ.topic}</p>
              <h2 className="font-heading text-lg sm:text-2xl font-bold leading-snug text-[#1C1917] break-words">
                {currentQ.question}
              </h2>
            </div>

            <div className="space-y-3">
              {currentQ.options.map((opt) => {
                const chosen = answers[currentQ.id] === opt.label;
                const reveal = mode === 'practice' && Boolean(answers[currentQ.id]);
                const isCorrectOpt = opt.label === currentQ.correctLabel;

                let style =
                  'bg-[#FAF6F0]/75 border-[#E7E0D6] text-[#1C1917] hover:border-[#EA580C] hover:bg-[#FFEDD5]/55';
                if (reveal) {
                  if (isCorrectOpt) {
                    style = 'bg-[#CCFBF1] border-[#0D9488] text-[#115E59] font-semibold';
                  } else if (chosen) {
                    style = 'bg-red-50 border-[#DC2626] text-[#DC2626]';
                  } else {
                    style = 'bg-[#FAF6F0]/40 border-stone-100 text-stone-400';
                  }
                } else if (chosen) {
                  style = 'bg-[#EA580C] border-[#EA580C] text-white font-semibold';
                }

                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleChoose(opt.label)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 sm:gap-3 rounded-[12px] border px-3.5 py-3 sm:px-4 sm:py-3.5 text-left text-sm sm:text-base transition-all',
                      style
                    )}
                  >
                    <span className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        className={cn(
                          'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold',
                          chosen && !reveal
                            ? 'border-white/30 bg-white/20 text-white'
                            : 'border-[#E7E0D6] bg-white text-[#1C1917]'
                        )}
                      >
                        {opt.label}
                      </span>
                      <span className="min-w-0 break-words leading-snug">{opt.text}</span>
                    </span>

                    {reveal && isCorrectOpt && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
                    )}
                    {reveal && chosen && !isCorrectOpt && (
                      <XCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                    )}
                  </button>
                );
              })}
    </div>

            {mode === 'practice' && answers[currentQ.id] && (
              <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/55 p-4 text-sm leading-relaxed anim-sx-swap">
                <p className="font-bold text-[#1C1917] mb-1">
                  {answers[currentQ.id] === currentQ.correctLabel
                    ? 'Correct!'
                    : `Correct answer: ${currentQ.correctLabel}`}
                </p>
                <p className="text-stone-700">{currentQ.explanation}</p>
    </div>
            )}

            <div className="pt-4 border-t border-[#F3ECE1] flex items-center justify-between gap-2.5 sm:gap-3">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="flex-1 sm:flex-none rounded-full border border-[#E7E0D6] px-4 sm:px-5 py-2.5 sm:py-2 text-sm font-semibold text-[#1C1917] disabled:opacity-40 text-center"
              >
                <ArrowLeft className="h-4 w-4 inline-block mr-1.5 -mt-0.5" /><span>Previous</span>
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
                  onClick={requestFinishSession}
                  className="flex-1 sm:flex-none rounded-full bg-[#0D9488] px-5 sm:px-6 py-2.5 sm:py-2 text-sm font-bold text-white hover:bg-teal-700 transition-colors text-center"
                >
                  Submit &amp; Grade
                </button>
              )}
            </div>
          </div>

          <aside className="lg:col-span-4 rounded-[20px] border border-[#E7E0D6] bg-white p-4 sm:p-6 shadow-sm space-y-4 sm:space-y-5 h-fit">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-[#1C1917]">Question Map</h3>
              <span className="font-mono text-xs font-semibold text-stone-500">
                {Object.keys(answers).length}/{questions.length}
              </span>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = Boolean(answers[q.id]);
                const isActive = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={cn(
                      'h-10 rounded-xl border font-mono text-xs font-bold transition-colors',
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
              onClick={requestFinishSession}
              className="w-full rounded-full bg-[#1C1917] py-3 text-sm font-bold text-white hover:bg-[#EA580C] transition-colors"
            >
              Finish &amp; Score Session
            </button>
          </aside>
    </div>
      )}

      {confirmFinishOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-finish-title"
        >
          <div className="w-full max-w-md rounded-[22px] border border-[#E7E0D6] bg-white p-6 sm:p-7 shadow-elevated space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">
                Incomplete Test
              </p>
              <h3
                id="confirm-finish-title"
                className="font-heading text-xl font-bold text-[#1C1917]"
              >
                Finish before completing all MCQs?
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                You have completed{' '}
                <span className="font-mono font-bold text-[#0D9488]">
                  {Object.keys(answers).length}
                </span>{' '}
                MCQs, and{' '}
                <span className="font-mono font-bold text-[#DC2626]">
                  {Math.max(0, questions.length - Object.keys(answers).length)}
                </span>{' '}
                MCQs are still remaining out of {questions.length}. Do you want to finish and see your score now?
              </p>
    </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
              >
                No, Complete Remaining
              </button>
              <button
                type="button"
                onClick={handleFinishSession}
                className="rounded-full bg-[#EA580C] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
              >
                Yes, Show Score
              </button>
    </div>
    </div>
    </div>
      )}
      {interstitialAdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sponsored Interstitial"
        >
          <div className="w-full max-w-md rounded-[22px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-elevated space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                <Megaphone className="h-3.5 w-3.5" />
                Sponsored
              </span>
              <span className="rounded-full bg-[#1C1917] px-3 py-1 font-mono text-xs font-bold text-[#FAF6F0] tabular-nums">
                {adCountdown > 0 ? `Next set in ${adCountdown}s` : 'Loading...'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-3 flex flex-col items-center justify-center gap-2">
              <DynamicAdsterraSlot placement="practice-interstitial" />
            </div>

            <button
              type="button"
              disabled={adCountdown > 0}
              onClick={handleCloseInterstitialAd}
              className="w-full rounded-full bg-[#EA580C] py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors disabled:opacity-50"
            >
              {adCountdown > 0 ? `Please wait ${adCountdown}s...` : 'Continue to 20 MCQs →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16 text-sm text-stone-500">
          Loading practice workspace...
    </div>
      }
    >
      <PracticeWorkspace />
    </Suspense>
  );
}
