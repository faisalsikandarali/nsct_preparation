'use client';

import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  LEARN_PROGRESS_EVENT,
  makeLessonKey,
  readLearnProgress,
  recordLessonVisit,
  syncLearnProgressFromServer,
  toggleLessonBookmark,
  toggleLessonCompleted,
} from '@/lib/learn-progress';
import { cn } from '@/lib/cn';

export function LessonProgressControls({
  courseId,
  courseName,
  topicSlug,
  topicTitle,
}: {
  courseId: string;
  courseName: string;
  topicSlug: string;
  topicTitle: string;
}) {
  const { user } = useAuth();
  const [completed, setCompleted] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const key = makeLessonKey(courseId, topicSlug);

  useEffect(() => {
    let active = true;
    const syncAndRecord = async () => {
      if (user?.id) {
        await syncLearnProgressFromServer(user.id);
      }
      if (!active) return;
      const updated = recordLessonVisit(user?.id, {
        courseId,
        courseName,
        topicSlug,
        topicTitle,
      });
      setCompleted(updated.completedLessons.includes(key));
      setBookmarked(updated.bookmarkedLessons.includes(key));
    };
    syncAndRecord();
    return () => {
      active = false;
    };
  }, [user?.id, courseId, courseName, topicSlug, topicTitle, key]);

  const handleToggleComplete = () => {
    const next = toggleLessonCompleted(user?.id, courseId, topicSlug);
    setCompleted(next.completedLessons.includes(key));
  };

  const handleToggleBookmark = () => {
    const next = toggleLessonBookmark(user?.id, courseId, topicSlug);
    setBookmarked(next.bookmarkedLessons.includes(key));
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleToggleComplete}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition-colors',
          completed
            ? 'bg-[#0D9488] text-white border-[#0D9488]'
            : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#EA580C] hover:text-[#EA580C]'
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>{completed ? 'Completed' : 'Mark as Complete'}</span>
      </button>

      <button
        type="button"
        onClick={handleToggleBookmark}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold border transition-colors',
          bookmarked
            ? 'bg-[#EA580C] text-white border-[#EA580C]'
            : 'bg-white text-[#1C1917] border-[#E7E0D6] hover:border-[#EA580C] hover:text-[#EA580C]'
        )}
      >
        <Bookmark className={cn('h-3.5 w-3.5', bookmarked && 'fill-current')} />
        <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
      </button>
    </div>
  );
}

export function LessonStatusPill({
  courseId,
  topicSlug,
}: {
  courseId: string;
  topicSlug: string;
}) {
  const { user } = useAuth();
  const [status, setStatus] = useState<'none' | 'in_progress' | 'completed'>('none');
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    const updateFromState = () => {
      const state = readLearnProgress(user?.id);
      const key = makeLessonKey(courseId, topicSlug);
      setBookmarked(state.bookmarkedLessons.includes(key));
      if (state.completedLessons.includes(key)) {
        setStatus('completed');
      } else if (state.inProgressLessons.includes(key)) {
        setStatus('in_progress');
      } else {
        setStatus('none');
      }
    };
    updateFromState();
    if (user?.id) {
      syncLearnProgressFromServer(user.id).then(updateFromState);
    }
    window.addEventListener(LEARN_PROGRESS_EVENT, updateFromState);
    return () => window.removeEventListener(LEARN_PROGRESS_EVENT, updateFromState);
  }, [user?.id, courseId, topicSlug]);

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {bookmarked && (
        <span className="inline-flex items-center rounded-full bg-[#FFEDD5] border border-orange-200 px-2 py-0.5 text-[10px] font-bold text-[#9A3412]">
          Saved
        </span>
      )}
      {status === 'completed' && (
        <span className="inline-flex items-center rounded-full bg-[#CCFBF1] border border-teal-200 px-2.5 py-0.5 text-[11px] font-bold text-[#115E59]">
          Done
        </span>
      )}
      {status === 'in_progress' && (
        <span className="inline-flex items-center rounded-full bg-[#FAF6F0] border border-[#E7E0D6] px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
          In Progress
        </span>
      )}
    </div>
  );
}
