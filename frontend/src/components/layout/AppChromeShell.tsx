'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { HeaderNavigationBar } from '@/components/layout/HeaderNavigationBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteAdSlot, WelcomePopupAd } from '@/components/ads/SiteAdSlot';
import { AdsterraIframeBanner } from '@/components/ads/AdsterraUnit';

export function AppChromeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');
  const isDashboardRoute = pathname?.startsWith('/dashboard');
  const isHomePage = pathname === '/';

  if (isAdminRoute || isDashboardRoute) {
    return <div className="min-h-screen flex flex-col bg-[#FAF6F0]">{children}</div>;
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
