'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { fetchHomePoster, HomePosterConfig } from '@/lib/api-client';

const SESSION_KEY_PREFIX = 'nsctprep_home_poster_dismissed_';

const DEFAULT_POSTER: HomePosterConfig = {
  enabled: true,
  imageUrl: '/nsct-poster.png',
  title: 'NSCT 2027 Preparation Platform',
  targetUrl: '/learn',
};

export function Nsct2027NoticePoster() {
  const [poster, setPoster] = useState<HomePosterConfig>(DEFAULT_POSTER);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const tryOpen = (cfg: HomePosterConfig) => {
      if (!active || !cfg.enabled || !cfg.imageUrl) return;
      const versionKey = `${SESSION_KEY_PREFIX}${cfg.updatedAt || 'v1'}`;
      try {
        if (sessionStorage.getItem(versionKey) === '1') {
          return;
        }
      } catch {
        // Ignore storage restrictions
      }
      setPoster(cfg);
      setOpen(true);
    };

    fetchHomePoster()
      .then((res) => {
        tryOpen(res.poster);
      })
      .catch(() => {
        tryOpen(DEFAULT_POSTER);
      });

    return () => {
      active = false;
    };
  }, []);

  const dismiss = () => {
    setOpen(false);
    const versionKey = `${SESSION_KEY_PREFIX}${poster.updatedAt || 'v1'}`;
    try {
      sessionStorage.setItem(versionKey, '1');
    } catch {
      // Ignore storage errors
    }
  };

  if (!open) return null;

  const imgElement = (
    <img
      src={poster.imageUrl}
      alt={poster.title || 'NSCT 2027 Preparation Platform Poster'}
      className="block max-h-[85vh] w-auto max-w-[92vw] rounded-2xl object-contain shadow-2xl border border-white/15 bg-[#1C1917]"
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={poster.title || 'NSCT 2027 Homepage Poster'}
      onClick={dismiss}
    >
      <div
        className="relative inline-flex flex-col items-center justify-center max-w-[94vw] max-h-[90vh] anim-sx-swap"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Prominent Top-Right Cross / Cancel Button */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close poster"
          className="absolute -top-3 -right-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] hover:bg-[#EA580C] border-2 border-white/90 px-3 py-1.5 text-xs font-bold text-white shadow-lg transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
          <span>Close</span>
        </button>

        {poster.targetUrl ? (
          <Link href={poster.targetUrl} onClick={dismiss} className="block focus:outline-none">
            {imgElement}
          </Link>
        ) : (
          imgElement
        )}
      </div>
    </div>
  );
}
