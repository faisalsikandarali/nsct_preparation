'use client';

import React from 'react';
import { PaymentMethod } from '@/types/nsct';

export function PaymentBrandIcon({
  provider,
  className = 'h-8 w-8',
}: {
  provider: PaymentMethod;
  className?: string;
}) {
  if (provider === 'jazzcash') {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src="/images/jazzcash-logo.png"
        alt="JazzCash"
        className={`${className} rounded-lg object-contain bg-white border border-stone-200 p-0.5`}
      />
    );
  }

  if (provider === 'easypaisa') {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src="/images/easypaisa-logo.png"
        alt="EasyPaisa"
        className={`${className} rounded-lg object-contain bg-white border border-stone-200 p-0.5`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      aria-label="Bank Transfer"
      role="img"
    >
      <rect width="36" height="36" rx="10" fill="#1E293B" />
      <path
        d="M18 8 9 13v2h18v-2l-9-5Zm-7 9v8h2.5v-8H11Zm5.75 0v8h2.5v-8h-2.5ZM22.5 17v8H25v-8h-2.5ZM9 26.5V28h18v-1.5H9Z"
        fill="#F8FAFC"
      />
    </svg>
  );
}
