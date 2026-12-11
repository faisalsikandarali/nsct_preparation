'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Layers,
  Megaphone,
  Trophy,
  FileText,
  ShieldAlert,
  Mail,
  Image as ImageIcon,
  LogOut,
  RefreshCw,
  Trash2,
  Shield,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Menu,
  X,
  ArrowLeft,
  ChevronRight,
  PenTool,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { BrandMark } from '@/components/ui/BrandMark';
import { McqBulkManager } from '@/components/admin/McqBulkManager';
import { CategoryManager } from '@/components/admin/CategoryManager';
import { AdsManager } from '@/components/admin/AdsManager';
import { HomePosterManager } from '@/components/admin/HomePosterManager';
import { BlogManager } from '@/components/admin/BlogManager';
import { PrivacyPolicyManager } from '@/components/admin/PrivacyPolicyManager';
import { PromptWritingManager } from '@/components/admin/PromptWritingManager';
import { EmailCenterManager } from '@/components/admin/EmailCenterManager';
import { PaymentManager } from '@/components/admin/PaymentManager';
import {
  ApiError,
  adminDeleteContact,
  adminDeleteRanking,
  adminDeleteUser,
  adminUpdateUserPassword,
  adminUpdateUserRole,
  fetchAdminOverview,
} from '@/lib/api-client';
import { AdminOverviewData } from '@/types/nsct';
import { cn } from '@/lib/cn';

type AdminSectionId =
  | 'overview'
  | 'mcqs'
  | 'categories'
  | 'prompt-writing'
  | 'blogs'
  | 'users'
  | 'rankings'
  | 'ads'
  | 'poster'
  | 'emails'
  | 'payments'
  | 'privacy'
  | 'contacts';

