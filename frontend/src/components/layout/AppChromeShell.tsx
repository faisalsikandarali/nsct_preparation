'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { HeaderNavigationBar } from '@/components/layout/HeaderNavigationBar';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteAdSlot, WelcomePopupAd } from '@/components/ads/SiteAdSlot';

export function AppChromeShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return <div className="min-h-screen flex flex-col bg-[#FAF6F0]">{children}</div>;
  }

  return (
    <>
      <WelcomePopupAd />
      <SiteAdSlot placement="top-banner" />
      <HeaderNavigationBar />
      <main className="flex-1">{children}</main>
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8 pb-8 empty:hidden">
        <SiteAdSlot placement="footer-spotlight" />
      </div>
      <SiteFooter />
    </>
  );
}
