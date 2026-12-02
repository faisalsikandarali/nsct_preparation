'use client';

import React, { useEffect, useRef } from 'react';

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

export function AdsterraNativeBanner() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const container = document.createElement('div');
    container.id = 'container-e03b6d34fd5901cd96a6084a5216cc06';
    host.appendChild(container);

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/21/e03b6d34fd5901cd96a6084a5216cc06';
    host.appendChild(script);

    return () => {
      host.innerHTML = '';
    };
  }, []);

  return <div ref={hostRef} className="w-full overflow-hidden" />;
}
