'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { HeaderNavigationBar } from '@/components/layout/HeaderNavigationBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteAdSlot, WelcomePopupAd } from '@/components/ads/SiteAdSlot';
import { DynamicAdsterraSlot, GlobalAdsterraHeadScripts } from '@/components/ads/AdsterraUnit';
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
  const isPaymentRoute = pathname.startsWith('/payment');
  const isHomePage = pathname === '/';

  if (isAdminRoute || isDashboardRoute || isPaymentRoute) {
    return (
      <div className={isPaymentRoute ? 'min-h-screen flex flex-col bg-white' : 'min-h-screen flex flex-col bg-[#FAF6F0]'}>
        {children}
      </div>
    );
  }

  // Keep unpaid students out of DashboardShell
  if (user && user.role === 'student' && user.paymentStatus !== 'approved' && isStudentAppRoute(pathname)) {
    router.replace('/payment');
    return <div className="min-h-screen flex flex-col bg-white" />;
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
      <GlobalAdsterraHeadScripts />
      <WelcomePopupAd />
      <SiteAdSlot placement="top-banner" />
      <DynamicAdsterraSlot placement="top-banner" className="mx-auto w-full max-w-6xl px-5 sm:px-8 pt-2 empty:hidden" />
      <HeaderNavigationBar />
      <main className="flex-1">{children}</main>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 pb-8 space-y-6 empty:hidden">
        {isHomePage && <DynamicAdsterraSlot placement="home-banner" className="flex justify-center" />}
        <SiteAdSlot placement="footer-spotlight" />
      </div>
      <SiteFooter />
    </>
  );
}
