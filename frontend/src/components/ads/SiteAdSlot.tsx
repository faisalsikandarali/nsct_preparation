'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Megaphone, X } from 'lucide-react';
import { fetchActiveAds } from '@/lib/api-client';
import { AdItem, AdPlacement } from '@/types/nsct';
import { cn } from '@/lib/cn';

export const ADS_UPDATED_EVENT = 'nsct:ads-updated';

export function emitAdsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ADS_UPDATED_EVENT));
  }
}

function pickRotatingAd(list: AdItem[]): AdItem | null {
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  const idx = Math.floor(Math.random() * list.length);
  return list[idx];
}

export function PopupAdModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [ad, setAd] = useState<AdItem | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    fetchActiveAds('popup-interstitial')
      .then(async (popupAds) => {
        if (!active) return;
        if (popupAds.length > 0) {
          setAd(pickRotatingAd(popupAds));
          return;
        }
        const allAds = await fetchActiveAds();
        if (active) {
          setAd(pickRotatingAd(allAds));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || loading || ad) return;
    onClose();
  }, [open, loading, ad, onClose]);

  if (!open || !ad) return null;

  const isExternal = ad.targetUrl.startsWith('http');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored Advertisement"
    >
      <div
        className={cn(
          'relative w-full max-w-lg rounded-[24px] border p-7 sm:p-8 shadow-elevated space-y-5',
          ad.theme === 'dark'
            ? 'bg-[#1C1917] border-stone-700 text-[#FAF6F0]'
            : ad.theme === 'cream'
            ? 'bg-[#CCFBF1] border-teal-200 text-[#115E59]'
            : 'bg-white border-[#E7E0D6] text-[#1C1917]'
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close advertisement"
          className={cn(
            'absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors',
            ad.theme === 'dark'
              ? 'border-white/20 text-stone-300 hover:bg-white/10 hover:text-white'
              : 'border-stone-200 text-stone-500 hover:bg-stone-100 hover:text-[#1C1917]'
          )}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-2.5 pr-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
            <Megaphone className="h-3 w-3" />
            {ad.badge}
          </span>
          <h3 className="font-heading text-2xl font-bold leading-tight">{ad.title}</h3>
          <p
            className={cn(
              'text-sm leading-relaxed',
              ad.theme === 'dark' ? 'text-stone-300' : 'text-stone-600'
            )}
          >
            {ad.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'rounded-full border px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors',
              ad.theme === 'dark'
                ? 'border-white/20 text-stone-200 hover:bg-white/10'
                : 'border-[#E7E0D6] bg-[#FAF6F0] text-[#1C1917] hover:border-[#EA580C]'
            )}
          >
            Cancel / Continue
          </button>

          {isExternal ? (
            <a
              href={ad.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <span>{ad.ctaText}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          ) : (
            <Link
              href={ad.targetUrl}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <span>{ad.ctaText}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function WelcomePopupAd() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (!sessionStorage.getItem('nsct_welcome_ad_shown')) {
        sessionStorage.setItem('nsct_welcome_ad_shown', '1');
        setOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  return <PopupAdModal open={open} onClose={() => setOpen(false)} />;
}

export function SiteAdSlot({
  placement,
  className,
}: {
  placement: AdPlacement;
  className?: string;
}) {
  const pathname = usePathname();
  const [ads, setAds] = useState<AdItem[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const active = await fetchActiveAds(placement);
    setAds(active);
  }, [placement]);

  useEffect(() => {
    load();
  }, [load, pathname]);

  useEffect(() => {
    const handler = () => load();
    window.addEventListener(ADS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(ADS_UPDATED_EVENT, handler);
  }, [load]);

  const visibleAds = ads.filter((a) => !dismissedIds.has(a.id));
  if (visibleAds.length === 0) return null;

  const dismiss = (id: string) => {
    setDismissedIds((prev) => new Set(prev).add(id));
  };

  if (placement === 'top-banner') {
    const ad = pickRotatingAd(visibleAds) ?? visibleAds[0];
    const isExternal = ad.targetUrl.startsWith('http');
    return (
      <div
        className={cn(
          'w-full border-b px-4 py-2.5 text-xs sm:text-sm',
          ad.theme === 'lime' && 'bg-[#EA580C] border-orange-700 text-white',
          ad.theme === 'dark' && 'bg-[#1C1917] border-stone-800 text-[#FAF6F0]',
          ad.theme === 'cream' && 'bg-[#CCFBF1] border-teal-200 text-[#115E59]',
          className
        )}
      >
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider shrink-0',
                ad.theme === 'cream'
                  ? 'bg-[#0D9488] text-white'
                  : 'bg-white/15 text-orange-100'
              )}
            >
              <Megaphone className="h-3 w-3" />
              {ad.badge}
            </span>
            <span className="font-bold truncate">{ad.title}</span>
            <span className="hidden md:inline opacity-85 truncate">{ad.description}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isExternal ? (
              <a
                href={ad.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-opacity hover:opacity-90',
                  ad.theme === 'cream'
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-white text-[#1C1917]'
                )}
              >
                <span>{ad.ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <Link
                href={ad.targetUrl}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-opacity hover:opacity-90',
                  ad.theme === 'cream'
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-white text-[#1C1917]'
                )}
              >
                <span>{ad.ctaText}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => dismiss(ad.id)}
              aria-label="Dismiss announcement"
              className="rounded-full p-1 opacity-75 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {visibleAds.map((ad) => {
        const isExternal = ad.targetUrl.startsWith('http');
        return (
          <div
            key={ad.id}
            className={cn(
              'rounded-[20px] border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm',
              ad.theme === 'lime' && 'bg-[#FFEDD5] border-orange-200 text-[#1C1917]',
              ad.theme === 'dark' && 'bg-[#1C1917] border-stone-800 text-[#FAF6F0]',
              ad.theme === 'cream' && 'bg-white border-[#E7E0D6] text-[#1C1917]'
            )}
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  <Megaphone className="h-3 w-3" />
                  {ad.badge}
                </span>
                <h3 className="font-heading text-lg font-bold truncate">{ad.title}</h3>
              </div>
              <p
                className={cn(
                  'text-sm leading-relaxed',
                  ad.theme === 'dark' ? 'text-stone-300' : 'text-stone-600'
                )}
              >
                {ad.description}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isExternal ? (
                <a
                  href={ad.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors',
                    ad.theme === 'dark'
                      ? 'bg-[#0D9488] text-white hover:bg-teal-500'
                      : 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                  )}
                >
                  <span>{ad.ctaText}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href={ad.targetUrl}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs sm:text-sm font-bold transition-colors',
                    ad.theme === 'dark'
                      ? 'bg-[#0D9488] text-white hover:bg-teal-500'
                      : 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                  )}
                >
                  <span>{ad.ctaText}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => dismiss(ad.id)}
                aria-label="Close ad"
                className="rounded-full p-1.5 opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
