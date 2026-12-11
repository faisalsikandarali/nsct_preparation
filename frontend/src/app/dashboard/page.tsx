'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Clock } from 'lucide-react';
import {
  ApiError,
  fetchActiveMockExamSession,
  fetchDashboard,
  fetchDashboardAchievements,
  fetchMyMockHistory,
  fetchMyPartBHistory,
  fetchPublicPaymentConfig,
  fetchStudyPlanner,
  submitAuthenticatedPaymentProof,
} from '@/lib/api-client';
import { PaymentProofSection } from '@/components/auth/PaymentProofSection';
import { PaymentMethod, PublicPaymentConfig } from '@/types/nsct';
import {
  LEARN_PROGRESS_EVENT,
  LearnProgressState,
  readLearnProgress,
  syncLearnProgressFromServer,
} from '@/lib/learn-progress';
import { useAuth } from '@/components/providers/AuthProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import {
  AchievementsResponse,
  DashboardData,
  MockExamActiveAttempt,
  MockHistoryResponse,
  PartBHistoryResponse,
  StudyPlannerData,
} from '@/types/nsct';
import { DashboardShell, DashboardTab } from '@/components/dashboard/DashboardShell';
import {
  AnalyticsView,
  LearningView,
  MockTestsView,
  OverviewView,
  PartBView,
} from '@/components/dashboard/DashboardOverviewAndLearning';
import {
  AchievementsView,
  BookmarksView,
  LeaderboardView,
  ProfileSettingsView,
  StudyPlannerView,
} from '@/components/dashboard/DashboardSecondaryViews';

const DEFAULT_PLANNER: StudyPlannerData = {
  dailyGoalMinutes: 60,
  weeklyLessonTarget: 5,
  weeklyMockTarget: 2,
  tasks: [],
  updatedAt: new Date(0).toISOString(),
};

