'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[nsctpreparation route error]', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl px-5 py-20">
      <div className="rounded-[20px] border border-[#E7E0D6] bg-white p-8 text-center shadow-elevated space-y-5">
        <span className="inline-block rounded-full bg-[#FFEDD5] px-3.5 py-1 text-xs font-bold text-[#9A3412]">
          Something went wrong
        </span>
        <h1 className="font-heading text-2xl font-bold text-[#1C1917]">
          Unable to render this page
        </h1>
        <p className="text-sm text-stone-600">
          {error.message || 'An unexpected client or server error occurred.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-[#EA580C] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-6 py-2.5 text-sm font-semibold text-[#1C1917]"
          >
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
