'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Medal, Zap, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { fetchRankings } from '@/lib/api-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { RankingsResponse } from '@/types/nsct';
import { SiteAdSlot } from '@/components/ads/SiteAdSlot';
import { cn } from '@/lib/cn';

export default function RankingsPage() {
  const { user } = useAuth();
  const [modeFilter, setModeFilter] = useState<'all' | 'mock' | 'practice'>('all');
  const [data, setData] = useState<RankingsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchRankings({ mode: modeFilter })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load rankings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [modeFilter, user?.id]);

  const toppers = (data?.toppers ?? []).slice(0, 10);
  const podium = toppers.slice(0, 3);
  const totalCompetitors = data?.totalCompetitors ?? toppers.length;
  const myRank = data?.myRank ?? null;
  const myEntry = data?.myEntry ?? null;
  const topPercent =
    myRank && totalCompetitors > 0
      ? Math.max(1, Math.round((myRank / totalCompetitors) * 100))
      : null;
  const aheadOfCount =
    myRank && totalCompetitors > 0 ? Math.max(0, totalCompetitors - myRank) : 0;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-8">
      <SiteAdSlot placement="practice-inline" />
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E7E0D6]">
        <div className="space-y-3 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFEDD5] border border-orange-200 px-3.5 py-1 text-xs font-bold text-[#9A3412]">
            <Trophy className="h-3.5 w-3.5 text-[#EA580C]" />
            Top 10 Competition Toppers
          </span>
          <h1 className="h2-spec text-[#1C1917]">NSCT Speed &amp; Accuracy Rankings</h1>
          <p className="text-base text-stone-600 leading-relaxed">
            Ranked by highest correct MCQs, fewest wrong answers, and fastest response time per question.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={user ? '/practice' : '/login'}
            className="inline-flex items-center gap-2 rounded-full bg-[#EA580C] px-6 py-3 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors"
          >
            <span>Compete &amp; Climb Ranks</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Scoring Rule + Mode Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all' as const, label: 'All Toppers (Top 10)' },
            { id: 'mock' as const, label: 'Weighted Mock Toppers' },
            { id: 'practice' as const, label: 'Subject Practice Toppers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setModeFilter(tab.id)}
              className={cn(
                'rounded-full px-4 py-2 text-xs sm:text-sm font-bold border transition-colors',
                modeFilter === tab.id
                  ? 'bg-[#EA580C] text-white border-[#EA580C]'
                  : 'bg-white text-stone-700 border-[#E7E0D6] hover:border-[#EA580C]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E0D6] bg-white px-4 py-2 text-xs font-medium text-stone-600">
          <Zap className="h-3.5 w-3.5 text-[#0D9488]" />
          <span>Rule: +100/correct + speed bonus − 35/wrong</span>
        </div>
      </div>

      {/* Logged-in User's My Rank & Standing Card */}
      {!loading && !error && user && (
        <div className="rounded-[20px] border border-orange-200 bg-gradient-to-r from-[#FFEDD5] via-[#FFF7ED] to-white p-5 sm:p-6 shadow-sm">
          {myRank && myEntry ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                  Your Ranking Standing · {user.name}
                </p>
                <p className="font-heading text-xl sm:text-2xl font-bold text-[#1C1917]">
                  My Rank: #{myRank}{' '}
                  <span className="text-base font-normal text-stone-600">
                    out of {totalCompetitors} {totalCompetitors === 1 ? 'user' : 'users'}
                  </span>
                </p>
                <p className="text-xs sm:text-sm text-stone-600">
                  Ahead of <span className="font-semibold text-[#1C1917]">{aheadOfCount}</span>{' '}
                  {aheadOfCount === 1 ? 'competitor' : 'competitors'}
                  {topPercent !== null ? ` (Top ${topPercent}%)` : ''} · {myEntry.correctCount}{' '}
                  correct · {myEntry.wrongCount} wrong · {myEntry.avgSecondsPerQuestion}s/Q
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
                <div className="rounded-2xl border border-orange-200/80 bg-white px-4 py-3 text-center">
                  <p className="font-mono text-xl font-bold text-[#EA580C]">#{myRank}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    My Rank
                  </p>
                </div>
                <div className="rounded-2xl border border-teal-200 bg-white px-4 py-3 text-center">
                  <p className="font-mono text-xl font-bold text-[#0D9488]">{myEntry.accuracy}%</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Accuracy
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E7E0D6] bg-white px-4 py-3 text-center">
                  <p className="font-mono text-xl font-bold text-[#1C1917]">
                    {myEntry.competitionScore}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Score
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                  Your Ranking Standing · {user.name}
                </p>
                <p className="font-heading text-lg font-bold text-[#1C1917]">
                  Unranked yet among {totalCompetitors} competitors
                </p>
                <p className="text-xs sm:text-sm text-stone-600">
                  Complete a practice or mock test to see your exact rank, accuracy, and percentile.
                </p>
              </div>
              <Link
                href="/practice"
                className="rounded-full bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors w-fit shrink-0"
              >
                Start Test →
              </Link>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-12 text-center text-sm text-stone-500">
          Loading Top 10 leaderboard...
        </div>
      ) : error ? (
        <div className="rounded-[20px] border border-red-200 bg-red-50 p-8 text-center text-sm font-semibold text-[#DC2626]">
          {error}
        </div>
      ) : toppers.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-12 text-center space-y-2">
          <p className="font-heading text-xl font-bold text-[#1C1917]">No entries in this filter yet</p>
          <p className="text-sm text-stone-600">Complete a timed practice or mock set to claim #1.</p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid gap-5 md:grid-cols-3">
            {podium.map((entry, idx) => {
              const isFirst = idx === 0;
              const isMe = user?.id === entry.userId;
              return (
                <div
                  key={entry.userId}
                  className={cn(
                    'rounded-[22px] border p-6 flex flex-col justify-between gap-5 transition-all',
                    isFirst
                      ? 'bg-gradient-to-br from-[#1C1917] via-[#292524] to-[#431407] text-[#FAF6F0] border-stone-800 shadow-elevated'
                      : 'bg-white text-[#1C1917] border-[#E7E0D6] shadow-sm'
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold',
                          isFirst
                            ? 'bg-[#EA580C] text-white'
                            : idx === 1
                              ? 'bg-[#FFEDD5] text-[#9A3412]'
                              : 'bg-[#CCFBF1] text-[#115E59]'
                        )}
                      >
                        <Medal className="h-3.5 w-3.5" />
                        Rank #{entry.rank} {isMe ? '· You' : ''}
                      </span>
                      <h2 className="font-heading text-xl font-bold pt-1">{entry.name}</h2>
                      <p
                        className={cn(
                          'text-xs',
                          isFirst ? 'text-stone-300' : 'text-stone-500'
                        )}
                      >
                        {entry.university} · {entry.semester}
                      </p>
                    </div>

                    <div className="text-right">
                      <p
                        className={cn(
                          'font-mono text-2xl font-bold tabular-nums',
                          isFirst ? 'text-teal-300' : 'text-[#EA580C]'
                        )}
                      >
                        {entry.competitionScore}
                      </p>
                      <p
                        className={cn(
                          'text-[11px] uppercase tracking-wider font-semibold',
                          isFirst ? 'text-stone-400' : 'text-stone-400'
                        )}
                      >
                        points
                      </p>
                    </div>
                  </div>

                  <div
                    className={cn(
                      'grid grid-cols-3 gap-2 pt-3 border-t text-center',
                      isFirst ? 'border-white/10' : 'border-[#F3ECE1]'
                    )}
                  >
                    <div>
                      <p className="font-mono text-sm font-bold text-[#0D9488]">
                        {entry.correctCount}
                      </p>
                      <p className="text-[11px] opacity-70">Correct</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold text-[#DC2626]">
                        {entry.wrongCount}
                      </p>
                      <p className="text-[11px] opacity-70">Wrong</p>
                    </div>
                    <div>
                      <p className="font-mono text-sm font-bold">
                        {entry.avgSecondsPerQuestion}s/Q
                      </p>
                      <p className="text-[11px] opacity-70">Speed</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Complete Top 10 Table */}
          <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-2xl font-bold text-[#1C1917]">
                Top 10 Leaderboard
              </h2>
              <span className="text-xs font-semibold text-stone-400">
                Showing top {toppers.length} of {data?.totalCompetitors ?? toppers.length} competitors
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                    <th className="py-3 pr-4">Rank</th>
                    <th className="py-3 pr-4">Topper</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 pr-4">Correct</th>
                    <th className="py-3 pr-4">Wrong</th>
                    <th className="py-3 pr-4">Accuracy</th>
                    <th className="py-3 pr-4">Avg Speed</th>
                    <th className="py-3">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {toppers.map((entry) => {
                    const isMe = user?.id === entry.userId;
                    return (
                      <tr
                        key={entry.userId}
                        className={cn(isMe && 'bg-[#FFEDD5]/55')}
                      >
                        <td className="py-3.5 pr-4 font-mono font-bold text-[#1C1917]">
                          <span
                            className={cn(
                              'inline-flex h-7 w-7 items-center justify-center rounded-full text-xs',
                              entry.rank === 1
                                ? 'bg-[#EA580C] text-white'
                                : entry.rank <= 3
                                  ? 'bg-[#1C1917] text-[#FAF6F0]'
                                  : 'bg-[#FAF6F0] border border-[#E7E0D6] text-stone-700'
                            )}
                          >
                            {entry.rank}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#1C1917]">
                            {entry.name}{' '}
                            {isMe && (
                              <span className="ml-1 rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-bold text-white">
                                YOU
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-stone-500">
                            {entry.university} · {entry.semester}
                          </p>
                        </td>
                        <td className="py-3.5 pr-4 capitalize text-xs font-semibold text-stone-600">
                          {entry.mode}
                        </td>
                        <td className="py-3.5 pr-4 font-mono font-bold text-[#0D9488]">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {entry.correctCount}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 font-mono font-bold text-[#DC2626]">
                          <span className="inline-flex items-center gap-1">
                            <XCircle className="h-3.5 w-3.5" />
                            {entry.wrongCount}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-stone-700">
                          {entry.accuracy}%
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-stone-600">
                          {entry.avgSecondsPerQuestion}s/Q
                        </td>
                        <td className="py-3.5 font-mono font-bold text-[#EA580C]">
                          {entry.competitionScore}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Logged-in user's rank if outside Top 10 */}
          {data?.myRank && data.myRank > 10 && data.myEntry && (
            <div className="rounded-[20px] border border-orange-200 bg-[#FFEDD5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                  Your Current Position
                </p>
                <p className="font-heading text-lg font-bold text-[#1C1917]">
                  Rank #{data.myRank} · {data.myEntry.competitionScore} pts ({data.myEntry.correctCount} correct, {data.myEntry.wrongCount} wrong, {data.myEntry.avgSecondsPerQuestion}s/Q)
                </p>
              </div>
              <Link
                href="/practice"
                className="rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors w-fit"
              >
                Beat Top 10 Score →
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