const VALID_TABS = new Set<DashboardTab>([
  'overview',
  'learning',
  'mock-tests',
  'part-b',
  'planner',
  'analytics',
  'bookmarks',
  'achievements',
  'leaderboard',
  'profile',
]);

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as DashboardTab | null;
  const { user, loading: authLoading, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>(
    tabParam && VALID_TABS.has(tabParam) ? tabParam : 'overview'
  );

  useEffect(() => {
    if (tabParam && VALID_TABS.has(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);
  const [data, setData] = useState<DashboardData | null>(null);
  const [mockHistory, setMockHistory] = useState<MockHistoryResponse | null>(null);
  const [activeMock, setActiveMock] = useState<MockExamActiveAttempt | null>(null);
  const [partBHistory, setPartBHistory] = useState<PartBHistoryResponse | null>(null);
  const [planner, setPlanner] = useState<StudyPlannerData>(DEFAULT_PLANNER);
  const [achievementsData, setAchievementsData] = useState<AchievementsResponse | null>(null);
  const [learnProgress, setLearnProgress] = useState<LearnProgressState>({
    completedLessons: [],
    inProgressLessons: [],
    bookmarkedLessons: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dashPaymentConfig, setDashPaymentConfig] = useState<PublicPaymentConfig | null>(null);
  const [dashPaymentSubmitting, setDashPaymentSubmitting] = useState(false);
  const [dashPaymentMsg, setDashPaymentMsg] = useState<string | null>(null);
  const [dashPaymentErr, setDashPaymentErr] = useState<string | null>(null);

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
    if (user.paymentStatus && user.paymentStatus !== 'approved') {
      fetchPublicPaymentConfig()
        .then((cfg) => setDashPaymentConfig(cfg))
        .catch(() => {});
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setLearnProgress(readLearnProgress(user.id));

    Promise.all([
      fetchDashboard(),
      fetchMyMockHistory().catch(() => null),
      fetchActiveMockExamSession().catch(() => ({ activeAttempt: null })),
      fetchMyPartBHistory().catch(() => null),
      fetchStudyPlanner().catch(() => null),
      fetchDashboardAchievements().catch(() => null),
      syncLearnProgressFromServer(user.id).catch(() => readLearnProgress(user.id)),
    ])
      .then(([dashRes, mockRes, activeMockRes, partBRes, plannerRes, achRes, syncedLearn]) => {
        if (!active) return;
        setData(dashRes);
        setMockHistory(mockRes);
        setActiveMock(activeMockRes?.activeAttempt ?? null);
        setPartBHistory(partBRes);
        if (plannerRes?.planner) setPlanner(plannerRes.planner);
        if (achRes) setAchievementsData(achRes);
        setLearnProgress(syncedLearn);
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

    const onLearnUpdated = () => {
      setLearnProgress(readLearnProgress(user.id));
    };
    window.addEventListener(LEARN_PROGRESS_EVENT, onLearnUpdated);

    return () => {
      active = false;
      window.removeEventListener(LEARN_PROGRESS_EVENT, onLearnUpdated);
    };
  }, [user, authLoading, router]);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
        <div className="h-14 rounded-2xl bg-white border border-[#E7E0D6] animate-pulse" />
        <div className="h-44 rounded-[22px] bg-stone-200/70 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-[18px] bg-white border border-[#E7E0D6] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
        <header className="h-[72px] border-b border-[#E7E0D6] bg-white px-5 sm:px-8 flex items-center justify-between">
          <Link href="/">
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="text-xs font-bold text-stone-600 hover:text-[#1C1917]"
          >
            Back to Home →
          </Link>
        </header>
        <div className="flex-1 flex items-center justify-center px-5 py-16">
          <div className="w-full max-w-lg rounded-[22px] border border-[#E7E0D6] bg-white p-8 sm:p-10 text-center shadow-elevated space-y-5">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFEDD5] text-[#EA580C]">
              <Lock className="h-5 w-5" />
            </div>
            <div className="space-y-2">
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                Sign in to open your Student Dashboard
              </h1>
              <p className="text-sm text-stone-600">
                Your Learning Center progress, Part A CBT mock history, Part B writing drafts, and Study Planner are private to your account.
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
                Create Free Account →
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin' && user.paymentStatus && user.paymentStatus !== 'approved') {
    const handleDashPaySubmit = async (proof: {
      paymentMethod: PaymentMethod;
      transactionId: string;
      screenshotDataUrl: string;
    }) => {
      setDashPaymentErr(null);
      setDashPaymentSubmitting(true);
      try {
        const res = await submitAuthenticatedPaymentProof({
          paymentMethod: proof.paymentMethod,
          transactionId: proof.transactionId,
          screenshotDataUrl: proof.screenshotDataUrl,
        });
        setDashPaymentMsg(res.message);
      } catch (err) {
        setDashPaymentErr(err instanceof Error ? err.message : 'Unable to submit payment proof.');
      } finally {
        setDashPaymentSubmitting(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col">
        <header className="h-[72px] border-b border-[#E7E0D6] bg-white px-5 sm:px-8 flex items-center justify-between">
          <Link href="/">
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-bold text-stone-600 hover:text-[#EA580C]"
          >
            Sign Out
          </button>
        </header>
        <div className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-lg rounded-[24px] border border-[#E7E0D6] bg-white p-6 sm:p-8 shadow-elevated space-y-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold text-[#9A3412]">
                <Clock className="h-3.5 w-3.5" />
                Registration Payment Required
              </span>
              <h1 className="font-heading text-2xl font-bold text-[#1C1917]">
                Complete Payment to Unlock Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-stone-600">
                Your account (<strong>{user.email}</strong>) is awaiting payment verification. Admin approves matched payments within <strong>2 hours</strong> and sends an email confirmation.
              </p>
            </div>
            {dashPaymentMsg && (
              <div className="rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs font-semibold text-[#0D9488]">
                {dashPaymentMsg}
              </div>
            )}
            {dashPaymentErr && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-[#DC2626]">
                {dashPaymentErr}
              </div>
            )}
            {!dashPaymentMsg && dashPaymentConfig && (
              <PaymentProofSection
                config={dashPaymentConfig}
                submitting={dashPaymentSubmitting}
                onSubmitProof={handleDashPaySubmit}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-lg rounded-[20px] border border-red-200 bg-white p-8 text-center space-y-3">
          <p className="font-heading text-xl font-bold text-[#DC2626]">
            Unable to load dashboard
          </p>
          <p className="text-sm text-stone-600">
            {error || 'Please verify the backend server is running.'}
          </p>
          <Link
            href="/"
            className="inline-block rounded-full border border-[#E7E0D6] px-5 py-2 text-xs font-bold text-[#1C1917]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      user={user}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={handleLogout}
    >
      {activeTab === 'overview' && (
        <OverviewView
          user={user}
          dashboard={data}
          learnProgress={learnProgress}
          mockHistory={mockHistory}
          activeMock={activeMock}
          partBHistory={partBHistory}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'learning' && <LearningView learnProgress={learnProgress} />}

      {activeTab === 'mock-tests' && (
        <MockTestsView mockHistory={mockHistory} activeMock={activeMock} />
      )}

      {activeTab === 'part-b' && <PartBView partBHistory={partBHistory} />}

      {activeTab === 'planner' && (
        <StudyPlannerView planner={planner} onPlannerUpdated={setPlanner} />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          dashboard={data}
          learnProgress={learnProgress}
          mockHistory={mockHistory}
          partBHistory={partBHistory}
        />
      )}

      {activeTab === 'bookmarks' && (
        <BookmarksView userId={user.id} learnProgress={learnProgress} />
      )}

      {activeTab === 'achievements' && (
        <AchievementsView achievementsData={achievementsData} />
      )}

      {activeTab === 'leaderboard' && <LeaderboardView />}

      {activeTab === 'profile' && (
        <ProfileSettingsView user={user} onLogout={handleLogout} />
      )}
    </DashboardShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-8 max-w-6xl mx-auto">
          <div className="h-44 rounded-[22px] bg-stone-200/70 animate-pulse" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