interface SidebarGroup {
  label: string;
  items: {
    id: AdminSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    label: 'Command Center',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'payments', label: 'Payments & Earnings', icon: Wallet },
    ],
  },
  {
    label: 'Study Content',
    items: [
      { id: 'mcqs', label: 'Bulk Upload MCQs', icon: BookOpen },
      { id: 'categories', label: 'Categories', icon: Layers },
      { id: 'prompt-writing', label: 'Prompt Writing', icon: PenTool },
      { id: 'blogs', label: 'Blog Posts', icon: FileText },
    ],
  },
  {
    label: 'Students & Competition',
    items: [
      { id: 'users', label: 'Users List', icon: Users },
      { id: 'rankings', label: 'Rankings', icon: Trophy },
    ],
  },
  {
    label: 'Site, Ads & Legal',
    items: [
      { id: 'poster', label: 'Home Poster', icon: ImageIcon },
      { id: 'ads', label: 'Ads Manager', icon: Megaphone },
      { id: 'emails', label: 'Email Center', icon: Mail },
      { id: 'privacy', label: 'Privacy Policy', icon: ShieldAlert },
      { id: 'contacts', label: 'Contact Inbox', icon: Mail },
    ],
  },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [passwordDrafts, setPasswordDrafts] = useState<Record<string, string>>({});
  const [showPasswordFor, setShowPasswordFor] = useState<Record<string, boolean>>({});
  const [userActionMsg, setUserActionMsg] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await fetchAdminOverview();
      setData(overview);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Your admin session has expired. Please sign in again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load admin overview.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role !== 'admin') {
      router.replace('/dashboard');
      return;
    }
    loadOverview();
  }, [authLoading, user, loadOverview, router]);

  const handleToggleRole = async (userId: string, currentRole: 'student' | 'admin') => {
    setBusyId(userId);
    setError(null);
    setUserActionMsg(null);
    try {
      await adminUpdateUserRole(userId, currentRole === 'admin' ? 'student' : 'admin');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!window.confirm(`Permanently delete user "${email}" and all their data? They will be logged out immediately.`)) {
      return;
    }
    setBusyId(userId);
    setError(null);
    setUserActionMsg(null);
    try {
      await adminDeleteUser(userId);
      setUserActionMsg(`User ${email} permanently deleted.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateUserPassword = async (userId: string, email: string) => {
    const nextPassword = (passwordDrafts[userId] ?? '').trim();
    if (!nextPassword) {
      setError('Enter a new password first (8+ chars, uppercase, lowercase, digit).');
      return;
    }
    setBusyId(userId);
    setError(null);
    setUserActionMsg(null);
    try {
      await adminUpdateUserPassword(userId, nextPassword);
      setPasswordDrafts((prev) => ({ ...prev, [userId]: '' }));
      setUserActionMsg(`Password updated for ${email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user password.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteRanking = async (userId: string) => {
    setBusyId(userId);
    setError(null);
    try {
      await adminDeleteRanking(userId);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete ranking entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    setBusyId(contactId);
    setError(null);
    try {
      await adminDeleteContact(contactId);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete contact message.');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user || user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-[#E7E0D6] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#EA580C] border-t-transparent" />
          <p className="text-sm font-semibold text-[#1C1917]">
            {authLoading ? 'Loading Admin Console...' : 'Redirecting...'}
          </p>
        </div>
      </div>
    );
  }

  const getBadgeCount = (id: AdminSectionId): number | null => {
    if (!data) return null;
    switch (id) {
      case 'mcqs':
        return data.totalMcqs;
      case 'categories':
        return data.totalCategories;
      case 'blogs':
        return data.totalBlogs ?? data.blogs?.length ?? 0;
      case 'users':
        return data.totalUsers;
      case 'rankings':
        return data.rankings.length;
      case 'ads':
        return data.totalAds;
      case 'contacts':
        return data.totalContacts;
      default:
        return null;
    }
  };

  const activeItem =
    SIDEBAR_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeSection) ??
    SIDEBAR_GROUPS[0].items[0];

  const selectSection = (id: AdminSectionId) => {
    setActiveSection(id);
    setSidebarOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#1C1917] text-stone-100">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="space-y-1">
          <BrandMark inverted size="md" />
          <p className="text-[11px] font-mono uppercase tracking-widest text-orange-300">
            Admin Console
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-stone-300 hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Admin Sidebar">
        {SIDEBAR_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <p className="px-3 text-[11px] font-bold uppercase tracking-widest text-stone-400">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const count = getBadgeCount(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer text-left',
                      active
                        ? 'bg-[#EA580C] text-white shadow-sm'
                        : 'text-stone-300 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count !== null && (
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 text-[11px] font-mono font-bold',
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-white/10 text-stone-300'
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2.5 px-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EA580C]/20 text-orange-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{user.name}</p>
            <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-semibold text-stone-200 hover:bg-white/10 transition-colors"
          >
            Live Site <ExternalLink className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="h-3 w-3" /> Log Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#FAF6F0]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-72 shrink-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1C1917]/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-screen lg:overflow-y-auto">
        {/* Compact Admin Top Utility Bar (No Public Navbar) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E7E0D6] bg-white/95 backdrop-blur-md px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[#E7E0D6] p-2 text-[#1C1917] hover:bg-[#FAF6F0]"
              aria-label="Open admin sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#57534E]">
                <span>Admin</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-[#EA580C] font-bold">{activeItem.label}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold text-[#1C1917] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadOverview}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E0D6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C]/50 hover:text-[#EA580C] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
            <Link
              href="/blog"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] px-3 py-2 text-xs font-semibold text-[#57534E] hover:text-[#EA580C]"
            >
              Blog <ExternalLink className="h-3 w-3" />
            </Link>
            <Link
              href="/privacy"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#FAF6F0] border border-[#E7E0D6] px-3 py-2 text-xs font-semibold text-[#57534E] hover:text-[#EA580C]"
            >
              Privacy <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </header>

        {/* Active Module Viewport */}
        <div className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!data && loading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-2xl border border-[#E7E0D6] bg-white"
                />
              ))}
            </div>
          )}

          {data && activeSection === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    id: 'mcqs' as AdminSectionId,
                    label: 'Question Bank',
                    value: data.totalMcqs,
                    hint: 'Active study & mock MCQs',
                    accent: 'text-[#EA580C] bg-[#FFEDD5]',
                    icon: BookOpen,
                  },
                  {
                    id: 'categories' as AdminSectionId,
                    label: 'Subject Areas',
                    value: data.totalCategories,
                    hint: 'HEC NSCT weighted domains',
                    accent: 'text-[#0F766E] bg-[#CCFBF1]',
                    icon: Layers,
                  },
                  {
                    id: 'users' as AdminSectionId,
                    label: 'Registered Users',
                    value: data.totalUsers,
                    hint: 'Students & administrators',
                    accent: 'text-[#1C1917] bg-stone-100',
                    icon: Users,
                  },
                  {
                    id: 'rankings' as AdminSectionId,
                    label: 'Ranked Competitors',
                    value: data.rankings.length,
                    hint: 'Live leaderboard entries',
                    accent: 'text-[#EA580C] bg-[#FFEDD5]',
                    icon: Trophy,
                  },
                  {
                    id: 'blogs' as AdminSectionId,
                    label: 'Blog Articles',
                    value: data.totalBlogs ?? data.blogs?.length ?? 0,
                    hint: 'Study guides & updates',
                    accent: 'text-[#0F766E] bg-[#CCFBF1]',
                    icon: FileText,
                  },
                  {
                    id: 'ads' as AdminSectionId,
                    label: 'Ad Campaigns',
                    value: data.totalAds,
                    hint: `${data.ads.filter((a) => a.isActive).length} currently active`,
                    accent: 'text-[#EA580C] bg-[#FFEDD5]',
                    icon: Megaphone,
                  },
                  {
                    id: 'privacy' as AdminSectionId,
                    label: 'Privacy Sections',
                    value: data.privacyPage?.sections.length ?? 4,
                    hint: 'Live legal page CMS',
                    accent: 'text-[#0F766E] bg-[#CCFBF1]',
                    icon: ShieldAlert,
                  },
                  {
                    id: 'contacts' as AdminSectionId,
                    label: 'Contact Messages',
                    value: data.totalContacts,
                    hint: 'Student support inbox',
                    accent: 'text-[#1C1917] bg-stone-100',
                    icon: Mail,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveSection(card.id)}
                      className="text-left rounded-2xl border border-[#E7E0D6] bg-white p-5 hover:border-[#EA580C]/50 hover:shadow-sm transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                          {card.label}
                        </span>
                        <span className={cn('rounded-xl p-2', card.accent)}>
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className="mt-3 text-3xl font-bold font-mono text-[#1C1917]">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-[#57534E] group-hover:text-[#EA580C] transition-colors">
                        {card.hint} →
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#1C1917]">
                      Top Leaderboard Performers
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('rankings')}
                      className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                    >
                      Manage Rankings →
                    </button>
                  </div>
                  {data.rankings.slice(0, 5).map((entry) => (
                    <div
                      key={entry.userId}
                      className="flex items-center justify-between rounded-xl bg-[#FAF6F0] px-4 py-2.5 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono font-bold text-[#EA580C]">
                          #{entry.rank ?? '-'}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#1C1917] truncate">{entry.name}</p>
                          <p className="text-xs text-[#57534E] truncate">
                            {entry.university} • {entry.accuracy}% accuracy
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-[#0D9488] shrink-0">
                        {entry.competitionScore} pts
                      </span>
                    </div>
                  ))}
                  {data.rankings.length === 0 && (
                    <p className="text-sm text-[#57534E]">No competition submissions yet.</p>
                  )}
                </div>

                <div className="rounded-2xl border border-[#E7E0D6] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#1C1917]">Recent Blog Posts</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('blogs')}
                      className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                    >
                      Manage Blog →
                    </button>
                  </div>
                  {(data.blogs ?? []).slice(0, 4).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-center justify-between rounded-xl bg-[#FAF6F0] px-4 py-2.5 text-sm gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917] truncate">{post.title}</p>
                        <p className="text-xs text-[#57534E]">
                          {post.category} • {post.readTime}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          post.isPublished
                            ? 'bg-[#CCFBF1] text-[#0F766E]'
                            : 'bg-stone-200 text-stone-700'
                        )}
                      >
                        {post.isPublished ? 'Live' : 'Draft'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {data && activeSection === 'mcqs' && (
            <McqBulkManager
              categories={data.categories}
              mcqs={data.mcqs}
              onRefresh={loadOverview}
            />
          )}

          {data && activeSection === 'categories' && (
            <CategoryManager categories={data.categories} onRefresh={loadOverview} />
          )}

          {data && activeSection === 'blogs' && (
            <BlogManager blogs={data.blogs ?? []} onRefresh={loadOverview} />
          )}

          {data && activeSection === 'users' && (
            <div className="rounded-2xl border border-[#E7E0D6] bg-white overflow-hidden">
              <div className="border-b border-[#E7E0D6] px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">
                    Registered Accounts ({data.users.length})
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Manage student/admin roles and reset user passwords (stored hashed with scrypt).
                  </p>
                </div>
                {userActionMsg && (
                  <span className="rounded-full bg-[#CCFBF1] border border-teal-200 px-3 py-1 text-xs font-bold text-[#115E59]">
                    {userActionMsg}
                  </span>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF6F0] text-xs font-bold uppercase tracking-wider text-[#57534E]">
                    <tr>
                      <th className="px-5 py-3">Name &amp; Email</th>
                      <th className="px-5 py-3">University</th>
                      <th className="px-5 py-3">Semester</th>
                      <th className="px-5 py-3">Rank / Best</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Set New Password</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E0D6]">
                    {data.users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#1C1917]">{u.name}</p>
                          <p className="text-xs text-[#57534E]">{u.email}</p>
                        </td>
                        <td className="px-5 py-3.5 text-[#57534E]">{u.university}</td>
                        <td className="px-5 py-3.5 text-[#57534E]">{u.semester}</td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          {u.rank ? `#${u.rank} (${u.bestScore ?? 0} pts)` : 'Unranked'}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold',
                              u.role === 'admin'
                                ? 'bg-[#FFEDD5] text-[#9A3412]'
                                : 'bg-stone-100 text-stone-700'
                            )}
                          >
                            {u.role === 'admin' ? (
                              <Shield className="h-3 w-3" />
                            ) : null}
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type={showPasswordFor[u.id] ? 'text' : 'password'}
                              value={passwordDrafts[u.id] ?? ''}
                              onChange={(e) =>
                                setPasswordDrafts((prev) => ({
                                  ...prev,
                                  [u.id]: e.target.value,
                                }))
                              }
                              placeholder="New password..."
                              className="w-36 rounded-lg border border-[#E7E0D6] bg-[#FAF6F0] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#EA580C] focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setShowPasswordFor((prev) => ({
                                  ...prev,
                                  [u.id]: !prev[u.id],
                                }))
                              }
                              className="rounded-lg border border-[#E7E0D6] px-2 py-1.5 text-[11px] font-semibold text-stone-600 hover:text-[#1C1917]"
                            >
                              {showPasswordFor[u.id] ? 'Hide' : 'Show'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id || !(passwordDrafts[u.id] ?? '').trim()}
                              onClick={() => handleUpdateUserPassword(u.id, u.email)}
                              className="rounded-lg bg-[#1C1917] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#EA580C] disabled:opacity-40 cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {u.id !== user.id && (
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => handleToggleRole(u.id, u.role)}
                                className="rounded-lg border border-[#E7E0D6] px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#EA580C] hover:text-[#EA580C] disabled:opacity-50 cursor-pointer"
                              >
                                {u.role === 'admin' ? 'Set Student' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => handleDeleteUser(u.id, u.email)}
                                title="Permanently Delete User"
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data && activeSection === 'rankings' && (
            <div className="rounded-2xl border border-[#E7E0D6] bg-white overflow-hidden">
              <div className="border-b border-[#E7E0D6] px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#1C1917]">
                    Competition Rankings ({data.rankings.length})
                  </h2>
                  <p className="text-xs text-[#57534E]">
                    Ranked by Competition Score, fewest wrong answers, and fastest pace.
                  </p>
                </div>
                <Link
                  href="/rankings"
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
                >
                  Public Top 10 <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF6F0] text-xs font-bold uppercase tracking-wider text-[#57534E]">
                    <tr>
                      <th className="px-5 py-3">Rank</th>
                      <th className="px-5 py-3">Candidate</th>
                      <th className="px-5 py-3">Mode</th>
                      <th className="px-5 py-3">Correct / Wrong</th>
                      <th className="px-5 py-3">Pace</th>
                      <th className="px-5 py-3">Score</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7E0D6]">
                    {data.rankings.map((entry) => (
                      <tr key={entry.userId} className="hover:bg-[#FAF6F0]/60">
                        <td className="px-5 py-3.5 font-mono font-bold text-[#EA580C]">
                          #{entry.rank ?? '-'}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-[#1C1917]">{entry.name}</p>
                          <p className="text-xs text-[#57534E]">
                            {entry.university} • {entry.semester}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 capitalize text-[#57534E]">{entry.mode}</td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <span className="text-[#0D9488] font-bold">
                            {entry.correctCount}✓
                          </span>{' '}
                          /{' '}
                          <span className="text-rose-600 font-bold">
                            {entry.wrongCount}✗
                          </span>{' '}
                          ({entry.accuracy}%)
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-[#57534E]">
                          {entry.avgSecondsPerQuestion}s/Q
                        </td>
                        <td className="px-5 py-3.5 font-mono font-bold text-[#1C1917]">
                          {entry.competitionScore}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={busyId === entry.userId}
                            onClick={() => handleDeleteRanking(entry.userId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    {data.rankings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-[#57534E]">
                          No ranking entries yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {data && activeSection === 'poster' && <HomePosterManager />}

          {data && activeSection === 'prompt-writing' && <PromptWritingManager />}

          {data && activeSection === 'payments' && <PaymentManager />}

          {data && activeSection === 'emails' && <EmailCenterManager />}

          {data && activeSection === 'ads' && (
            <AdsManager ads={data.ads} onRefresh={loadOverview} />
          )}

          {data && activeSection === 'privacy' && (
            <PrivacyPolicyManager initialPage={data.privacyPage} onRefresh={loadOverview} />
          )}

          {data && activeSection === 'contacts' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#1C1917]">
                  Contact Inbox ({data.contacts.length})
                </h2>
                <p className="text-sm text-[#57534E]">
                  Messages submitted from the public Contact page.
                </p>
              </div>
              {data.contacts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E7E0D6] bg-white p-10 text-center text-sm text-[#57534E]">
                  Inbox is clear. No contact submissions yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.contacts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-[#E7E0D6] bg-white p-5 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                          <span className="font-bold text-[#1C1917]">{item.name}</span>
                          <span>•</span>
                          <span className="font-mono">{item.email}</span>
                          <span>•</span>
                          <span>{new Date(item.createdAt).toLocaleString()}</span>
                        </div>
                        <h3 className="text-base font-bold text-[#1C1917]">{item.subject}</h3>
                        <p className="text-sm text-[#57534E] leading-relaxed whitespace-pre-line">
                          {item.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleDeleteContact(item.id)}
                        className="shrink-0 rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                        title="Delete message"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
