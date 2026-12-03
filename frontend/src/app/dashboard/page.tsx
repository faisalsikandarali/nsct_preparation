'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Target, Flame, Layers, Award, Lock, PlayCircle, Mail, Send, CheckCircle2 } from 'lucide-react';
import { ApiError, fetchDashboard, fetchMyMockHistory, fetchMyPartBHistory, sendContactMessage } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { DashboardData, MockHistoryResponse, PartBHistoryResponse } from '@/types/nsct';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [mockHistory, setMockHistory] = useState<MockHistoryResponse | null>(null);
  const [partBHistory, setPartBHistory] = useState<PartBHistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supportTopic, setSupportTopic] = useState('Password Reset / Change');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportStatus, setSupportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setData(null);
      setLoading(false);
      return;
    }
    if (user.role === 'admin') {
      router.replace('/admin');
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([
      fetchDashboard(),
      fetchMyMockHistory().catch(() => null),
      fetchMyPartBHistory().catch(() => null),
    ])
      .then(([dashRes, mockRes, partBRes]) => {
        if (!active) return;
        setData(dashRes);
        setMockHistory(mockRes);
        setPartBHistory(partBRes);
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          setData(null);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

  
  return () => {
      active = false;
    };
  }, [user, authLoading, router]);

  if (authLoading || loading) {
  
  return (
      <div className="mx-auto max-w-6xl px-5 sm:px-8 py-16 text-sm text-stone-500">
        Verifying session and loading your progress...
      </div>
    );
  }

  if (!user) {
  
  return (
      <div className="mx-auto max-w-2xl px-5 sm:px-8 py-16 sm:py-24">
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 sm:p-10 text-center shadow-elevated space-y-5">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFEDD5] text-[#EA580C]">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-[#1C1917]">
              Sign in to view your dashboard
            </h1>
            <p className="text-sm sm:text-base text-stone-600 max-w-md mx-auto">
              Your MCQ accuracy, topic coverage across all 149 official topics, and mock history are private to your account.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-6 py-3 text-sm font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
            >
              Create Free Account â†’
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
  
  return (
      <div className="mx-auto max-w-4xl px-5 sm:px-8 py-16">
        <div className="rounded-[20px] border border-red-200 bg-white p-8 text-center space-y-3">
          <p className="font-heading text-xl font-bold text-[#DC2626]">Unable to load dashboard</p>
          <p className="text-sm text-stone-600">{error || 'Please verify the backend server is running.'}</p>
        </div>
      </div>
    );
  }

  const { summary, areas, recentAttempts } = data;

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !supportMessage.trim()) return;
    setSupportSending(true);
    setSupportStatus(null);
    try {
      const res = await sendContactMessage({
        name: user.name,
        email: user.email,
        subject: supportTopic,
        message: supportMessage.trim(),
      });
      setSupportStatus({ type: 'ok', text: res.message });
      setSupportMessage('');
    } catch (err) {
      setSupportStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send support message.',
      });
    } finally {
      setSupportSending(false);
    }
  };



  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E7E0D6]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#1C1917] px-3 py-1 text-xs font-bold text-[#FAF6F0]">
              {user.university}
            </span>
            <span className="rounded-full border border-orange-200 bg-[#FFEDD5] px-3 py-1 text-xs font-semibold text-[#9A3412]">
              {user.semester}
            </span>
            {data.myRank && (
              <span className="rounded-full border border-teal-200 bg-[#CCFBF1] px-3 py-1 font-mono text-xs font-bold text-[#115E59]">
                Rank #{data.myRank} Â· {data.myBestScore} pts
              </span>
            )}
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-stone-400 pt-1">
            Progress Tracker Â· {user.email}
          </p>
          <h1 className="h2-spec text-[#1C1917]">NSCT Readiness Dashboard</h1>
          <p className="text-base text-stone-600">
            Personal coverage across all weighted areas and 149 official HEC NSCT topics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/rankings"
            className="inline-flex items-center gap-2 rounded-full border border-[#E7E0D6] bg-white px-5 py-3 text-sm font-bold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] transition-colors"
          >
            <span>Top 10 Rankings</span>
          </Link>
          <Link
            href="/practice"
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors w-fit"
          >
            <span>Continue Practice</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[20px] bg-gradient-to-br from-[#1C1917] to-[#292524] p-6 text-[#FAF6F0] space-y-2 shadow-elevated">
          <div className="flex items-center justify-between text-teal-300">
            <span className="text-xs font-bold uppercase tracking-wider">Overall Accuracy</span>
            <Target className="h-4 w-4" />
          </div>
          <p className="font-mono text-4xl font-bold tabular-nums">
            {summary.overallAccuracy}%
          </p>
          <p className="text-xs text-stone-300">
            {summary.totalCorrect} correct out of {summary.totalAnswered} answered
          </p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">Topic Coverage</span>
            <Layers className="h-4 w-4 text-[#EA580C]" />
          </div>
          <p className="font-mono text-4xl font-bold tabular-nums text-[#1C1917]">
            {summary.topicsMastered}
            <span className="text-lg font-medium text-stone-400">/{summary.totalTopics}</span>
          </p>
          <p className="text-xs text-stone-500">Official topics with mastered MCQs</p>
        </div>

        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">Question Bank</span>
            <Award className="h-4 w-4 text-[#EA580C]" />
          </div>
          <p className="font-mono text-4xl font-bold tabular-nums text-[#1C1917]">
            {summary.totalAnswered}
            <span className="text-lg font-medium text-stone-400">/{summary.totalMcqs}</span>
          </p>
          <p className="text-xs text-stone-500">Total MCQs attempted across areas</p>
        </div>

        <div className="rounded-[20px] border border-teal-200 bg-[#CCFBF1]/70 p-6 space-y-2 shadow-sm">
          <div className="flex items-center justify-between text-[#115E59]">
            <span className="text-xs font-bold uppercase tracking-wider">Study Streak</span>
            <Flame className="h-4 w-4 text-[#0D9488]" />
          </div>
          <p className="font-mono text-4xl font-bold tabular-nums text-[#115E59]">
            {summary.streakDays}d
          </p>
          <p className="text-xs text-teal-800">Consistent daily practice momentum</p>
        </div>
      </div>

      {/* Area-by-Area Mastery Breakdown */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
            Subject-Area Breakdown
          </h2>
          <span className="text-xs font-semibold text-stone-400">Sorted by official weight</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {areas.map((area) => {
            const targetMcqs = area.targetMcqs ?? 200;
            const progressPercent =
              area.progressPercent ??
              Math.min(100, Math.round((area.answered / targetMcqs) * 100));
          
  return (
              <div
                key={area.id}
                className="rounded-2xl border border-[#E7E0D6] bg-[#FAF6F0] p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-base font-bold text-[#1C1917]">
                        {area.name}
                      </p>
                      <p className="text-xs text-stone-500">
                        Weight: {area.weight}% Â· {area.topicsMastered}/{area.topicCount} topics Â·{' '}
                        {area.answered}/{targetMcqs} MCQs ({progressPercent}%)
                      </p>
                    </div>
                    <span className="rounded-full bg-[#FFEDD5] border border-orange-200 px-3 py-1 font-mono text-xs font-bold text-[#9A3412] tabular-nums shrink-0">
                      {area.accuracy}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E7E0D6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-mono text-stone-500">
                    {area.answered} answered Â· {area.correct} correct
                  </span>
                  <Link
                    href={`/practice?area=${encodeURIComponent(area.id)}&limit=20&segment=1`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors shrink-0"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    <span>Start Test</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* NSCT 2027 CBT Mock Test History */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
              NSCT 2027 Part A Mock History
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Practice scores from your programme-specific CBT simulations (not official HEC results).
            </p>
          </div>
          <Link
            href="/mock-test"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
          >
            <span>New CBT Mock</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#1C1917]">
              {mockHistory?.summary.totalAttempts ?? 0}
            </p>
            <p className="text-[11px] text-stone-500">Total Mock Attempts</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#0D9488]">
              {mockHistory?.summary.bestScore !== null && mockHistory?.summary.bestScore !== undefined
                ? `${mockHistory.summary.bestScore}%`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Best Score</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#EA580C]">
              {mockHistory?.summary.latestScore !== null && mockHistory?.summary.latestScore !== undefined
                ? `${mockHistory.summary.latestScore}%`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Latest Score</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#1C1917]">
              {mockHistory?.summary.averageScore !== null && mockHistory?.summary.averageScore !== undefined
                ? `${mockHistory.summary.averageScore}%`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Average Score</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5 col-span-2 sm:col-span-1">
            <p className="font-mono text-xl font-bold text-[#1C1917]">
              {mockHistory?.summary.improvement !== null && mockHistory?.summary.improvement !== undefined
                ? `${mockHistory.summary.improvement >= 0 ? '+' : ''}${mockHistory.summary.improvement}%`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Improvement</p>
          </div>
        </div>

        {mockHistory && mockHistory.summary.weakCourses.length > 0 && (
          <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/50 p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
              Weak Courses (&lt; 60% across mocks)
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

        {!mockHistory || mockHistory.attempts.length === 0 ? (
          <p className="text-sm text-stone-500">
            No NSCT 2027 Part A CBT mock attempts recorded yet. Start a programme-specific mock test to track your Section I &amp; Section II progress.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                  <th className="py-3 pr-4">Programme</th>
                  <th className="py-3 pr-4">Score</th>
                  <th className="py-3 pr-4">Sec I / Sec II</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Analysis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {mockHistory.attempts.slice(0, 8).map((att) => (
                  <tr key={att.id}>
                    <td className="py-3.5 pr-4 font-semibold text-[#1C1917]">
                      BS {att.programmeName} ({att.programmeCode})
                    </td>
                    <td className="py-3.5 pr-4 font-mono font-bold text-[#1C1917]">
                      {att.score ?? 0}/{att.totalQuestions} ({att.percentage ?? 0}%)
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-stone-600">
                      {att.section1Percentage}% · {att.section2Percentage}%
                    </td>
                    <td className="py-3.5 pr-4 capitalize text-xs text-stone-600">
                      {att.status}
                    </td>
                    <td className="py-3.5">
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
        )}
      </div>

      {/* NSCT 2027 Part B Prompt Writing History */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
              NSCT 2027 Part B Prompt Writing History
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              C1–C5 practice estimates &amp; drafts (AI scores are practice estimates, not official HEC results).
            </p>
          </div>
          <Link
            href="/prompt-practice"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors"
          >
            <span>Open Prompt Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#1C1917]">
              {partBHistory?.summary.totalAttempts ?? 0}
            </p>
            <p className="text-[11px] text-stone-500">Submitted Prompts</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#0D9488]">
              {partBHistory?.summary.bestEstimatedScore !== null &&
              partBHistory?.summary.bestEstimatedScore !== undefined
                ? `${partBHistory.summary.bestEstimatedScore}/100`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Best Practice Est.</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#EA580C]">
              {partBHistory?.summary.latestEstimatedScore !== null &&
              partBHistory?.summary.latestEstimatedScore !== undefined
                ? `${partBHistory.summary.latestEstimatedScore}/100`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Latest Practice Est.</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="font-mono text-xl font-bold text-[#1C1917]">
              {partBHistory?.summary.improvement !== null &&
              partBHistory?.summary.improvement !== undefined
                ? `${partBHistory.summary.improvement >= 0 ? '+' : ''}${partBHistory.summary.improvement}`
                : '—'}
            </p>
            <p className="text-[11px] text-stone-500">Improvement</p>
          </div>
        </div>

        {partBHistory &&
          (partBHistory.summary.strongCriteria.length > 0 ||
            partBHistory.summary.weakCriteria.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {partBHistory.summary.strongCriteria.length > 0 && (
                <div className="rounded-xl border border-teal-200 bg-[#CCFBF1]/40 p-3.5 space-y-1.5">
                  <p className="text-xs font-bold text-[#115E59]">Strong Criteria (≥70%)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {partBHistory.summary.strongCriteria.map((c) => (
                      <span
                        key={c.code}
                        className="rounded-full bg-white border border-teal-200 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#115E59]"
                      >
                        {c.code} ({c.avgPct}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {partBHistory.summary.weakCriteria.length > 0 && (
                <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/50 p-3.5 space-y-1.5">
                  <p className="text-xs font-bold text-[#9A3412]">Weak Criteria (&lt;60%)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {partBHistory.summary.weakCriteria.map((c) => (
                      <span
                        key={c.code}
                        className="rounded-full bg-white border border-orange-200 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#9A3412]"
                      >
                        {c.code} ({c.avgPct}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        {!partBHistory || partBHistory.attempts.length === 0 ? (
          <p className="text-sm text-stone-500">
            No Part B writing attempts yet. Open the Prompt Writing Studio to practice a 30-minute scenario.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                  <th className="py-3 pr-4">Scenario</th>
                  <th className="py-3 pr-4">Words</th>
                  <th className="py-3 pr-4">Est. Score</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {partBHistory.attempts.slice(0, 6).map((att) => (
                  <tr key={att.id}>
                    <td className="py-3.5 pr-4 font-semibold text-[#1C1917]">{att.scenarioTitle}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs text-stone-600">{att.wordCount}</td>
                    <td className="py-3.5 pr-4 font-mono font-bold text-[#1C1917]">
                      {att.estimatedScore !== null ? `${att.estimatedScore}/100` : '—'}
                    </td>
                    <td className="py-3.5 pr-4 capitalize text-xs text-stone-600">{att.status}</td>
                    <td className="py-3.5">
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
        )}
      </div>

      {/* Recent Attempts Table */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <h2 className="font-heading text-2xl font-bold text-[#1C1917]">Recent Sessions</h2>
        {recentAttempts.length === 0 ? (
          <p className="text-sm text-stone-500">
            No completed sessions yet. Launch Practice Mode to record your first score.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                  <th className="py-3 pr-4">Mode</th>
                  <th className="py-3 pr-4">Scope</th>
                  <th className="py-3 pr-4">Score</th>
                  <th className="py-3 pr-4">Accuracy</th>
                  <th className="py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {recentAttempts.map((att) => (
                  <tr key={att.id}>
                    <td className="py-3.5 pr-4 font-semibold capitalize text-[#1C1917]">{att.mode}</td>
                    <td className="py-3.5 pr-4 text-stone-600">
                      {att.areaId === 'all' ? 'All Areas (Weighted)' : att.areaId}
                    </td>
                    <td className="py-3.5 pr-4 font-mono tabular-nums font-medium">
                      {att.score}/{att.total}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 font-mono text-xs font-bold text-[#115E59]">
                        {att.accuracy}%
                      </span>
                    </td>
                    <td className="py-3.5 font-mono tabular-nums text-stone-500">
                      {Math.floor(att.durationSeconds / 60)}m {att.durationSeconds % 60}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Account Support / Contact Admin */}
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#EA580C]" />
            <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
              Account Support &amp; Password Help
            </h2>
          </div>
          <span className="text-xs font-mono text-stone-500">{user.email}</span>
        </div>
        <p className="text-sm text-stone-600">
          Need a password change, account fix, or have an MCQ issue? Send a direct query to Admin.
        </p>

        <form onSubmit={handleSupportSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <select
              value={supportTopic}
              onChange={(e) => setSupportTopic(e.target.value)}
              aria-label="Support topic"
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm font-semibold text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
            >
              <option value="Password Reset / Change">Password Reset / Change</option>
              <option value="Account Issue">Account Issue</option>
              <option value="Question Feedback">Question Feedback / Errata</option>
              <option value="General Inquiry">General Inquiry</option>
            </select>
            <input
              type="text"
              required
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Describe your password request or issue..."
              className="sm:col-span-2 rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-3 text-sm text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
            />
          </div>

          {supportStatus && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold ${
                supportStatus.type === 'ok'
                  ? 'border-teal-200 bg-[#CCFBF1] text-[#115E59]'
                  : 'border-red-200 bg-red-50 text-[#DC2626]'
              }`}
            >
              {supportStatus.type === 'ok' && <CheckCircle2 className="h-4 w-4 text-[#0D9488]" />}
              <span>{supportStatus.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={supportSending}
            className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#EA580C] transition-colors disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{supportSending ? 'Sending...' : 'Send to Admin'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
