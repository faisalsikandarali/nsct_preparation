'use client';

import React from 'react';
import { PaymentMethod } from '@/types/nsct';

export function PaymentBrandIcon({
  provider,
  className = 'h-7 w-7',
}: {
  provider: PaymentMethod;
  className?: string;
}) {
  if (provider === 'jazzcash') {
    return (
      <svg
        viewBox="0 0 36 36"
        className={className}
        aria-label="JazzCash"
        role="img"
      >
        <rect width="36" height="36" rx="10" fill="#B91C1C" />
        <circle cx="18" cy="18" r="11" fill="#DC2626" />
        <path
          d="M12 21.5c1.2 1.4 3 2.2 5 2.2 3.2 0 5.5-2 5.5-5.2V11h-3.2v7.3c0 1.6-1 2.6-2.4 2.6-1.1 0-2-.5-2.6-1.4L12 21.5Z"
          fill="#FBBF24"
        />
        <circle cx="24" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  if (provider === 'easypaisa') {
    return (
      <svg
        viewBox="0 0 36 36"
        className={className}
        aria-label="EasyPaisa"
        role="img"
      >
        <rect width="36" height="36" rx="10" fill="#047857" />
        <circle cx="18" cy="18" r="11" fill="#10B981" />
        <path
          d="M12.5 18.5c0-3.2 2.4-5.5 5.6-5.5 2.8 0 4.9 1.7 5.3 4.4h-7.6c.3 1.4 1.4 2.2 2.9 2.2 1.1 0 2-.4 2.7-1.1l1.8 1.8c-1.1 1.3-2.7 2-4.7 2-3.4 0-6-2.3-6-5.8Zm3.3-1.3h4.5c-.3-1.1-1.1-1.7-2.2-1.7-1.2 0-2 .6-2.3 1.7Z"
          fill="#FFFFFF"
        />
      </svg>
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
