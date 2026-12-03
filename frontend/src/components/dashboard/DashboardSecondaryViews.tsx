'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bookmark,
  CalendarCheck2,
  CheckCircle2,
  Lock,
  LogOut,
  Mail,
  Plus,
  Send,
  Trash2,
  Trophy,
  User,
} from 'lucide-react';
import {
  fetchRankings,
  saveStudyPlanner,
  sendContactMessage,
} from '@/lib/api-client';
import { LEARNING_COURSES } from '@/lib/learn-curriculum';
import { LearnProgressState, toggleLessonBookmark } from '@/lib/learn-progress';
import {
  AchievementsResponse,
  RankingsResponse,
  StudyPlannerData,
  StudyPlannerTask,
  UserProfile,
} from '@/types/nsct';
import { cn } from '@/lib/cn';

export function StudyPlannerView({
  planner,
  onPlannerUpdated,
}: {
  planner: StudyPlannerData;
  onPlannerUpdated: (next: StudyPlannerData) => void;
}) {
  const [dailyGoal, setDailyGoal] = useState(planner.dailyGoalMinutes);
  const [weeklyLessons, setWeeklyLessons] = useState(planner.weeklyLessonTarget);
  const [weeklyMocks, setWeeklyMocks] = useState(planner.weeklyMockTarget);
  const [tasks, setTasks] = useState<StudyPlannerTask[]>(planner.tasks);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<StudyPlannerTask['category']>('learning');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setDailyGoal(planner.dailyGoalMinutes);
    setWeeklyLessons(planner.weeklyLessonTarget);
    setWeeklyMocks(planner.weeklyMockTarget);
    setTasks(planner.tasks);
  }, [planner]);

  const persist = async (
    nextDaily = dailyGoal,
    nextLessons = weeklyLessons,
    nextMocks = weeklyMocks,
    nextTasks = tasks
  ) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await saveStudyPlanner({
        dailyGoalMinutes: nextDaily,
        weeklyLessonTarget: nextLessons,
        weeklyMockTarget: nextMocks,
        tasks: nextTasks,
      });
      onPlannerUpdated(res.planner);
      setStatusMsg('Planner saved to your account.');
    } catch {
      setStatusMsg('Unable to save planner right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: StudyPlannerTask = {
      id: `task-${Date.now().toString(36)}`,
      title: newTitle.trim(),
      category: newCategory,
      dueDate: newDate,
      completed: false,
    };
    const nextTasks = [created, ...tasks];
    setTasks(nextTasks);
    setNewTitle('');
    await persist(dailyGoal, weeklyLessons, weeklyMocks, nextTasks);
  };

  const toggleTask = async (id: string) => {
    const nextTasks = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setTasks(nextTasks);
    await persist(dailyGoal, weeklyLessons, weeklyMocks, nextTasks);
  };

  const deleteTask = async (id: string) => {
    const nextTasks = tasks.filter((t) => t.id !== id);
    setTasks(nextTasks);
    await persist(dailyGoal, weeklyLessons, weeklyMocks, nextTasks);
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      {/* Daily & Weekly Targets */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-[#EA580C]" />
            <span>Daily &amp; Weekly Study Goals</span>
          </h2>
          {statusMsg && (
            <span className="text-xs font-semibold text-[#0D9488]">{statusMsg}</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-stone-600">Daily Goal (minutes)</span>
            <input
              type="number"
              min={15}
              max={480}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2 text-sm font-mono font-bold text-[#1C1917]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-stone-600">Weekly Lessons Target</span>
            <input
              type="number"
              min={1}
              max={30}
              value={weeklyLessons}
              onChange={(e) => setWeeklyLessons(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2 text-sm font-mono font-bold text-[#1C1917]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-stone-600">Weekly Part A Mocks Target</span>
            <input
              type="number"
              min={1}
              max={14}
              value={weeklyMocks}
              onChange={(e) => setWeeklyMocks(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2 text-sm font-mono font-bold text-[#1C1917]"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => persist()}
          className="w-full sm:w-auto rounded-full bg-[#1C1917] px-5 py-3 text-xs font-bold text-white hover:bg-[#EA580C] transition-colors disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Study Targets'}
        </button>
      </section>

      {/* Add Task + Task List */}
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-heading text-lg font-bold text-[#1C1917]">
            Study Tasks ({completedCount}/{tasks.length} completed)
          </h3>
        </div>

        <form onSubmit={handleAddTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Finish SQL Joins lesson & 20 MCQs"
            className="sm:col-span-6 rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#EA580C] focus:outline-none"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as StudyPlannerTask['category'])}
            className="sm:col-span-2 rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3 py-2.5 text-xs font-semibold text-[#1C1917]"
          >
            <option value="learning">Learning</option>
            <option value="mock">Part A Mock</option>
            <option value="part-b">Part B Writing</option>
            <option value="revision">Revision</option>
          </select>
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3 py-2.5 text-xs font-mono text-[#1C1917]"
          />
          <button
            type="submit"
            disabled={saving || !newTitle.trim()}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#C2410C] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </button>
        </form>

        {tasks.length === 0 ? (
          <p className="text-sm text-stone-500">
            No study tasks added yet. Add a daily or weekly goal above to organize your NSCT 2027 preparation.
          </p>
        ) : (
          <div className="space-y-2.5">
            {tasks.map((t) => {
              const isToday = t.dueDate === todayStr;
              return (
                <div
                  key={t.id}
                  className={cn(
                    'rounded-xl border p-3.5 flex items-center justify-between gap-3',
                    t.completed
                      ? 'border-teal-200 bg-[#CCFBF1]/30'
                      : 'border-[#E7E0D6] bg-[#FAF6F0]/50'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(t.id)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    <CheckCircle2
                      className={cn(
                        'h-5 w-5 shrink-0',
                        t.completed ? 'text-[#0D9488]' : 'text-stone-300'
                      )}
                    />
                    <div className="min-w-0">
                      <p
                        className={cn(
                          'text-sm font-semibold truncate',
                          t.completed ? 'line-through text-stone-500' : 'text-[#1C1917]'
                        )}
                      >
                        {t.title}
                      </p>
                      <p className="text-[11px] font-mono text-stone-500">
                        {t.category} · {isToday ? 'Today' : t.dueDate}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTask(t.id)}
                    aria-label={`Delete task ${t.title}`}
                    className="p-2 text-stone-400 hover:text-[#DC2626] shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function BookmarksView({
  userId,
  learnProgress,
}: {
  userId: string;
  learnProgress: LearnProgressState;
}) {
  const bookmarkedItems = learnProgress.bookmarkedLessons
    .map((key) => {
      const [courseId, slug] = key.split('/');
      const course = LEARNING_COURSES.find((c) => c.id === courseId);
      const lesson = course?.lessons.find((l) => l.slug === slug);
      if (!course || !lesson) return null;
      return { key, course, lesson };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-[#EA580C]" />
          <span>Bookmarked Lessons ({bookmarkedItems.length})</span>
        </h2>
        <Link href="/learn" className="text-xs font-bold text-[#EA580C] hover:underline">
          Browse Lessons →
        </Link>
      </div>

      {bookmarkedItems.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center space-y-3 shadow-sm">
          <p className="font-heading text-lg font-bold text-[#1C1917]">No bookmarked lessons yet</p>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            Click &ldquo;Bookmark&rdquo; on any lesson in the Learning Center to save it here for quick revision.
          </p>
          <Link
            href="/learn"
            className="inline-block rounded-full bg-[#EA580C] px-5 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
          >
            Explore Learning Center
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookmarkedItems.map(({ key, course, lesson }) => (
            <div
              key={key}
              className="rounded-[18px] border border-[#E7E0D6] bg-white p-5 shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <span className="font-mono text-[11px] font-bold text-[#EA580C]">
                  {course.name} · {lesson.estimatedMinutes} min
                </span>
                <h3 className="font-heading text-base font-bold text-[#1C1917]">{lesson.title}</h3>
                <p className="text-xs text-stone-600 line-clamp-2">{lesson.summary}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#E7E0D6]">
                <Link
                  href={`/learn/${course.id}/${lesson.slug}`}
                  className="text-xs font-bold text-[#EA580C] hover:underline"
                >
                  Open Lesson →
                </Link>
                <button
                  type="button"
                  onClick={() => toggleLessonBookmark(userId, course.id, lesson.slug)}
                  className="text-xs font-semibold text-stone-500 hover:text-[#DC2626]"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AchievementsView({
  achievementsData,
}: {
  achievementsData: AchievementsResponse | null;
}) {
  const badges = achievementsData?.achievements ?? [];
  const unlockedCount = achievementsData?.unlockedCount ?? 0;
  const totalCount = achievementsData?.totalCount ?? badges.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
          <Award className="h-5 w-5 text-[#EA580C]" />
          <span>
            Achievements ({unlockedCount}/{totalCount} Unlocked)
          </span>
        </h2>
        <span className="font-mono text-xs text-stone-500">Synced with live database</span>
      </div>

      {badges.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center text-sm text-stone-500">
          Loading achievements...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((b) => {
            const pct =
              b.progressTarget > 0
                ? Math.min(100, Math.round((b.progressCurrent / b.progressTarget) * 100))
                : 0;
            return (
              <div
                key={b.id}
                className={cn(
                  'rounded-[18px] border p-5 space-y-3 shadow-sm',
                  b.unlocked
                    ? 'border-teal-200 bg-white'
                    : 'border-[#E7E0D6] bg-[#FAF6F0]/70'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold',
                      b.unlocked
                        ? 'bg-[#CCFBF1] text-[#115E59]'
                        : 'bg-stone-200 text-stone-600'
                    )}
                  >
                    {b.unlocked ? 'Unlocked' : `${b.progressCurrent}/${b.progressTarget}`}
                  </span>
                  {b.unlocked ? (
                    <Award className="h-4 w-4 text-[#0D9488]" />
                  ) : (
                    <Lock className="h-4 w-4 text-stone-400" />
                  )}
                </div>
                <h3 className="font-heading text-base font-bold text-[#1C1917]">{b.title}</h3>
                <p className="text-xs text-stone-600">{b.description}</p>
                <div className="h-1.5 rounded-full bg-[#F3ECE1] overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      b.unlocked ? 'bg-[#0D9488]' : 'bg-[#EA580C]'
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {b.unlocked && b.unlockedAt && (
                  <p className="font-mono text-[10px] text-[#0D9488]">
                    Earned {new Date(b.unlockedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function LeaderboardView() {
  const [rankings, setRankings] = useState<RankingsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchRankings({ mode: 'all', area: 'all' })
      .then((res) => {
        if (active) setRankings(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#EA580C]" />
            <span>Pakistan Top 10 Leaderboard</span>
          </h2>
          {rankings && (
            <p className="text-xs text-stone-500 mt-0.5">{rankings.scoringRule}</p>
          )}
        </div>
        <Link href="/rankings" className="text-xs font-bold text-[#EA580C] hover:underline">
          Full Rankings Page →
        </Link>
      </div>

      {loading ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center text-sm text-stone-500">
          Loading rankings...
        </div>
      ) : !rankings || rankings.toppers.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center text-sm text-stone-500">
          No ranked competitors yet. Complete a practice or mock session to appear on the leaderboard.
        </div>
      ) : (
        <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 shadow-sm space-y-4">
          {rankings.myRank && (
            <div className="rounded-xl border border-orange-200 bg-[#FFEDD5]/50 px-4 py-2.5 text-xs font-bold text-[#9A3412]">
              Your Current Rank: #{rankings.myRank} of {rankings.totalCompetitors} competitors
            </div>
          )}

          <div className="md:hidden space-y-2.5">
            {rankings.toppers.map((t) => (
              <div
                key={t.userId}
                className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-[#1C1917] truncate">
                    #{t.rank} · {t.name}
                  </p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {t.university} · {t.accuracy}% accuracy
                  </p>
                </div>
                <span className="font-mono text-sm font-bold text-[#EA580C] shrink-0">
                  {t.competitionScore}
                </span>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E7E0D6] text-xs uppercase tracking-wider text-stone-400">
                  <th className="py-2.5 pr-4">Rank</th>
                  <th className="py-2.5 pr-4">Student</th>
                  <th className="py-2.5 pr-4">University</th>
                  <th className="py-2.5 pr-4">Accuracy</th>
                  <th className="py-2.5">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {rankings.toppers.map((t) => (
                  <tr key={t.userId}>
                    <td className="py-3 pr-4 font-mono font-bold">#{t.rank}</td>
                    <td className="py-3 pr-4 font-semibold text-[#1C1917]">{t.name}</td>
                    <td className="py-3 pr-4 text-xs text-stone-600">{t.university}</td>
                    <td className="py-3 pr-4 font-mono text-xs">{t.accuracy}%</td>
                    <td className="py-3 font-mono font-bold text-[#EA580C]">{t.competitionScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfileSettingsView({
  user,
  onLogout,
}: {
  user: UserProfile;
  onLogout: () => void;
}) {
  const [supportTopic, setSupportTopic] = useState('Password Reset / Change');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSending, setSupportSending] = useState(false);
  const [supportStatus, setSupportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    setSupportSending(true);
    setSupportStatus(null);
    try {
      await sendContactMessage({
        name: user.name,
        email: user.email,
        subject: `[Student Support] ${supportTopic}`,
        message: supportMessage.trim(),
      });
      setSupportMessage('');
      setSupportStatus({ type: 'ok', text: 'Support request sent to Admin.' });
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
    <div className="space-y-6">
      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-bold text-[#1C1917] flex items-center gap-2">
            <User className="h-5 w-5 text-[#EA580C]" />
            <span>Student Profile</span>
          </h2>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-[#DC2626] hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="text-[11px] font-bold uppercase text-stone-500">Full Name</p>
            <p className="font-semibold text-[#1C1917] mt-0.5">{user.name}</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="text-[11px] font-bold uppercase text-stone-500">Email</p>
            <p className="font-mono text-xs sm:text-sm text-[#1C1917] mt-0.5 break-all">
              {user.email}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="text-[11px] font-bold uppercase text-stone-500">University</p>
            <p className="font-semibold text-[#1C1917] mt-0.5">{user.university}</p>
          </div>
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] p-3.5">
            <p className="text-[11px] font-bold uppercase text-stone-500">Semester</p>
            <p className="font-semibold text-[#1C1917] mt-0.5">{user.semester}</p>
          </div>
        </div>
      </section>

      <section className="rounded-[20px] border border-[#E7E0D6] bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="font-heading text-lg font-bold text-[#1C1917] flex items-center gap-2">
          <Mail className="h-5 w-5 text-[#EA580C]" />
          <span>Account Support &amp; Password Help</span>
        </h3>
        <form onSubmit={handleSupportSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={supportTopic}
              onChange={(e) => setSupportTopic(e.target.value)}
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm text-[#1C1917]"
            >
              <option value="Password Reset / Change">Password Reset / Change</option>
              <option value="Account Details Update">Account Details Update</option>
              <option value="MCQ / Mock Test Issue">MCQ / Mock Test Issue</option>
              <option value="Other Question">Other Question</option>
            </select>
            <input
              type="text"
              required
              minLength={5}
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Write your message for Admin..."
              className="rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]/60 px-3.5 py-2.5 text-sm text-[#1C1917]"
            />
          </div>
          {supportStatus && (
            <p
              className={cn(
                'text-xs font-semibold',
                supportStatus.type === 'ok' ? 'text-[#0D9488]' : 'text-[#DC2626]'
              )}
            >
              {supportStatus.text}
            </p>
          )}
          <button
            type="submit"
            disabled={supportSending}
            className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#EA580C] disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{supportSending ? 'Sending...' : 'Send to Admin'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
