'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  LEARN_PROGRESS_EVENT,
  makeLessonKey,
  readLearnProgress,
  syncLearnProgressFromServer,
} from '@/lib/learn-progress';

export function CourseProgressBar({
  courseId,
  lessonSlugs,
}: {
  courseId: string;
  lessonSlugs: string[];
}) {
  const { user } = useAuth();
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    const updateFromState = () => {
      const state = readLearnProgress(user?.id);
      const done = lessonSlugs.filter((slug) =>
        state.completedLessons.includes(makeLessonKey(courseId, slug))
      ).length;
      setCompletedCount(done);
    };
    updateFromState();
    if (user?.id) {
      syncLearnProgressFromServer(user.id).then(updateFromState);
    }
    window.addEventListener(LEARN_PROGRESS_EVENT, updateFromState);
    return () => window.removeEventListener(LEARN_PROGRESS_EVENT, updateFromState);
  }, [user?.id, courseId, lessonSlugs]);

  const total = lessonSlugs.length;
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-stone-500">
          {completedCount}/{total} lessons completed
        </span>
        <span className="font-bold text-[#EA580C]">{pct}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#F3ECE1] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#EA580C] to-[#0D9488] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
