'use client';

import {
  fetchLearningProgress,
  LearnProgressPayload,
  saveLearningProgress,
} from './api-client';

export interface LearnProgressState {
  completedLessons: string[];
  inProgressLessons: string[];
  bookmarkedLessons: string[];
  lastVisited?: {
    courseId: string;
    courseName: string;
    topicSlug: string;
    topicTitle: string;
    visitedAt: string;
  };
}

const EMPTY_STATE: LearnProgressState = {
  completedLessons: [],
  inProgressLessons: [],
  bookmarkedLessons: [],
};

export const LEARN_PROGRESS_EVENT = 'nsct-learn-progress-updated';

function getStorageKey(userId?: string | null): string {
  return `nsctprep_learn_progress_${userId || 'guest'}`;
}

export function readLearnProgress(userId?: string | null): LearnProgressState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<LearnProgressState>;
    return {
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      inProgressLessons: Array.isArray(parsed.inProgressLessons) ? parsed.inProgressLessons : [],
      bookmarkedLessons: Array.isArray(parsed.bookmarkedLessons) ? parsed.bookmarkedLessons : [],
      lastVisited: parsed.lastVisited,
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeLearnProgress(userId: string | null | undefined, state: LearnProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(LEARN_PROGRESS_EVENT, { detail: state }));
  } catch {
    // Ignore storage quota errors
  }
}

function pushProgressToServer(
  userId: string | null | undefined,
  state: LearnProgressState
): void {
  if (!userId) return;
  const payload: LearnProgressPayload = {
    completedLessons: state.completedLessons,
    inProgressLessons: state.inProgressLessons,
    bookmarkedLessons: state.bookmarkedLessons,
    ...(state.lastVisited ? { lastVisited: state.lastVisited } : {}),
  };
  saveLearningProgress(payload).catch(() => {
    // Keep localStorage cache intact if offline/unauthenticated
  });
}

function pickLatestVisited(
  a?: LearnProgressState['lastVisited'],
  b?: LearnProgressState['lastVisited']
): LearnProgressState['lastVisited'] {
  if (!a) return b;
  if (!b) return a;
  const ta = Date.parse(a.visitedAt || '');
  const tb = Date.parse(b.visitedAt || '');
  if (Number.isNaN(ta)) return b;
  if (Number.isNaN(tb)) return a;
  return tb >= ta ? b : a;
}

export async function syncLearnProgressFromServer(
  userId: string | null | undefined
): Promise<LearnProgressState> {
  const local = readLearnProgress(userId);
  if (!userId) return local;

  try {
    const res = await fetchLearningProgress();
    const remote = res.progress;
    const completedSet = new Set([
      ...(remote.completedLessons ?? []),
      ...local.completedLessons,
    ]);
    const inProgressSet = new Set(
      [...(remote.inProgressLessons ?? []), ...local.inProgressLessons].filter(
        (k) => !completedSet.has(k)
      )
    );
    const bookmarkedSet = new Set([
      ...(remote.bookmarkedLessons ?? []),
      ...local.bookmarkedLessons,
    ]);

    const merged: LearnProgressState = {
      completedLessons: Array.from(completedSet),
      inProgressLessons: Array.from(inProgressSet),
      bookmarkedLessons: Array.from(bookmarkedSet),
      lastVisited: pickLatestVisited(remote.lastVisited, local.lastVisited),
    };

    writeLearnProgress(userId, merged);

    const remoteNeedsUpdate =
      merged.completedLessons.length > (remote.completedLessons?.length ?? 0) ||
      merged.inProgressLessons.length > (remote.inProgressLessons?.length ?? 0) ||
      merged.bookmarkedLessons.length > (remote.bookmarkedLessons?.length ?? 0) ||
      (merged.lastVisited?.visitedAt &&
        merged.lastVisited.visitedAt !== remote.lastVisited?.visitedAt);

    if (remoteNeedsUpdate) {
      pushProgressToServer(userId, merged);
    }

    return merged;
  } catch {
    return local;
  }
}

export function makeLessonKey(courseId: string, topicSlug: string): string {
  return `${courseId}/${topicSlug}`;
}

export function recordLessonVisit(
  userId: string | null | undefined,
  meta: {
    courseId: string;
    courseName: string;
    topicSlug: string;
    topicTitle: string;
  }
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(meta.courseId, meta.topicSlug);
  const inProgress = current.completedLessons.includes(key)
    ? current.inProgressLessons.filter((k) => k !== key)
    : Array.from(new Set([...current.inProgressLessons, key]));

  const next: LearnProgressState = {
    ...current,
    inProgressLessons: inProgress,
    lastVisited: {
      ...meta,
      visitedAt: new Date().toISOString(),
    },
  };
  writeLearnProgress(userId, next);
  pushProgressToServer(userId, next);
  return next;
}

export function toggleLessonCompleted(
  userId: string | null | undefined,
  courseId: string,
  topicSlug: string
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(courseId, topicSlug);
  const isCompleted = current.completedLessons.includes(key);

  const completedLessons = isCompleted
    ? current.completedLessons.filter((k) => k !== key)
    : [...current.completedLessons, key];

  const inProgressLessons = isCompleted
    ? Array.from(new Set([...current.inProgressLessons, key]))
    : current.inProgressLessons.filter((k) => k !== key);

  const next: LearnProgressState = {
    ...current,
    completedLessons,
    inProgressLessons,
  };
  writeLearnProgress(userId, next);
  pushProgressToServer(userId, next);
  return next;
}

export function toggleLessonBookmark(
  userId: string | null | undefined,
  courseId: string,
  topicSlug: string
): LearnProgressState {
  const current = readLearnProgress(userId);
  const key = makeLessonKey(courseId, topicSlug);
  const isBookmarked = current.bookmarkedLessons.includes(key);

  const bookmarkedLessons = isBookmarked
    ? current.bookmarkedLessons.filter((k) => k !== key)
    : [...current.bookmarkedLessons, key];

  const next: LearnProgressState = {
    ...current,
    bookmarkedLessons,
  };
  writeLearnProgress(userId, next);
  pushProgressToServer(userId, next);
  return next;
}
