'use client';

import React, { Suspense } from 'react';
import { MockTestCbtWorkspace } from '@/components/dashboard/MockTestCbtWorkspace';

export default function MockTestPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
          Loading CBT Simulator...
        </div>
      }
    >
      <MockTestCbtWorkspace />
    </Suspense>
  );
}
