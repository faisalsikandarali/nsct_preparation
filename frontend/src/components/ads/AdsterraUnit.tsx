'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { fetchPublicAdsterraAds } from '@/lib/api-client';
import { AdsterraAdUnit, AdsterraPlacement } from '@/types/nsct';
import { ADS_UPDATED_EVENT } from '@/components/ads/SiteAdSlot';

// Serialize atOptions banner script loads so concurrent banners on the same page
// do not overwrite window.atOptions before the script reads it.
let bannerLoadQueue: Promise<void> = Promise.resolve();

function enqueueBannerLoad(task: () => Promise<void>): void {
  bannerLoadQueue = bannerLoadQueue.then(task, task);
}

export function AdsterraIframeBanner({
  adKey,
  width,
  height,
  scriptSrc,
  title,
}: {
  adKey: string;
  width: number;
  height: number;
  scriptSrc: string;
  title: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    enqueueBannerLoad(
      () =>
        new Promise<void>((resolve) => {
          if (cancelled || !hostRef.current) {
            resolve();
            return;
          }

          const target = hostRef.current;
          target.innerHTML = '';

          (window as unknown as Record<string, unknown>).atOptions = {
            key: adKey,
            format: 'iframe',
            height,
            width,
            params: {},
          };

          const script = document.createElement('script');
          script.type = 'text/javascript';
          script.setAttribute('data-cfasync', 'false');
          script.src = scriptSrc;

          const done = () => resolve();
          script.onload = done;
          script.onerror = done;

          target.appendChild(script);

          // Safety fallback in case onload does not fire promptly
          window.setTimeout(done, 2500);
        })
    );

    return () => {
      cancelled = true;
      if (host) {
        host.innerHTML = '';
      }
    };
  }, [adKey, width, height, scriptSrc]);

  return (
    <div
      ref={hostRef}
      aria-label={title}
      className="flex justify-center items-center overflow-hidden mx-auto max-w-full"
      style={{ minHeight: height, minWidth: Math.min(width, 300) }}
    />
  );
}

export function AdsterraNativeBanner({
  containerId = 'container-e03b6d34fd5901cd96a6084a5216cc06',
  scriptSrc = 'https://bauval.org/21/e03b6d34fd5901cd96a6084a5216cc06',
}: {
  containerId?: string;
  scriptSrc?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const container = document.createElement('div');
    container.id = containerId;
    host.appendChild(container);

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = scriptSrc;
    host.appendChild(script);

    return () => {
      host.innerHTML = '';
    };
  }, [containerId, scriptSrc]);

  return <div ref={hostRef} className="w-full overflow-hidden" />;
}

export function AdsterraScriptUnit({ scriptSrc }: { scriptSrc: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !scriptSrc) return;
    host.innerHTML = '';

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.src = scriptSrc;
    host.appendChild(script);

    return () => {
      host.innerHTML = '';
    };
  }, [scriptSrc]);

  return <div ref={hostRef} className="w-full overflow-hidden" />;
}

export function DynamicAdsterraSlot({
  placement,
  className,
}: {
  placement: AdsterraPlacement;
  className?: string;
}) {
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [ads, setAds] = useState<AdsterraAdUnit[]>([]);

  const load = useCallback(async () => {
    const res = await fetchPublicAdsterraAds(placement);
    setAdsEnabled(res.adsEnabled);
    setAds(res.ads);
  }, [placement]);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener(ADS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(ADS_UPDATED_EVENT, handler);
  }, [load]);

  if (!adsEnabled || ads.length === 0) return null;

  return (
    <div className={className}>
      {ads.map((ad) => {
        if (ad.format === 'iframe-banner' && ad.adKey) {
          return (
            <AdsterraIframeBanner
              key={ad.id}
              adKey={ad.adKey}
              width={ad.width || 320}
              height={ad.height || 50}
              scriptSrc={ad.scriptSrc}
              title={ad.name}
            />
          );
        }
        if (ad.format === 'native-banner') {
          return (
            <AdsterraNativeBanner
              key={ad.id}
              containerId={ad.containerId || `container-${ad.id}`}
              scriptSrc={ad.scriptSrc}
            />
          );
        }
        return <AdsterraScriptUnit key={ad.id} scriptSrc={ad.scriptSrc} />;
      })}
    </div>
  );
}

export function GlobalAdsterraHeadScripts() {
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [ads, setAds] = useState<AdsterraAdUnit[]>([]);

  const load = useCallback(async () => {
    const res = await fetchPublicAdsterraAds('global-head');
    setAdsEnabled(res.adsEnabled);
    setAds(res.ads);
  }, []);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener(ADS_UPDATED_EVENT, handler);
    return () => window.removeEventListener(ADS_UPDATED_EVENT, handler);
  }, [load]);

  if (!adsEnabled || ads.length === 0) return null;

  return (
    <div className="hidden" aria-hidden="true">
      {ads.map((ad) => (
        <AdsterraScriptUnit key={ad.id} scriptSrc={ad.scriptSrc} />
      ))}
    </div>
  );
}
