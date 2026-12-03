'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Sparkles, X } from 'lucide-react';

const AUTO_CLOSE_SECONDS = 10;
const SESSION_KEY = 'nsctprep_2027_poster_dismissed';

export function Nsct2027NoticePoster() {
  const [open, setOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_SECONDS);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') {
        return;
      }
    } catch {
      // Ignore storage access issues
    }
    setOpen(true);
    setSecondsLeft(AUTO_CLOSE_SECONDS);
  }, []);

  const dismiss = () => {
    setOpen(false);
    if (typeof window !== 'undefined') {
      try {
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
    }
  };

  useEffect(() => {
    if (!open) return;
    if (secondsLeft <= 0) {
      dismiss();
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, secondsLeft]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Upcoming HEC NSCT 2027 Pattern Update Notice"
    >
      <div className="relative w-full max-w-2xl rounded-[22px] sm:rounded-[26px] border border-[#E7E0D6] bg-white shadow-elevated overflow-hidden anim-sx-swap">
        {/* Top Bar with Countdown + Cancel Button */}
        <div className="flex items-center justify-between gap-2 bg-[#1C1917] px-4 py-3 text-[#FAF6F0]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-2.5 py-0.5 text-[11px] font-bold text-white shrink-0">
              <Sparkles className="h-3 w-3" />
              NSCT 2027 Update
            </span>
            <span className="hidden sm:inline text-xs text-stone-300 truncate">
              New HEC Pattern Integration Underway
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-teal-300 tabular-nums">
              <Clock className="h-3 w-3" />
              {secondsLeft}s
            </span>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close notice poster"
              className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-[#EA580C] px-2.5 py-1 text-xs font-bold text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </button>
          </div>
        </div>

        {/* Responsive Poster Image */}
        <div className="bg-[#1C1917]">
          <img
            src="/nsct-2027-notice-poster.jpg"
            alt="Upcoming HEC NSCT 2027 Pattern Update — We are integrating the new 2027 specification. Meanwhile, keep practicing MCQs and timed mock tests on nsctpreparation.com"
            className="w-full h-auto max-h-[55vh] object-contain mx-auto block"
          />
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAF6F0] px-4 py-3.5 border-t border-[#E7E0D6]">
          <p className="text-xs text-stone-600 leading-snug">
            New <strong className="text-[#1C1917]">Upcoming 2027 Test</strong> pattern is being
            integrated. Meanwhile, practice Core MCQs &amp; Mock Tests below!
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/practice"
              onClick={dismiss}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] transition-colors"
            >
              <span>Practice MCQs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="rounded-full border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-bold text-[#1C1917] hover:border-[#EA580C] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
