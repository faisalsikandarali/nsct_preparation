'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from '@/components/ui/BrandMark';
import { DynamicAdsterraSlot } from '@/components/ads/AdsterraUnit';
import { ADS_UPDATED_EVENT } from '@/components/ads/SiteAdSlot';
import { fetchPublicAdsterraAds } from '@/lib/api-client';

export function SiteFooter() {
  const pathname = usePathname();
  const isTestPage =
    pathname?.startsWith('/practice') ||
    pathname?.startsWith('/mock-test') ||
    pathname?.startsWith('/exam-guide') ||
    pathname?.startsWith('/syllabus') ||
    pathname?.startsWith('/why-nsct');
  const [hasFooterAd, setHasFooterAd] = useState(false);

  useEffect(() => {
    if (!isTestPage) {
      setHasFooterAd(false);
      return;
    }
    let active = true;
    const check = () => {
      fetchPublicAdsterraAds('footer-native').then((res) => {
        if (active) setHasFooterAd(res.adsEnabled && res.ads.length > 0);
      });
    };
    check();
    window.addEventListener(ADS_UPDATED_EVENT, check);
    return () => {
      active = false;
      window.removeEventListener(ADS_UPDATED_EVENT, check);
    };
  }, [isTestPage]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 md:grid-cols-12 pb-14 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="inline-block">
              <BrandMark inverted size="lg" showTagline />
            </Link>
            <p className="text-base text-stone-200 font-medium max-w-sm">
              Structured engineering prep for the HEC National Skill Competency Test.
            </p>
            <p className="text-sm text-stone-400 max-w-sm leading-relaxed">
              Independent study platform. Not affiliated with the Higher Education Commission.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <nav aria-label="Study Links" className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
                Study
              </p>
              <ul className="space-y-2.5 text-sm text-stone-300">
                <li>
                  <Link href="/learn" className="hover:text-white transition-colors">
                    Learning Center
                  </Link>
                </li>
                <li>
                  <Link href="/syllabus" className="hover:text-white transition-colors">
                    Syllabus
                  </Link>
                </li>
                <li>
                  <Link href="/practice" className="hover:text-white transition-colors">
                    Practice
                  </Link>
                </li>
                <li>
                  <Link href="/mock-test" className="hover:text-white transition-colors">
                    Part A CBT Mock Test
                  </Link>
                </li>
                <li>
                  <Link href="/prompt-practice" className="hover:text-white transition-colors">
                    Prompt Writing
                  </Link>
                </li>
                <li>
                  <Link href="/rankings" className="hover:text-white transition-colors">
                    Top 10 Rankings
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-white transition-colors">
                    Dashboard
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Resource Links" className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
                Resources
              </p>
              <ul className="space-y-2.5 text-sm text-stone-300">
                <li>
                  <Link href="/exam-guide" className="hover:text-white transition-colors">
                    Exam Guide
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="hover:text-white transition-colors">
                    Study Blog
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white transition-colors">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-white transition-colors">
                    Privacy
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Account Links" className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
                Account
              </p>
              <ul className="space-y-2.5 text-sm text-stone-300">
                <li>
                  <Link href="/login" className="hover:text-white transition-colors">
                    Log In
                  </Link>
                </li>
                <li>
                  <Link href="/signup" className="hover:text-white transition-colors">
                    Sign Up
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-white transition-colors">
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-stone-400">
          <p>
            © {new Date().getFullYear()} nsctpreparation. Built for HEC NSCT candidates by{' '}
            <a
              href="https://github.com/faisalsikandarali"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-stone-200 hover:text-[#EA580C] underline underline-offset-4"
            >
              @faisalsikandarali
            </a>
            .
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-stone-200 hover:border-orange-400 hover:text-white transition-colors"
          >
            Back to top ↑
          </button>
        </div>

        {isTestPage && hasFooterAd && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <p className="text-[10px] uppercase tracking-widest text-stone-500 mb-2">
              Sponsored
            </p>
            <div className="max-w-2xl rounded-xl bg-white/5 border border-white/10 p-2.5 overflow-hidden text-xs">
              <DynamicAdsterraSlot placement="footer-native" />
            </div>
          </div>
        )}
      </div>
    </footer>
  );
}
