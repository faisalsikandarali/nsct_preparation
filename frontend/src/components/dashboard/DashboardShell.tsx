'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  PenTool,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { UserProfile } from '@/types/nsct';
import { cn } from '@/lib/cn';

export type DashboardTab =
  | 'overview'
  | 'learning'
  | 'mock-tests'
  | 'part-b'
  | 'planner'
  | 'analytics'
  | 'bookmarks'
  | 'achievements'
  | 'leaderboard'
  | 'profile';

export const DASHBOARD_NAV_ITEMS: {
  id: DashboardTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'learning', label: 'My Learning', shortLabel: 'Learning', icon: BookOpen },
  { id: 'mock-tests', label: 'Part A Mock Tests', shortLabel: 'Mocks', icon: ClipboardCheck },
  { id: 'part-b', label: 'Part B Practice', shortLabel: 'Part B', icon: PenTool },
  { id: 'planner', label: 'Study Planner', shortLabel: 'Planner', icon: CalendarCheck2 },
  { id: 'analytics', label: 'Performance Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'bookmarks', label: 'Bookmarks', shortLabel: 'Saved', icon: Bookmark },
  { id: 'achievements', label: 'Achievements', shortLabel: 'Badges', icon: Award },
  { id: 'leaderboard', label: 'Leaderboard', shortLabel: 'Ranks', icon: Trophy },
  { id: 'profile', label: 'Profile & Settings', shortLabel: 'Profile', icon: User },
];

const MOBILE_BOTTOM_TABS: DashboardTab[] = [
  'overview',
  'learning',
  'mock-tests',
  'part-b',
  'profile',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'ST').toUpperCase();
}

export function DashboardShell({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  children,
}: {
  user: UserProfile;
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const activeItem =
    DASHBOARD_NAV_ITEMS.find((i) => i.id === activeTab) ?? DASHBOARD_NAV_ITEMS[0];

  const handleSelect = (tab: DashboardTab) => {
    onSelectTab(tab);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex bg-[#FAF6F0] text-[#1C1917] overflow-x-hidden">
      {/* Desktop Left Sidebar */}
      <aside
        className={cn(
          'relative hidden lg:flex flex-col border-r border-[#E7E0D6] bg-white shrink-0 transition-all duration-200 h-screen',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className="h-[72px] px-4 border-b border-[#E7E0D6] flex items-center justify-center lg:justify-start">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="min-w-0 text-left focus:outline-none"
              aria-label="Go to Dashboard Overview"
            >
              <BrandMark />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('overview')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#EA580C] to-[#9A3412] font-heading text-base font-extrabold text-white shadow-xs"
              aria-label="Go to Dashboard Overview"
            >
              N
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3.5 top-[84px] z-40 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E7E0D6] bg-white text-stone-600 shadow-sm hover:text-[#1C1917] hover:border-[#EA580C] transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
          aria-label="Student Dashboard Navigation"
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-[#FFEDD5] text-[#C2410C]'
                    : 'text-stone-600 hover:bg-[#FAF6F0] hover:text-[#1C1917]',
                  collapsed && 'justify-center px-2'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E7E0D6] space-y-1.5">
          {!collapsed && (
            <Link
              href="/learn"
              className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-[#FAF6F0] hover:text-[#1C1917]"
            >
              <span>Learning Center</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Log Out' : undefined}
            className={cn(
              'w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-red-50 hover:text-[#DC2626] transition-colors',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col lg:h-screen lg:overflow-y-auto">
        {/* Top Header (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 h-[72px] border-b border-[#E7E0D6] bg-white/95 backdrop-blur px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open dashboard menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E0D6] bg-[#FAF6F0] text-[#1C1917] shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="hidden sm:block text-[11px] font-mono text-stone-500">
                <button
                  type="button"
                  onClick={() => handleSelect('overview')}
                  className="hover:text-[#EA580C]"
                >
                  Dashboard
                </button>{' '}
                / <span className="text-[#1C1917] font-semibold">{activeItem.label}</span>
              </p>
              <h1 className="font-heading text-base sm:text-xl font-bold text-[#1C1917] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('profile')}
              className="inline-flex items-center gap-2 rounded-full border border-[#E7E0D6] bg-white pl-1.5 pr-3 py-1 hover:border-[#EA580C] transition-colors"
              aria-label="Open profile and settings"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EA580C] font-mono text-xs font-bold text-white">
                {getInitials(user.name)}
              </span>
              <span className="hidden sm:inline text-xs font-bold text-[#1C1917] max-w-[120px] truncate">
                {user.name}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content Area (padded above mobile bottom nav) */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 w-full">
          {children}
        </main>
      </div>

      {/* Mobile Slide-Out Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[82vw] bg-white h-full flex flex-col border-r border-[#E7E0D6] shadow-elevated">
            <div className="h-16 px-4 border-b border-[#E7E0D6] flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleSelect('overview')}
                className="text-left focus:outline-none"
              >
                <BrandMark />
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close dashboard menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E7E0D6] bg-[#FAF6F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Mobile Dashboard Menu">
              {DASHBOARD_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={cn(
                      'w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                      active
                        ? 'bg-[#FFEDD5] text-[#C2410C]'
                        : 'text-stone-700 hover:bg-[#FAF6F0]'
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-3 mt-3 border-t border-[#E7E0D6] space-y-1">
                <Link
                  href="/learn"
                  className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-[#FAF6F0]"
                >
                  <span>Learning Center</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/practice"
                  className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-stone-600 hover:bg-[#FAF6F0]"
                >
                  <span>Topic MCQ Practice</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </nav>

            <div className="p-3 border-t border-[#E7E0D6]">
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-4 py-2.5 text-xs font-bold text-[#DC2626]"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#E7E0D6] bg-white/95 backdrop-blur px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1"
      >
        {MOBILE_BOTTOM_TABS.map((tabId) => {
          const item = DASHBOARD_NAV_ITEMS.find((i) => i.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => handleSelect(tabId)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-xl min-h-[46px] py-1.5 text-[10px] font-bold transition-colors active:scale-95',
                active ? 'bg-[#FFEDD5] text-[#C2410C]' : 'text-stone-600'
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
