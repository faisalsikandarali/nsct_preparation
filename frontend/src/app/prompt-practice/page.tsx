'use client';

import React, { Suspense } from 'react';
import { PromptPracticeWorkspace } from '@/components/dashboard/PromptPracticeWorkspace';

export default function PromptPracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-stone-500">
          Loading Prompt Writing Studio...
        </div>
      }
    >
      <PromptPracticeWorkspace />
    </Suspense>
  );
}
