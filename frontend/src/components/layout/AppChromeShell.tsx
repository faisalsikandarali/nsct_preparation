'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { HeaderNavigationBar } from '@/components/layout/HeaderNavigationBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteAdSlot, WelcomePopupAd } from '@/components/ads/SiteAdSlot';
import { AdsterraIframeBanner } from '@/components/ads/AdsterraUnit';
import { useAuth } from '@/components/providers/AuthProvider';
import { DashboardShell, DashboardTab } from '@/components/dashboard/DashboardShell';

function getActiveTabFromPath(pathname: string): DashboardTab {
  if (pathname.startsWith('/learn') || pathname.startsWith('/syllabus') || pathname.startsWith('/exam-guide') || pathname.startsWith('/why-nsct')) {
    return 'learning';
  }
  if (pathname.startsWith('/mock-test') || pathname.startsWith('/practice')) return 'mock-tests';
  if (pathname.startsWith('/prompt-practice')) return 'part-b';
  if (pathname.startsWith('/rankings')) return 'leaderboard';
  return 'overview';
}

function isStudentAppRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/learn') ||
    pathname.startsWith('/mock-test') ||
    pathname.startsWith('/prompt-practice') ||
    pathname.startsWith('/practice') ||
    pathname.startsWith('/rankings') ||
    pathname.startsWith('/syllabus') ||
    pathname.startsWith('/exam-guide') ||
    pathname.startsWith('/why-nsct')
  );
}

export function AppChromeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { user, logout } = useAuth();

  const isAdminRoute = pathname.startsWith('/admin');
  const isDashboardRoute = pathname.startsWith('/dashboard');
  const isHomePage = pathname === '/';

  if (isAdminRoute || isDashboardRoute) {
    return <div className="min-h-screen flex flex-col bg-[#FAF6F0]">{children}</div>;
  }

  // Keep logged-in students inside the DashboardShell across study/exam routes
  if (user && user.role === 'student' && isStudentAppRoute(pathname)) {
    const activeTab = getActiveTabFromPath(pathname);
    const handleSelectTab = (tab: DashboardTab) => {
      if (tab === 'overview') {
        router.push('/dashboard');
      } else {
        router.push(`/dashboard?tab=${encodeURIComponent(tab)}`);
      }
    };
    const handleLogout = async () => {
      await logout();
      router.push('/');
    };

    return (
      <DashboardShell
        user={user}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onLogout={handleLogout}
      >
        {children}
      </DashboardShell>
    );
  }

  return (
    <>
      <WelcomePopupAd />
      <SiteAdSlot placement="top-banner" />
      <HeaderNavigationBar />
      <main className="flex-1">{children}</main>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 pb-8 space-y-6 empty:hidden">
        {isHomePage && (
          <AdsterraIframeBanner
            adKey="e06d933c44de0c1b7bf2bea126eae9cc"
            width={320}
            height={50}
            scriptSrc="https://bauval.org/22/e06d933c44de0c1b7bf2bea126eae9cc"
            title="Sponsored Banner"
          />
        )}
        <SiteAdSlot placement="footer-spotlight" />
      </div>
      <SiteFooter />
    </>
  );
}
