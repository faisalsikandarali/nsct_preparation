'use client';

import React, { useEffect, useState } from 'react';
import { Bookmark, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  makeLessonKey,
  readLearnProgress,
  recordLessonVisit,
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
    const updated = recordLessonVisit(user?.id, {
      courseId,
      courseName,
      topicSlug,
      topicTitle,
    });
    setCompleted(updated.completedLessons.includes(key));
    setBookmarked(updated.bookmarkedLessons.includes(key));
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
            ? 'bg-emerald-600 text-white border-emerald-600'
            : 'bg-white text-[#0F172A] border-slate-200 hover:border-blue-600 hover:text-blue-600'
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
            ? 'bg-blue-600 text-white border-blue-600'
            : 'bg-white text-[#0F172A] border-slate-200 hover:border-blue-600 hover:text-blue-600'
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
  }, [user?.id, courseId, topicSlug]);

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {bookmarked && (
        <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold text-blue-700">
          Saved
        </span>
      )}
      {status === 'completed' && (
        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          Done
        </span>
      )}
      {status === 'in_progress' && (
        <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
          In Progress
        </span>
      )}
    </div>
  );
}
